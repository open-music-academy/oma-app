import type { Readable } from 'node:stream';
import { S3, type ListObjectsV2CommandInput, type S3ClientConfig, type _Object } from '@aws-sdk/client-s3';
import promiseRetry from 'promise-retry';
import { PassThrough } from 'node:stream';
import { Upload } from '@aws-sdk/lib-storage';

export type S3Settings = { s3Endpoint: string; s3Region: string; s3AccessKey: string; s3SecretKey: string };

/** An object as S3 lists it; the key is always there */
export type S3Object = _Object & { Key: string };

function retryPromise<T>(func: () => Promise<T>, description = '', maxRetries = 5): Promise<T> {
  return promiseRetry(
    (retry, attempt) => {
      if (attempt > 1 && description) {
        console.warn(`[${attempt}/${maxRetries}] ${description}`);
      }
      return func().catch(retry);
    },
    { retries: maxRetries }
  );
}

export function createS3({ s3Endpoint, s3Region, s3AccessKey, s3SecretKey }: S3Settings) {
  const credentials = {
    accessKeyId: s3AccessKey,
    secretAccessKey: s3SecretKey
  };

  return s3Endpoint.includes('amazonaws')
    ? new S3({
        apiVersion: '2006-03-01',
        endpoint: s3Endpoint,
        region: s3Region,
        credentials
      })
    : new S3({
        endpoint: s3Endpoint,
        region: s3Region,
        credentials,
        forcePathStyle: true,
        signatureVersion: 'v4'
      } as S3ClientConfig);
}

function listNext1000Objects(s3: S3, bucketName: string, prefix: string | null, continuationToken: string | null) {
  const params: ListObjectsV2CommandInput = {
    Bucket: bucketName,
    MaxKeys: 1000,
    ContinuationToken: continuationToken as string | undefined
  };

  if (prefix) {
    params.Prefix = prefix;
  }

  return retryPromise(() => {
    return s3.listObjectsV2(params);
  }, `LIST prefix='${prefix}' continuationToken='${continuationToken}'`);
}

export async function listAllObjects({
  s3,
  bucketName,
  prefix = null
}: {
  s3: S3;
  bucketName: string;
  prefix?: string | null;
}) {
  let result: S3Object[] = [];
  let continuationToken: string | null = null;

  do {
    const currentResult = await listNext1000Objects(s3, bucketName, prefix, continuationToken);
    if (currentResult.Contents?.length) {
      result = result.concat(currentResult.Contents as S3Object[]);
      continuationToken = currentResult.NextContinuationToken || null;
    } else {
      continuationToken = null;
    }
  } while (continuationToken);

  return result;
}

export function deleteObject(s3: S3, bucketName: string, objectKey: string) {
  const params = {
    Bucket: bucketName,
    Key: objectKey
  };

  return retryPromise(() => {
    return s3.deleteObject(params);
  }, `DELETE ${objectKey}`);
}

export async function deleteAllObjects(s3: S3, bucketName: string) {
  const oldObjects = await listAllObjects({ s3, bucketName });
  for (const obj of oldObjects) {
    await deleteObject(s3, bucketName, obj.Key);
  }
}

function headObject({ s3, bucketName, objectKey }: { s3: S3; bucketName: string; objectKey: string }) {
  return retryPromise(() => {
    return s3.headObject({ Bucket: bucketName, Key: objectKey });
  }, `HEAD ${objectKey}`);
}

export function copyObjectWithinSameS3Account({
  s3,
  sourceBucketName,
  destinationBucketName,
  objectKey
}: {
  s3: S3;
  sourceBucketName: string;
  destinationBucketName: string;
  objectKey: string;
}) {
  return retryPromise(() => {
    return s3.copyObject({
      Bucket: destinationBucketName,
      CopySource: `/${sourceBucketName}/${encodeURIComponent(objectKey)}`,
      Key: objectKey
    });
  }, `COPY ${objectKey}`);
}

export async function copyObjectBetweenDifferentS3Accounts({
  sourceS3,
  destinationS3,
  sourceBucketName,
  destinationBucketName,
  objectKey
}: {
  sourceS3: S3;
  destinationS3: S3;
  sourceBucketName: string;
  destinationBucketName: string;
  objectKey: string;
}) {
  const { ContentType: contentType, Metadata: metadata } = await headObject({
    s3: sourceS3,
    bucketName: sourceBucketName,
    objectKey
  });

  return retryPromise(async () => {
    const stream = new PassThrough();

    const upload = new Upload({
      client: destinationS3,
      params: {
        Bucket: destinationBucketName,
        Key: objectKey,
        Body: stream,
        Metadata: metadata,
        ContentType: contentType
      },
      queueSize: 1,
      partSize: 10 * 1024 * 1024,
      leavePartsOnError: false
    });

    const res = await sourceS3.getObject({
      Bucket: sourceBucketName,
      Key: objectKey
    });

    (res.Body as Readable).pipe(stream);
    return upload.done();
  }, `COPY ${objectKey}`);
}

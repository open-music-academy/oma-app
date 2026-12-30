import PQueue from 'p-queue';
import { EOL } from 'node:os';
import type { Readable } from 'node:stream';
import {
  S3,
  type BucketLocationConstraint,
  type S3ServiceException,
  type _Object as S3Object
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { addContentMd5ToDeleteObjects } from './minio-support.ts';
import { ensureIsUnique, splitIntoChunks } from '../utils/array-utils.js';

const MAX_CONCURRENCY = 250;
const HTTP_STATUS_NOT_FOUND = 404;

export type S3ClientOptions = {
  endpoint: string;
  region: string;
  accessKey: string;
  secretKey: string;
};

type Metadata = Record<string, string>;

// Wraps an AWS S3 client limiting concurrency.
// Assumes usage of MinIO in case the endpoint is not on AWS.
class S3Client {
  queue: PQueue;
  client: S3;

  constructor({ endpoint, region, accessKey, secretKey }: S3ClientOptions) {
    const credentials = {
      accessKeyId: accessKey,
      secretAccessKey: secretKey
    };

    this.queue = new PQueue({ concurrency: MAX_CONCURRENCY });
    const isAwsEndpoint = endpoint.includes('amazonaws');
    this.client = isAwsEndpoint
      ? new S3({
          apiVersion: '2006-03-01',
          endpoint,
          region,
          credentials
        })
      : new S3({
          endpoint,
          region,
          credentials,
          forcePathStyle: true
        });

    if (!isAwsEndpoint) {
      addContentMd5ToDeleteObjects(this.client);
    }
  }

  // The queue's type also allows undefined, for tasks with a timeout, which this queue does not have
  _enqueue<T>(task: () => Promise<T>) {
    return this.queue.add(task) as Promise<T>;
  }

  headObject(bucketName: string, objectName: string) {
    return this._enqueue(() =>
      this.client.headObject({
        Bucket: bucketName,
        Key: objectName
      })
    );
  }

  async createBucket(bucketName: string, region: BucketLocationConstraint) {
    await this._enqueue(() =>
      this.client.createBucket({
        Bucket: bucketName,
        CreateBucketConfiguration: {
          LocationConstraint: region
        }
      })
    );
  }

  async putBucketPolicy(bucketName: string, bucketPolicy: string) {
    await this._enqueue(() =>
      this.client.putBucketPolicy({
        Bucket: bucketName,
        Policy: bucketPolicy
      })
    );
  }

  async checkObjectExists(bucketName: string, objectKey: string) {
    try {
      await this._enqueue(() =>
        this.client.headObject({
          Bucket: bucketName,
          Key: objectKey
        })
      );

      return true;
    } catch (error) {
      if ((error as S3ServiceException).$metadata.httpStatusCode === HTTP_STATUS_NOT_FOUND) {
        return false;
      }
      throw error;
    }
  }

  async listObjects(bucketName: string, prefix: string) {
    const objects: S3Object[] = [];
    let continuationToken: string | undefined;

    do {
      // biome-ignore lint/suspicious/noLoopFunc: carried over from an eslint-disable comment
      const response = await this._enqueue(() =>
        this.client.listObjectsV2({
          Bucket: bucketName,
          Prefix: prefix,
          MaxKeys: 1000,
          ContinuationToken: continuationToken
        })
      );

      const newObjects = response.Contents || [];
      objects.push(...newObjects);
      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);

    const transformedObjects = objects.map(obj => ({
      name: obj.Key!,
      lastModified: new Date(obj.LastModified!),
      size: obj.Size
    }));

    return ensureIsUnique(transformedObjects, item => item.name);
  }

  async deleteObject(bucketName: string, objectName: string) {
    await this._enqueue(() =>
      this.client.deleteObject({
        Bucket: bucketName,
        Key: objectName
      })
    );
  }

  async deleteObjects(bucketName: string, objectNames: string[]) {
    const maxItems = 1000;
    const objectNamesChunks = splitIntoChunks(objectNames, maxItems);

    const requests = objectNamesChunks.map(chunk => {
      return this._enqueue(() =>
        this.client.deleteObjects({
          Bucket: bucketName,
          Delete: {
            Objects: chunk.map(obj => ({ Key: obj }))
          }
        })
      );
    });

    const results = await Promise.all(requests);
    const errors = results.flatMap(res => res.Errors || []);
    if (errors.length) {
      throw new Error(['CDN Error. Could not delete following objects:', ...errors.map(err => err.Key)].join(EOL));
    }
  }

  async copyObject(
    bucketName: string,
    oldObjectName: string,
    newObjectName: string,
    contentType: string,
    metadata: Metadata = {}
  ) {
    await this._enqueue(() =>
      this.client.copyObject({
        Bucket: bucketName,
        Key: newObjectName,
        CopySource: `${bucketName}/${oldObjectName}`,
        ContentType: contentType,
        Metadata: metadata
      })
    );
  }

  async upload(
    bucketName: string,
    objectName: string,
    body: Readable | string,
    contentType: string,
    metadata: Metadata = {}
  ) {
    const data = await this._enqueue(() =>
      new Upload({
        client: this.client,
        params: {
          Bucket: bucketName,
          Key: objectName,
          Body: body,
          ContentType: contentType,
          Metadata: metadata
        },
        queueSize: 1,
        partSize: 10 * 1024 * 1024,
        leavePartsOnError: false
      }).done()
    );

    return {
      name: data.Key
    };
  }

  async deleteBucket(bucketName: string) {
    await this._enqueue(() =>
      this.client.deleteBucket({
        Bucket: bucketName
      })
    );
  }
}

export default S3Client;

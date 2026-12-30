import { S3, type BucketLocationConstraint } from '@aws-sdk/client-s3';
import { delay } from './helpers.ts';

export type MinioConnection = {
  endPoint: string;
  port: number;
  useSSL: boolean;
  region: string;
  accessKey: string;
  secretKey: string;
};

const bucketMaxCreationAttemptCount = 3;

export async function ensureMinioBucketExists({
  bucketName,
  endPoint,
  port,
  useSSL,
  region,
  accessKey,
  secretKey
}: MinioConnection & { bucketName: string }) {
  const bucketPolicy = {
    Version: '2012-10-17',
    Statement: [
      {
        Sid: 'PublicReadGetObject',
        Effect: 'Allow',
        Principal: '*',
        Action: 's3:GetObject',
        Resource: `arn:aws:s3:::${bucketName}/*`
      }
    ]
  };

  let error: unknown = null;
  let bucketCreationAttempt = 0;

  do {
    try {
      error = null;
      bucketCreationAttempt += 1;

      const s3 = new S3({
        endpoint: `${useSSL ? 'https' : 'http'}://${endPoint}:${port}`,
        region,
        credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
        forcePathStyle: true
      });
      const { Buckets: buckets = [] } = await s3.listBuckets({});

      if (!buckets.find(x => x.Name === bucketName)) {
        await s3.createBucket({
          Bucket: bucketName,
          CreateBucketConfiguration: { LocationConstraint: region as BucketLocationConstraint }
        });
        await s3.putBucketPolicy({ Bucket: bucketName, Policy: JSON.stringify(bucketPolicy) });
      }
    } catch (err) {
      console.log(`Attempt ${bucketCreationAttempt} to create minio bucket failed`);

      error = err;
      await delay(bucketCreationAttempt * 1000);
    }
  } while (error && bucketCreationAttempt < bucketMaxCreationAttemptCount);

  if (error) {
    throw error;
  }
}

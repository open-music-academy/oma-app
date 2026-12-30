import type { Db } from 'mongodb';
import type Database from '../../src/stores/database.ts';
import type { ListObjectsV2CommandInput, ListObjectsV2CommandOutput } from '@aws-sdk/client-s3';
import { MongoClient } from 'mongodb';
import {
  S3Client,
  ListBucketsCommand,
  CreateBucketCommand,
  PutBucketPolicyCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand
} from '@aws-sdk/client-s3';
import { DB_NAME, MONGO_ADMIN_URL, S3 } from './config.ts';
import { addContentMd5ToDeleteObjects } from '../../src/stores/minio-support.ts';

export function createS3Client() {
  const s3 = new S3Client({
    endpoint: S3.endpoint,
    region: S3.region,
    forcePathStyle: true,
    credentials: { accessKeyId: S3.accessKey, secretAccessKey: S3.secretKey }
  });
  addContentMd5ToDeleteObjects(s3);
  return s3;
}

// The application's database with the types of its collections
type TestCollections = {
  [Name in keyof Database as Database[Name] extends { countDocuments: unknown } ? Name : never]: Database[Name];
};
type TestDatabase = Omit<Db, 'collection'> & {
  collection<Name extends keyof TestCollections>(name: Name): TestCollections[Name];
};

export async function withDatabase<Result>(callback: (db: TestDatabase) => Promise<Result>) {
  const client = await MongoClient.connect(MONGO_ADMIN_URL);
  try {
    return await callback(client.db(DB_NAME) as TestDatabase);
  } finally {
    await client.close();
  }
}

export async function resetDatabase() {
  await withDatabase(db => db.dropDatabase());
}

// Same bucket setup as the MinIO container of the dev tools: public read access, because the
// CDN proxy (rooms-auth-lambda dev server) reads objects anonymously.
export async function resetBucket() {
  const s3 = createS3Client();
  const { Buckets = [] } = await s3.send(new ListBucketsCommand({}));

  if (!Buckets.some(bucket => bucket.Name === S3.bucketName)) {
    await s3.send(new CreateBucketCommand({ Bucket: S3.bucketName }));
    await s3.send(
      new PutBucketPolicyCommand({
        Bucket: S3.bucketName,
        Policy: JSON.stringify({
          Version: '2012-10-17',
          Statement: [
            {
              Sid: 'PublicReadGetObject',
              Effect: 'Allow',
              Principal: '*',
              Action: 's3:GetObject',
              Resource: `arn:aws:s3:::${S3.bucketName}/*`
            }
          ]
        })
      })
    );
    return;
  }

  let continuationToken: string | null | undefined = null;
  do {
    const listParams: ListObjectsV2CommandInput = continuationToken
      ? { Bucket: S3.bucketName, ContinuationToken: continuationToken }
      : { Bucket: S3.bucketName };
    const page: ListObjectsV2CommandOutput = await s3.send(new ListObjectsV2Command(listParams));
    const keys = (page.Contents || []).map(obj => ({ Key: obj.Key }));
    if (keys.length) {
      await s3.send(new DeleteObjectsCommand({ Bucket: S3.bucketName, Delete: { Objects: keys, Quiet: true } }));
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : null;
  } while (continuationToken);
}

// The app allows 60 logins per hour and IP address, and all test logins come from 127.0.0.1.
// Clearing the counter before each API login keeps the suite (and repeated runs) below that limit.
export async function resetLoginRateLimit() {
  await withDatabase(db =>
    db.collection('requestLimitRecords').deleteMany({ _id: { $regex: '^/api/v1/users/login\\|' } })
  );
}

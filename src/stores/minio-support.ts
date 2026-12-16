import { createHash } from 'node:crypto';
import type { S3Client } from '@aws-sdk/client-s3';

type HttpRequest = { headers: Record<string, string>; body: string | Uint8Array };

// MinIO (the version in our development container) demands a Content-MD5 header for deleting several objects at once.
// The AWS SDK sends a CRC32 checksum instead since version 3.729, which S3 itself accepts.
export function addContentMd5ToDeleteObjects(client: S3Client) {
  client.middlewareStack.add(
    (next, context) => args => {
      if (context.commandName === 'DeleteObjectsCommand') {
        const request = args.request as HttpRequest;
        request.headers['content-md5'] = createHash('md5').update(request.body).digest('base64');
      }
      return next(args);
    },
    { step: 'build', name: 'addContentMd5ToDeleteObjects' }
  );
}

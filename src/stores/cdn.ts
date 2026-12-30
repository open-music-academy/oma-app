import mime from 'mime';
import fs from 'node:fs';
import S3Client, { type S3ClientOptions } from './s3-client.ts';
import Logger from '../common/logger.ts';
import urlUtils from '../utils/url-utils.ts';
import { getDisposalInfo, DISPOSAL_PRIORITY } from '../common/di.ts';
import { DEFAULT_CONTENT_TYPE, STORAGE_DIRECTORY_MARKER_NAME } from '../domain/constants.ts';

const logger = new Logger(import.meta.url);

type CdnOptions = S3ClientOptions & {
  bucketName: string;
  rootUrl: string;
};

class Cdn {
  s3Client: S3Client;
  bucketName: string;
  region: string;
  rootUrl: string;

  constructor(s3Client: S3Client, bucketName: string, region: string, rootUrl: string) {
    this.s3Client = s3Client;
    this.bucketName = bucketName;
    this.region = region;
    this.rootUrl = rootUrl;
  }

  uploadObject(objectPath: string, filePath: string) {
    const metadata = this._getDefaultMetadata();
    const stream = fs.createReadStream(filePath);
    const contentType = mime.getType(objectPath) || DEFAULT_CONTENT_TYPE;
    return this.s3Client.upload(this.bucketName, objectPath, stream, contentType, metadata);
  }

  async moveObject(oldObjectPath: string, newObjectPath: string) {
    const metadata = this._getDefaultMetadata();
    const contentType = mime.getType(newObjectPath) || DEFAULT_CONTENT_TYPE;
    await this.s3Client.copyObject(this.bucketName, oldObjectPath, newObjectPath, contentType, metadata);
    await this.s3Client.deleteObject(this.bucketName, oldObjectPath);
  }

  async deleteObject(objectPath: string) {
    await this.s3Client.deleteObject(this.bucketName, objectPath);
  }

  async ensureDirectory({ directoryPath }: { directoryPath: string }) {
    const metadata = this._getDefaultMetadata();
    const directoryMarkerPath = urlUtils.concatParts(directoryPath, STORAGE_DIRECTORY_MARKER_NAME);

    const directoryExists = await this.s3Client.checkObjectExists(this.bucketName, directoryMarkerPath);
    if (!directoryExists) {
      await this.s3Client.upload(this.bucketName, directoryMarkerPath, '', DEFAULT_CONTENT_TYPE, metadata);
    }
  }

  async deleteDirectory({ directoryPath }: { directoryPath: string }) {
    const prefix = urlUtils.ensureTrailingSlash(directoryPath);
    const objects = await this.s3Client.listObjects(this.bucketName, prefix);
    await this.s3Client.deleteObjects(
      this.bucketName,
      objects.map(obj => obj.name)
    );
  }

  [getDisposalInfo]() {
    return {
      priority: DISPOSAL_PRIORITY.storage,
      dispose: () => {
        logger.info('Closing CDN connection');
        // Any use after this is an error
        this.s3Client = null as unknown as S3Client;

        logger.info('CDN connection closed');

        return Promise.resolve();
      }
    };
  }

  _getDefaultMetadata() {
    return { createdon: new Date().toISOString() };
  }

  static create({ endpoint, region, accessKey, secretKey, bucketName, rootUrl }: CdnOptions) {
    const s3Client = new S3Client({ endpoint, region, accessKey, secretKey });
    return Promise.resolve(new Cdn(s3Client, bucketName, region, rootUrl));
  }
}

export default Cdn;

import type { ApiClient } from '../harness/api-client.ts';
import type { Filter } from 'mongodb';
import type { ClientMediaLibraryItem } from '../../src/ui/client-types.ts';
import type { DbMediaTrashItem } from '../../src/domain/schemas/media-trash-item-schemas.ts';
import type { DbMediaLibraryItem } from '../../src/domain/schemas/media-library-item-schemas.ts';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { withDatabase } from '../harness/reset.ts';
import { mediaDir } from '../fixture/media.ts';

// Absolute path of a file from e2e/fixture/media, for file inputs.
export function mediaFile(fileName: string) {
  return path.resolve(mediaDir, fileName);
}

// Uploads a file of e2e/fixture/media, or the given content, into the media library through the API.
export async function uploadMediaLibraryItem(
  client: ApiClient,
  fileName: string,
  {
    contentType,
    description,
    tags,
    licenses = ['CC0-1.0'],
    uploadName = fileName,
    content = null
  }: {
    contentType: string;
    description: string;
    tags: string[];
    licenses?: string[];
    uploadName?: string;
    content?: Uint8Array<ArrayBuffer> | null;
  }
) {
  const form = new FormData();
  const fileContent = content ?? (await fs.readFile(mediaFile(fileName)));
  form.append('file', new Blob([fileContent], { type: contentType }), uploadName);
  form.append(
    'metadata',
    JSON.stringify({
      shortDescription: description,
      languages: ['en'],
      allRightsReserved: false,
      licenses,
      tags
    })
  );
  return client.request<ClientMediaLibraryItem>('POST', '/api/v1/media-library/items', { body: form });
}

export function findMediaLibraryItems(filter: Filter<DbMediaLibraryItem>) {
  return withDatabase(db => db.collection('mediaLibraryItems').find(filter).toArray());
}

export function findMediaTrashItems(filter: Filter<DbMediaTrashItem>) {
  return withDatabase(db => db.collection('mediaTrashItems').find(filter).toArray());
}

import path from 'node:path';
import { promises as fs } from 'node:fs';
import { withDatabase } from '../harness/reset.js';
import { mediaDir } from '../fixture/media.js';

// Absolute path of a file from e2e/fixture/media, for file inputs.
export function mediaFile(fileName) {
  return path.resolve(mediaDir, fileName);
}

// Uploads a file of e2e/fixture/media, or the given content, into the media library through the API.
export async function uploadMediaLibraryItem(
  client,
  fileName,
  { contentType, description, tags, licenses = ['CC0-1.0'], uploadName = fileName, content = null }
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
  return client.request('POST', '/api/v1/media-library/items', { body: form });
}

export function findMediaLibraryItems(filter) {
  return withDatabase(db => db.collection('mediaLibraryItems').find(filter).toArray());
}

export function findMediaTrashItems(filter) {
  return withDatabase(db => db.collection('mediaTrashItems').find(filter).toArray());
}

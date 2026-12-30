import path from 'node:path';
import url from 'node:url';

export const mediaDir = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), 'media');

type UploadedFile = { key: string; file: string; contentType: string };

// Files uploaded to the media library during seeding. The key is used in content factories
// (ctx.media.<key>) and in tests (fixture.media.<key>).
export const MEDIA_LIBRARY_FILES = [
  {
    key: 'image',
    file: 'e2e-image.png',
    contentType: 'image/png',
    tags: ['e2e', 'e2e-fixture', 'image', 'gradient'],
    description: 'E2E gradient test image'
  },
  {
    key: 'image2',
    file: 'e2e-image-2.png',
    contentType: 'image/png',
    tags: ['e2e', 'e2e-fixture', 'image', 'checkerboard'],
    description: 'E2E checkerboard test image'
  },
  {
    key: 'svg',
    file: 'e2e-image.svg',
    contentType: 'image/svg+xml',
    tags: ['e2e', 'e2e-fixture', 'image', 'notes'],
    description: 'E2E vector graphic with notes'
  },
  {
    key: 'audio',
    file: 'e2e-audio.wav',
    contentType: 'audio/wav',
    tags: ['e2e', 'e2e-fixture', 'audio', 'sine'],
    description: 'E2E sine tone'
  },
  {
    key: 'audioWebm',
    file: 'e2e-audio.webm',
    contentType: 'audio/webm',
    tags: ['e2e', 'e2e-fixture', 'audio'],
    description: 'E2E recorded tone'
  },
  {
    key: 'video',
    file: 'e2e-video.webm',
    contentType: 'video/webm',
    tags: ['e2e', 'e2e-fixture', 'video'],
    description: 'E2E animated test video'
  },
  {
    key: 'pdf',
    file: 'e2e-document.pdf',
    contentType: 'application/pdf',
    tags: ['e2e', 'e2e-fixture', 'pdf', 'document'],
    description: 'E2E two-page PDF'
  },
  {
    key: 'musicXml',
    file: 'e2e-score.musicxml',
    contentType: 'application/vnd.recordare.musicxml+xml',
    tags: ['e2e', 'e2e-fixture', 'score', 'musicxml'],
    description: 'E2E MusicXML score'
  },
  {
    key: 'mei',
    file: 'e2e-score.mei',
    contentType: 'application/mei+xml',
    tags: ['e2e', 'e2e-fixture', 'score', 'mei'],
    description: 'E2E MEI score'
  },
  {
    key: 'csv',
    file: 'e2e-list.csv',
    contentType: 'text/csv',
    tags: ['e2e', 'e2e-fixture', 'list', 'csv'],
    description: 'E2E CSV list'
  }
] as const satisfies (UploadedFile & { tags: string[]; description: string })[];

export type MediaKey = (typeof MEDIA_LIBRARY_FILES)[number]['key'];

// Files uploaded into the private room during seeding (ctx.roomMedia.<key>).
export const ROOM_MEDIA_FILES = [
  { key: 'image', file: 'e2e-image-2.png', contentType: 'image/png' },
  { key: 'pdf', file: 'e2e-document.pdf', contentType: 'application/pdf' }
] as const satisfies UploadedFile[];

export type RoomMediaKey = (typeof ROOM_MEDIA_FILES)[number]['key'];

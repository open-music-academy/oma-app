export class MediaDownloader {
  downloadMedia(sourceUrl: string): Promise<ArrayBuffer> {
    return fetch(sourceUrl).then(response => response.arrayBuffer());
  }
}

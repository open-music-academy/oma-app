import PQueue from 'p-queue';
import type { IAudioBuffer, IAudioContext } from 'standardized-audio-context';
import type { MediaDecoder } from './media-decoder.ts';
import type { MediaDownloader } from './media-downloader.ts';
import { DEFAULT_MAX_CONCURRENCY } from './constants.ts';

export class GlobalMediaQueue {
  static #mediaSourceQueue = new PQueue({ concurrency: DEFAULT_MAX_CONCURRENCY });
  static #downloadQueue = new PQueue({ concurrency: DEFAULT_MAX_CONCURRENCY });
  static #decodingQueue = new PQueue({ concurrency: DEFAULT_MAX_CONCURRENCY });

  static get maxMediaSourceConcurrency() {
    return GlobalMediaQueue.#mediaSourceQueue.concurrency;
  }

  static set maxMediaSourceConcurrency(newValue: number) {
    GlobalMediaQueue.#mediaSourceQueue.concurrency = newValue;
  }

  static get maxDownloadConcurrency() {
    return GlobalMediaQueue.#downloadQueue.concurrency;
  }

  static set maxDownloadConcurrency(newValue: number) {
    GlobalMediaQueue.#downloadQueue.concurrency = newValue;
  }

  static get maxDecodingConcurrency() {
    return GlobalMediaQueue.#decodingQueue.concurrency;
  }

  static set maxDecodingConcurrency(newValue: number) {
    GlobalMediaQueue.#decodingQueue.concurrency = newValue;
  }

  static downloadAndDecodeMedia({
    sourceUrl,
    audioContext,
    mediaDownloader,
    mediaDecoder
  }: {
    sourceUrl: string;
    audioContext: IAudioContext;
    mediaDownloader: MediaDownloader;
    mediaDecoder: MediaDecoder;
  }): Promise<IAudioBuffer> {
    // The queues have no timeout, so a task always has a result (the type of `add` includes `void`)
    return GlobalMediaQueue.#mediaSourceQueue.add(async () => {
      const arrayBuffer = await GlobalMediaQueue.#downloadQueue.add(() => {
        return mediaDownloader.downloadMedia(sourceUrl);
      });

      const audioBuffer = await GlobalMediaQueue.#decodingQueue.add(() => {
        return mediaDecoder.decodeMedia(arrayBuffer as ArrayBuffer, audioContext);
      });

      return audioBuffer;
    }) as Promise<IAudioBuffer>;
  }
}

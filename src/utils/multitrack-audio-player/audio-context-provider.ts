import type { IAudioContext } from 'standardized-audio-context';
import { AudioContextCache } from './audio-context-cache.ts';

export class AudioContextProvider {
  waitForAudioContext(): Promise<IAudioContext> {
    const globalCache = AudioContextCache.global;
    if (globalCache.audioContext) {
      return Promise.resolve(globalCache.audioContext);
    }

    return new Promise(resolve => {
      const handler = () => {
        if (globalCache.audioContext) {
          globalCache.unsubscribe(handler);
          resolve(globalCache.audioContext);
        }
      };
      globalCache.subscribe(handler);
    });
  }
}

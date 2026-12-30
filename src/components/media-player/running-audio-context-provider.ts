import type RunningAudioContextCache from './running-audio-context-cache.ts';
import type { RunningAudioContextValue } from './running-audio-context-cache.ts';

export default class RunningAudioContextProvider {
  cache: RunningAudioContextCache;

  constructor(cache: RunningAudioContextCache) {
    this.cache = cache;
  }

  get value() {
    return this.cache.value[0];
  }

  resume() {
    return this.cache.value[1]();
  }

  waitForAudioContext(): Promise<NonNullable<RunningAudioContextValue[0]>> {
    if (this.value) {
      return Promise.resolve(this.value);
    }

    return new Promise(resolve => {
      const handler = () => {
        if (this.value) {
          this.cache.unsubscribe(handler);
          resolve(this.value);
        }
      };
      this.cache.subscribe(handler);
    });
  }
}

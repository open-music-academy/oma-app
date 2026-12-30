import deepEqual from 'fast-deep-equal';
import MediaDownloader from './media-downloader.ts';
import { useService } from '../container-context.ts';
import { useEffect, useState, useMemo } from 'react';
import HttpClient from '../../api-clients/http-client.ts';
import MediaDurationCache, { type MediaDurationEntry } from './media-duration-cache.ts';
import ClientConfig from '../../bootstrap/client-config.ts';
import YoutubeThumbnailUrlCache, { type YoutubeThumbnailEntry } from './youtube-thumbnail-url-cache.ts';
import RunningAudioContextCache from './running-audio-context-cache.ts';
import RunningAudioContextProvider from './running-audio-context-provider.ts';

export function useMediaDurations(urls: string[]): MediaDurationEntry[] {
  const [, setSemaphore] = useState(0);
  const cache = useService(MediaDurationCache);
  const [lastReturnedValue, setLastReturnedValue] = useState<MediaDurationEntry[] | null>(null);

  useEffect(() => {
    const callback = () => setSemaphore(oldValue => oldValue + 1);
    cache.subscribe(callback);
    return () => cache.unsubscribe(callback);
  }, [cache, setSemaphore]);

  const currentValue = cache.getEntries(urls);

  if (deepEqual(currentValue, lastReturnedValue)) {
    return lastReturnedValue!;
  }

  setLastReturnedValue(currentValue);
  return currentValue;
}

export function useYoutubeThumbnailUrl(url: string) {
  const [, setSemaphore] = useState(0);
  const cache = useService(YoutubeThumbnailUrlCache);
  const [lastReturnedValue, setLastReturnedValue] = useState<YoutubeThumbnailEntry | null>(null);

  useEffect(() => {
    const callback = () => setSemaphore(oldValue => oldValue + 1);
    cache.subscribe(callback);
    return () => cache.unsubscribe(callback);
  }, [cache]);

  const currentValue = cache.getEntry(url);

  if (deepEqual(currentValue, lastReturnedValue)) {
    return lastReturnedValue;
  }

  setLastReturnedValue(currentValue);
  return currentValue;
}

export function useRunningAudioContext() {
  const [, setSemaphore] = useState(0);
  const cache = useService(RunningAudioContextCache);

  useEffect(() => {
    const callback = () => setSemaphore(oldValue => oldValue + 1);
    cache.subscribe(callback);
    return () => cache.unsubscribe(callback);
  }, [cache, setSemaphore]);

  return cache.value;
}

export function useRunningAudioContextProvider() {
  const runningAudioContextCache = useService(RunningAudioContextCache);
  const audioContextProvider = useMemo(
    () => new RunningAudioContextProvider(runningAudioContextCache),
    [runningAudioContextCache]
  );
  return audioContextProvider;
}

export function useMediaDownloader() {
  const httpClient = useService(HttpClient);
  const clientConfig = useService(ClientConfig);
  const mediaDownloader = useMemo(() => new MediaDownloader(httpClient, clientConfig), [httpClient, clientConfig]);
  return mediaDownloader;
}

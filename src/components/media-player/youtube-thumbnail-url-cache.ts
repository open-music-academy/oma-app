import Logger from '../../common/logger.ts';
import { isBrowser } from '../../ui/browser-helper.ts';
import { getDisposalInfo, DISPOSAL_PRIORITY } from '../../common/di.ts';
import { analyzeMediaUrl, verifyMediaThumbnailUrl } from '../../utils/media-utils.ts';

const logger = new Logger(import.meta.url);
const MIN_WIDTH_HIGH_RESOLUTION_THUMBNAIL = 500;

type Subscriber = () => void;

export type YoutubeThumbnailEntry = {
  sourceUrl: string;
  videoId: string;
  lowResThumbnailUrl: string;
  highResThumbnailUrl: string;
  isHighResThumbnailUrlVerified: boolean;
};

class YoutubeThumbnailUrlCache {
  _isDisposed: boolean;
  _entries: Map<string, YoutubeThumbnailEntry>;
  _subscribers: Set<Subscriber>;

  constructor() {
    this._isDisposed = false;
    this._entries = new Map();
    this._subscribers = new Set();
  }

  getEntry(sourceUrl: string) {
    this._throwIfDisposed();
    let entry: YoutubeThumbnailEntry | null | undefined = this._entries.get(sourceUrl);
    if (!entry) {
      const { youtubeVideoId } = analyzeMediaUrl(sourceUrl);
      if (youtubeVideoId) {
        const lowResUrl = `https://i.ytimg.com/vi/${encodeURIComponent(youtubeVideoId)}/hqdefault.jpg`;
        const highResUrl = `https://i.ytimg.com/vi/${encodeURIComponent(youtubeVideoId)}/maxresdefault.jpg`;
        entry = this._createUnverifiedYoutubeEntry(sourceUrl, youtubeVideoId, lowResUrl, highResUrl);
        if (isBrowser()) {
          this._entries.set(sourceUrl, entry);
          this._tryVerifyHighResThumbnailUrl(entry);
        }
      } else {
        entry = null;
      }
    }

    return entry;
  }

  subscribe(callback: Subscriber) {
    this._throwIfDisposed();
    if (isBrowser()) {
      this._subscribers.add(callback);
    }
  }

  unsubscribe(callback: Subscriber) {
    this._throwIfDisposed();
    if (isBrowser()) {
      this._subscribers.delete(callback);
    }
  }

  _createUnverifiedYoutubeEntry(
    sourceUrl: string,
    videoId: string,
    lowResThumbnailUrl: string,
    highResThumbnailUrl: string
  ): YoutubeThumbnailEntry {
    return {
      sourceUrl,
      videoId,
      lowResThumbnailUrl,
      highResThumbnailUrl,
      isHighResThumbnailUrlVerified: false
    };
  }

  async _tryVerifyHighResThumbnailUrl(entry: YoutubeThumbnailEntry) {
    if (!isBrowser()) {
      return;
    }

    try {
      const success = await verifyMediaThumbnailUrl(entry.highResThumbnailUrl, MIN_WIDTH_HIGH_RESOLUTION_THUMBNAIL);
      if (success) {
        this._handleVerificationSuccess(entry);
      }
    } catch (error) {
      logger.error(error);
    }
  }

  _handleVerificationSuccess(entry: YoutubeThumbnailEntry) {
    if (!this._isDisposed) {
      const newEntry = { ...entry, isHighResThumbnailUrlVerified: true };
      this._entries.set(newEntry.sourceUrl, newEntry);
      this._notifySubscribers();
    }
  }

  _notifySubscribers() {
    logger.info(`Notifying ${this._subscribers.size} subscribers`);
    for (const subscriber of this._subscribers) {
      try {
        subscriber();
      } catch (error) {
        logger.error(error);
      }
    }
  }

  _throwIfDisposed() {
    if (this._isDisposed) {
      throw new Error('Cannot use a disposed instance');
    }
  }

  [getDisposalInfo]() {
    return {
      priority: DISPOSAL_PRIORITY.domain,
      dispose: () => {
        this._entries.clear();
        this._subscribers.clear();
        this._isDisposed = true;
      }
    };
  }
}

export default YoutubeThumbnailUrlCache;

import type { Page } from '@playwright/test';

type PlayerOptions = {
  videoId: string;
  playerVars: { start?: number; end?: number };
  events: Record<
    'onReady' | 'onStateChange' | 'onPlaybackRateChange',
    (event: { target: object; data?: number }) => void
  >;
};

// What getYoutubeState reads from the simulated players
type SimulatedPlayer = {
  element: HTMLElement;
  playerVars: PlayerOptions['playerVars'];
  state: number;
  position: number;
  rate: number;
  volume: number;
  isMuted: boolean;
  isDestroyed: boolean;
};

declare global {
  interface Window {
    e2eYoutubePlayers: SimulatedPlayer[];
  }
}

// Runs in the page instead of YouTube's IFrame API: a player without picture and sound whose clock runs like
// the real one's. It covers what plyr and the app call and the order of the state changes; whether YouTube
// itself still behaves like this has to be checked by hand.
function installYoutubeApi({ durationInS }: { durationInS: number }) {
  const STATE = { unstarted: -1, ended: 0, playing: 1, paused: 2, buffering: 3 };
  window.e2eYoutubePlayers = [];

  class Player {
    element: HTMLElement;
    videoId: string;
    playerVars: PlayerOptions['playerVars'];
    events: PlayerOptions['events'];
    state: number;
    position: number;
    end: number;
    rate: number;
    volume: number;
    isMuted: boolean;
    timer: number | undefined;
    isDestroyed = false;

    constructor(element: HTMLElement, { videoId, playerVars, events }: PlayerOptions) {
      this.element = element;
      this.videoId = videoId;
      this.playerVars = playerVars;
      this.events = events;
      this.state = STATE.unstarted;
      this.position = playerVars.start || 0;
      this.end = playerVars.end || durationInS;
      this.rate = 1;
      this.volume = 100;
      this.isMuted = false;
      window.e2eYoutubePlayers.push(this);
      setTimeout(() => events.onReady({ target: this }), 20);
    }

    // The real player lives in an iframe, so its events always arrive after the call that caused them
    setState(state: number) {
      this.state = state;
      setTimeout(() => this.events.onStateChange({ target: this, data: state }), 0);
    }

    stopClock() {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    startClock() {
      this.stopClock();
      let last = performance.now();
      this.timer = window.setInterval(() => {
        const now = performance.now();
        this.position += ((now - last) / 1000) * this.rate;
        last = now;
        if (this.position >= this.end) {
          this.position = this.end;
          this.stopClock();
          this.setState(STATE.ended);
        }
      }, 20);
    }

    playVideo() {
      this.setState(STATE.buffering);
      setTimeout(() => {
        this.startClock();
        this.setState(STATE.playing);
      }, 50);
    }

    pauseVideo() {
      this.stopClock();
      if (this.state !== STATE.paused) {
        this.setState(STATE.paused);
      }
    }

    stopVideo() {
      this.stopClock();
      this.position = 0;
      this.setState(STATE.unstarted);
    }

    seekTo(position: number) {
      this.position = position;
      if (this.state === STATE.playing || this.state === STATE.paused) {
        this.setState(this.state);
      }
    }

    destroy() {
      this.stopClock();
      this.isDestroyed = true;
    }

    getIframe() {
      return this.element;
    }

    getCurrentTime() {
      return this.position;
    }

    getDuration() {
      return durationInS;
    }

    getVideoLoadedFraction() {
      return 1;
    }

    getVideoUrl() {
      return `https://www.youtube.com/watch?v=${this.videoId}`;
    }

    getAvailablePlaybackRates() {
      return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    }

    getPlaybackRate() {
      return this.rate;
    }

    setPlaybackRate(rate: number) {
      this.rate = rate;
      setTimeout(() => this.events.onPlaybackRateChange({ target: this, data: rate }), 0);
    }

    setVolume(volume: number) {
      this.volume = volume;
    }

    mute() {
      this.isMuted = true;
    }

    unMute() {
      this.isMuted = false;
    }
  }

  const youtubeWindow = window as Window & { YT?: unknown; onYouTubeIframeAPIReady?: () => void };
  youtubeWindow.YT = { Player, PlayerState: STATE };
  youtubeWindow.onYouTubeIframeAPIReady?.();
}

// Answers all requests to YouTube locally, so the tests don't depend on the real site
export async function simulateYoutube(page: Page, { durationInS = 20 } = {}) {
  await page.route(/youtube(-nocookie)?\.com\/iframe_api/, route =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `(${installYoutubeApi.toString()})(${JSON.stringify({ durationInS })});`
    })
  );
  await page.route(/noembed\.com/, route => route.fulfill({ json: { title: 'E2E video', width: 16, height: 9 } }));
  await page.route(/ytimg\.com|img\.youtube\.com/, route =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720"/></svg>'
    })
  );
}

// State of the player that the visitor sees. The app creates more players, for example to find out the duration.
export function getYoutubeState(page: Page) {
  return page.evaluate(() => {
    const player = window.e2eYoutubePlayers.findLast(
      candidate => !candidate.isDestroyed && candidate.element.closest('.YoutubePlayer')
    );
    return player
      ? {
          paused: player.state !== 1,
          currentTime: player.position,
          volume: player.isMuted ? 0 : player.volume / 100,
          playbackRate: player.rate,
          start: player.playerVars.start,
          end: player.playerVars.end
        }
      : null;
  });
}

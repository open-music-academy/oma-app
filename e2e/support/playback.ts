import type { Locator, Page, Route } from '@playwright/test';
import type { ClientMediaLibraryItem } from '../../src/ui/client-types.ts';
import type { PluginContents, PluginType } from '../fixture/plugins/types.ts';
import { expect, getFixture } from './test.ts';
import { createWav } from '../fixture/media/wav.ts';
import { section } from '../fixture/sections.ts';
import { PLUGIN_CONTENTS } from '../fixture/plugins/contents.ts';
import { uploadMediaLibraryItem } from './media.ts';
import { apiClientFor, uniqueSuffix } from './actors.ts';
import { createPublicDocument } from './documents.ts';
import { docUrl } from './urls.ts';

// Length of the audio and video files: long enough to seek and to play for a moment
export const MEDIA_DURATION_IN_S = 8;

// Uploads an audio and a video file that are longer than those of the fixture. Returns their addresses.
export async function uploadPlaybackMedia() {
  const client = await apiClientFor(getFixture().users.editor);
  const upload = (fileName: string, contentType: string, content?: Buffer<ArrayBuffer>) =>
    uploadMediaLibraryItem(client, fileName, {
      contentType,
      content,
      description: `E2E playback ${uniqueSuffix()}`,
      tags: ['e2e-playback']
    });
  const wav = (frequency: number) => createWav({ seconds: MEDIA_DURATION_IN_S, frequency });
  const [audio, secondAudio, video] = await Promise.all([
    upload('e2e-playback-1.wav', 'audio/wav', wav(440)),
    upload('e2e-playback-2.wav', 'audio/wav', wav(660)),
    upload('e2e-playback.webm', 'video/webm')
  ]);
  const portableUrl = (item: ClientMediaLibraryItem) => ({
    _id: item._id,
    portableUrl: `cdn://media-library/${item.name}`
  });
  return { audio: portableUrl(audio), audioWebm: portableUrl(secondAudio), video: portableUrl(video) };
}

export type PlaybackMedia = Awaited<ReturnType<typeof uploadPlaybackMedia>>;

export type ChangeContent<Type extends PluginType> = (content: PluginContents[Type]) => PluginContents[Type];

// Creates a document with one section of the plugin and opens it. The content is the plugin's fixture content
// with the longer media files, changed by `changeContent`. Returns the section.
export async function openPluginDocument<Type extends PluginType>(
  page: Page,
  pluginType: Type,
  playbackMedia: PlaybackMedia,
  changeContent: ChangeContent<Type> = content => content
) {
  const client = await apiClientFor(getFixture().users.editor);
  const media = { ...getFixture().media, ...playbackMedia };
  const content = changeContent(PLUGIN_CONTENTS[pluginType]({ media, documents: {} }));
  const doc = await createPublicDocument(client, {
    sections: [section(`playback-${uniqueSuffix()}`, pluginType, content)]
  });
  await page.goto(docUrl(doc));
  return page.locator('section.SectionDisplay').first();
}

// The controls of the first media player in `container`
export function playerControls(container: Locator) {
  const controls = container.getByRole('group', { name: 'Player controls' }).first();
  const progressBar = container.locator('.MediaPlayerProgressBar').first();
  const time = controls.getByRole('timer', { name: 'Playback time' });
  return {
    playOrPause: controls.getByRole('button', { name: /^(Play|Pause)$/ }),
    mute: controls.locator('.MediaVolumeSlider button'),
    time,
    playbackRate: controls.getByRole('button', { name: 'Playback rate' }),
    loop: controls.getByRole('button', { name: 'Loop' }),
    fullscreen: controls.getByRole('button', { name: /^(Enter|Exit) fullscreen$/ }),
    async seekTo(position: number) {
      const { width, height } = (await progressBar.boundingBox())!;
      // The multitrack player moves its other tracks only while the button is held, so press it as long as a person does
      await progressBar.click({ position: { x: width * position, y: height / 2 }, delay: 80 });
    },
    async waitUntilLoaded() {
      await expect(time).not.toContainText('--:--');
    }
  };
}

// What the browser's media elements in `container` really do, in document order
export function getMediaStates(container: Locator) {
  return container.locator('video, audio').evaluateAll(elements =>
    (elements as HTMLMediaElement[]).map(element => ({
      paused: element.paused,
      currentTime: element.currentTime,
      duration: element.duration,
      volume: element.muted ? 0 : element.volume,
      playbackRate: element.playbackRate
    }))
  );
}

// Without a player there is no state
type GetPlaybackState = () => Promise<{ paused: boolean; currentTime: number } | null | undefined>;

export async function expectPlaying(getState: GetPlaybackState) {
  await expect.poll(async () => (await getState())?.paused, { message: 'should be playing' }).toBe(false);
  const { currentTime } = (await getState())!;
  await expect
    .poll(async () => (await getState())!.currentTime, { message: 'playback should advance' })
    .toBeGreaterThan(currentTime);
}

export async function expectPaused(getState: GetPlaybackState) {
  await expect.poll(async () => (await getState())?.paused, { message: 'should be paused' }).toBe(true);
  const { currentTime } = (await getState())!;
  await new Promise(resolve => {
    setTimeout(resolve, 300);
  });
  expect((await getState())!.currentTime).toBeCloseTo(currentTime, 1);
}

declare global {
  interface Window {
    e2eSoundStarts: { when: number; offset: number; playbackRate: number }[];
  }
}

// Runs in the page: remembers every sound that the Web Audio API is told to start
function installSoundRecorder() {
  window.e2eSoundStarts = [];
  const { start: originalStart } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function start(when = 0, offset = 0, ...rest: [duration?: number]) {
    // Libraries play an empty or very short buffer to unlock the audio output
    if (this.buffer && this.buffer.duration > 0.5) {
      window.e2eSoundStarts.push({ when, offset, playbackRate: this.playbackRate.value });
    }
    return originalStart.call(this, when, offset, ...rest);
  };
}

// For players that don't use media elements. Call it before opening the page; returns a function that gets the
// sounds started so far.
export async function recordSoundStarts(page: Page) {
  await page.addInitScript(installSoundRecorder);
  return () => page.evaluate(() => window.e2eSoundStarts);
}

// Answers the requests for the instrument samples on GitHub Pages with a tone of two seconds. Returns the list of
// the requested files, which is filled during the test.
export async function simulateInstrumentSamples(page: Page) {
  const requestedFiles: string[] = [];
  const body = createWav({ seconds: 2, frequency: 440 });
  await page.route(/^https:\/\/[a-z]+\.github\.io\//, (route: Route) => {
    requestedFiles.push(decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop()!));
    return route.fulfill({ contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body });
  });
  return requestedFiles;
}

// Decodes the file that the first media element in `container` plays. `loudness` has one value for each of
// `slices` equal parts.
export function getSoundOfMediaElement(container: Locator, slices: number) {
  return container
    .locator('video, audio')
    .first()
    .evaluate(async (element: HTMLMediaElement, sliceCount) => {
      const response = await fetch(element.currentSrc || element.src);
      const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await response.arrayBuffer());
      const samples = buffer.getChannelData(0);
      const sliceLength = Math.floor(samples.length / sliceCount);
      const loudness = Array.from({ length: sliceCount }, (_, index) => {
        const slice = samples.subarray(index * sliceLength, (index + 1) * sliceLength);
        return Math.sqrt(slice.reduce((sum, value) => sum + value * value, 0) / slice.length);
      });
      return { duration: buffer.duration, loudness };
    }, slices);
}

import { expect, getFixture } from './test.js';
import { createWav } from '../fixture/media/wav.js';
import { section } from '../fixture/sections.js';
import { PLUGIN_CONTENTS } from '../fixture/plugins/contents.js';
import { uploadMediaLibraryItem } from './media.js';
import { apiClientFor, uniqueSuffix } from './actors.js';
import { createPublicDocument } from './documents.js';
import { docUrl } from './urls.js';

// Length of the audio and video files: long enough to seek and to play for a moment
export const MEDIA_DURATION_IN_S = 8;

// Uploads an audio and a video file that are longer than those of the fixture. Returns their addresses.
export async function uploadPlaybackMedia() {
  const client = await apiClientFor(getFixture().users.editor);
  const upload = (fileName, contentType, content) =>
    uploadMediaLibraryItem(client, fileName, {
      contentType,
      content,
      description: `E2E playback ${uniqueSuffix()}`,
      tags: ['e2e-playback']
    });
  const wav = frequency => createWav({ seconds: MEDIA_DURATION_IN_S, frequency });
  const [audio, secondAudio, video] = await Promise.all([
    upload('e2e-playback-1.wav', 'audio/wav', wav(440)),
    upload('e2e-playback-2.wav', 'audio/wav', wav(660)),
    upload('e2e-playback.webm', 'video/webm')
  ]);
  const portableUrl = item => ({ portableUrl: `cdn://media-library/${item.name}` });
  return { audio: portableUrl(audio), audioWebm: portableUrl(secondAudio), video: portableUrl(video) };
}

// Creates a document with one section of the plugin and opens it. The content is the plugin's fixture content
// with the longer media files, changed by `changeContent`. Returns the section.
export async function openPluginDocument(page, pluginType, playbackMedia, changeContent = content => content) {
  const client = await apiClientFor(getFixture().users.editor);
  const media = { ...getFixture().media, ...playbackMedia };
  const content = changeContent(PLUGIN_CONTENTS[pluginType]({ media, documents: {} }));
  const doc = await createPublicDocument(client, {
    sections: [section(`playback-${uniqueSuffix()}`, pluginType, content)]
  });
  await page.goto(docUrl(doc));
  return page.locator('section.SectionDisplay').first();
}

// The controls of the first media player in `container`. The buttons have neither text nor tooltip, so they are
// found by their position.
export function playerControls(container) {
  const controls = container.locator('.MediaPlayerControls').first();
  const groups = controls.locator('> .MediaPlayerControls-controlsGroup');
  const progressBar = container.locator('.MediaPlayerProgressBar-interractionOverlay').first();
  return {
    playOrPause: groups.first().locator('button').first(),
    mute: groups.first().locator('.MediaVolumeSlider button'),
    time: groups.first().locator('.MediaPlayerControls-timeDisplay'),
    playbackRate: groups.last().locator('button').nth(0),
    loop: groups.last().locator('button').nth(1),
    fullscreen: groups.last().locator('button').last(),
    async seekTo(position) {
      const { width, height } = await progressBar.boundingBox();
      // The multitrack player moves its other tracks only while the button is held, so press it as long as a person does
      await progressBar.click({ position: { x: width * position, y: height / 2 }, delay: 80 });
    },
    async waitUntilLoaded() {
      await expect(groups.first().locator('.MediaPlayerControls-timeDisplay')).not.toContainText('--:--');
    }
  };
}

// What the browser's media elements in `container` really do, in document order
export function getMediaStates(container) {
  return container.locator('video, audio').evaluateAll(elements =>
    elements.map(element => ({
      paused: element.paused,
      currentTime: element.currentTime,
      duration: element.duration,
      volume: element.muted ? 0 : element.volume,
      playbackRate: element.playbackRate
    }))
  );
}

export async function expectPlaying(getState) {
  await expect.poll(async () => (await getState())?.paused, { message: 'should be playing' }).toBe(false);
  const { currentTime } = await getState();
  await expect
    .poll(async () => (await getState()).currentTime, { message: 'playback should advance' })
    .toBeGreaterThan(currentTime);
}

export async function expectPaused(getState) {
  await expect.poll(async () => (await getState())?.paused, { message: 'should be paused' }).toBe(true);
  const { currentTime } = await getState();
  await new Promise(resolve => {
    setTimeout(resolve, 300);
  });
  expect((await getState()).currentTime).toBeCloseTo(currentTime, 1);
}

// Runs in the page: remembers every sound that the Web Audio API is told to start
function installSoundRecorder() {
  window.e2eSoundStarts = [];
  const { start: originalStart } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function start(when = 0, offset = 0, ...rest) {
    // Libraries play an empty or very short buffer to unlock the audio output
    if (this.buffer && this.buffer.duration > 0.5) {
      window.e2eSoundStarts.push({ when, offset, playbackRate: this.playbackRate.value });
    }
    return originalStart.call(this, when, offset, ...rest);
  };
}

// For players that don't use media elements. Call it before opening the page; returns a function that gets the
// sounds started so far.
export async function recordSoundStarts(page) {
  await page.addInitScript(installSoundRecorder);
  return () => page.evaluate(() => window.e2eSoundStarts);
}

// Answers the requests for the instrument samples on GitHub Pages with a tone of two seconds. Returns the list of
// the requested files, which is filled during the test.
export async function simulateInstrumentSamples(page) {
  const requestedFiles = [];
  const body = createWav({ seconds: 2, frequency: 440 });
  await page.route(/^https:\/\/[a-z]+\.github\.io\//, route => {
    requestedFiles.push(decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop()));
    return route.fulfill({ contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body });
  });
  return requestedFiles;
}

// Decodes the file that the first media element in `container` plays. `loudness` has one value for each of
// `slices` equal parts.
export function getSoundOfMediaElement(container, slices) {
  return container
    .locator('video, audio')
    .first()
    .evaluate(async (element, sliceCount) => {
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

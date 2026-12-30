import type { Locator, Page } from '@playwright/test';
import type { PluginType } from '../../fixture/plugins/types.ts';
import { test, expect } from '../../support/test.ts';
import { chooseOption } from '../../support/components.ts';
import { mediaLibraryItemUrl } from '../../support/urls.ts';
import { getYoutubeState, simulateYoutube } from '../../support/youtube.ts';
import type { ChangeContent, PlaybackMedia } from '../../support/playback.ts';
import {
  expectPaused,
  expectPlaying,
  getMediaStates,
  getSoundOfMediaElement,
  MEDIA_DURATION_IN_S,
  openPluginDocument,
  playerControls,
  recordSoundStarts,
  simulateInstrumentSamples,
  uploadPlaybackMedia
} from '../../support/playback.ts';

// These tests press the buttons of the media players and check what the browser's media elements do. The files
// are 8 seconds long.

let media: PlaybackMedia;

test.beforeAll(async () => {
  media = await uploadPlaybackMedia();
});

const firstMediaState = (container: Locator) => async () => (await getMediaStates(container))[0];

async function openPlayer<Type extends PluginType>(page: Page, pluginType: Type, changeContent?: ChangeContent<Type>) {
  const section = await openPluginDocument(page, pluginType, media, changeContent);
  const controls = playerControls(section);
  await controls.waitUntilLoaded();
  return { section, controls, getState: firstMediaState(section) };
}

async function choosePlaybackRate(section: Locator, controls: ReturnType<typeof playerControls>, rate: string) {
  await controls.playbackRate.click();
  await section.getByRole('menuitem').filter({ hasText: rate }).click();
}

test.describe('Player of the media library', () => {
  for (const [type, item] of [
    ['audio', () => media.audio],
    ['video', () => media.video]
  ] as const) {
    test(`the page of a media library item loads the player and plays the ${type} file`, async ({ page }) => {
      await page.goto(mediaLibraryItemUrl(item()));
      const preview = page.locator('.ResourcePreview');
      const controls = playerControls(preview);
      await controls.waitUntilLoaded();
      await controls.playOrPause.click();
      await expectPlaying(firstMediaState(preview));
      await controls.playOrPause.click();
      await expectPaused(firstMediaState(preview));
    });
  }
});

test.describe('Audio player', () => {
  test('plays, pauses and continues where it stopped', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio');
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:08/);
    await expectPaused(getState);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect(controls.time).toHaveText(/00:01\s*\/\s*00:08/);

    await controls.playOrPause.click();
    await expectPaused(getState);
    const { currentTime } = await getState();
    expect(currentTime).toBeGreaterThan(0.9);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    expect((await getState()).currentTime).toBeGreaterThan(currentTime);
  });

  test('a click on the progress bar seeks, paused and while playing', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio');

    await controls.seekTo(0.5);
    await expect.poll(async () => (await getState()).currentTime).toBeCloseTo(4, 0);
    await expect(controls.time).toHaveText(/00:04\s*\/\s*00:08/);
    await expectPaused(getState);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    await controls.seekTo(0.125);
    await expect.poll(async () => (await getState()).currentTime).toBeLessThan(3);
    await expectPlaying(getState);
  });

  test('stops at the end and starts again from the beginning', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio');
    await controls.seekTo(0.9);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect(controls.time).toHaveText(/00:08\s*\/\s*00:08/);
    await expectPaused(getState);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    expect((await getState()).currentTime).toBeLessThan(4);
  });

  test('starts again by itself when repeating is switched on', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio');
    await controls.loop.click();
    await controls.seekTo(0.9);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect.poll(async () => (await getState()).currentTime).toBeLessThan(4);
    await expectPlaying(getState);
  });

  test('plays only the selected range', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio', content => ({
      ...content,
      playbackRange: [0.25, 0.5]
    }));
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:02/);
    await expect.poll(async () => (await getState()).currentTime).toBeCloseTo(2, 1);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect(controls.time).toHaveText(/00:02\s*\/\s*00:02/);
    await expectPaused(getState);
    const { currentTime } = await getState();
    expect(currentTime).toBeGreaterThanOrEqual(4);
    expect(currentTime).toBeLessThan(4.5);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    expect((await getState()).currentTime).toBeLessThan(4);
  });

  test('uses the initial volume, and the mute button restores it', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'audio', content => ({ ...content, initialVolume: 0.5 }));
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect.poll(async () => (await getState()).volume).toBeCloseTo(0.5);
    await controls.mute.click();
    await expect.poll(async () => (await getState()).volume).toBe(0);
    await controls.mute.click();
    await expect.poll(async () => (await getState()).volume).toBeCloseTo(0.5);
  });

  test('changes the speed', async ({ page }) => {
    const { section, controls, getState } = await openPlayer(page, 'audio');
    await choosePlaybackRate(section, controls, '1.5');
    await expect.poll(async () => (await getState()).playbackRate).toBe(1.5);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    expect((await getState()).playbackRate).toBe(1.5);
    await expect(controls.playbackRate).toHaveText('x 1.5');
  });
});

test.describe('Video player', () => {
  test('plays and pauses with a click on the picture', async ({ page }) => {
    const { section, controls, getState } = await openPlayer(page, 'video');
    const picture = section.locator('.Html5Player');
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:08/);

    await picture.click();
    await expectPlaying(getState);
    await expect(section.locator('.Html5Player-playOverlay')).toBeHidden();

    await picture.click();
    await expectPaused(getState);
    await expect(section.locator('.Html5Player-playOverlay')).toBeVisible();
  });

  test('enters and leaves fullscreen without interrupting playback', async ({ page }) => {
    const { section, controls, getState } = await openPlayer(page, 'video');
    const isFullscreen = () => page.evaluate(() => !!document.fullscreenElement?.querySelector('video'));
    await controls.playOrPause.click();
    await expectPlaying(getState);

    await controls.fullscreen.click();
    await expect.poll(isFullscreen).toBe(true);
    await expect(section.getByRole('button', { name: 'Exit fullscreen' })).toBeAttached();
    await expectPlaying(getState);

    // In fullscreen the controls appear only while the mouse is at the bottom of the screen
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width / 2, height - 5);
    await controls.fullscreen.click();
    await expect.poll(isFullscreen).toBe(false);
    await expect(section.getByRole('button', { name: 'Enter fullscreen' })).toBeVisible();
    await expectPlaying(getState);
  });

  test('plays only the selected range', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'video', content => ({
      ...content,
      playbackRange: [0.5, 0.75]
    }));
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:02/);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    expect((await getState()).currentTime).toBeGreaterThanOrEqual(4);
    await expect(controls.time).toHaveText(/00:02\s*\/\s*00:02/);
    await expectPaused(getState);
    expect((await getState()).currentTime).toBeLessThan(6.5);
  });
});

test.describe('YouTube player', () => {
  const youtubeVideo: ChangeContent<'video'> = content => ({
    ...content,
    sourceUrl: 'https://www.youtube.com/watch?v=e2eE2Ee2eE2'
  });

  test.beforeEach(async ({ page }) => {
    await simulateYoutube(page, { durationInS: 20 });
  });

  test('plays, pauses and seeks', async ({ page }) => {
    const { controls } = await openPlayer(page, 'video', youtubeVideo);
    const getState = async () => (await getYoutubeState(page))!;
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:20/);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    await controls.playOrPause.click();
    await expectPaused(getState);

    await controls.seekTo(0.5);
    await expect.poll(async () => (await getState()).currentTime).toBeCloseTo(10, 0);
    await expect(controls.time).toHaveText(/00:10\s*\/\s*00:20/);
    await controls.playOrPause.click();
    await expectPlaying(getState);
  });

  test('plays only the selected range', async ({ page }) => {
    const { controls } = await openPlayer(page, 'video', content => ({
      ...youtubeVideo(content),
      playbackRange: [0.5, 0.6]
    }));
    const getState = async () => (await getYoutubeState(page))!;
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:02/);

    await controls.playOrPause.click();
    await expectPlaying(getState);
    const state = await getState();
    expect(state).toMatchObject({ start: 10, end: 12 });
    expect(state.currentTime).toBeGreaterThanOrEqual(10);
    await expectPaused(getState);
    await expect(controls.time).toHaveText(/00:02\s*\/\s*00:02/);
    expect((await getState()).currentTime).toBeLessThan(12.5);
  });

  test('changes speed and volume', async ({ page }) => {
    const { section, controls } = await openPlayer(page, 'video', youtubeVideo);
    const getState = async () => (await getYoutubeState(page))!;
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await choosePlaybackRate(section, controls, '1.5');
    await expect.poll(async () => (await getState()).playbackRate).toBe(1.5);
    await controls.mute.click();
    await expect.poll(async () => (await getState()).volume).toBe(0);
  });
});

test.describe('Multitrack player (default)', () => {
  const expectInSync = async (section: Locator) => {
    const [first, second] = await getMediaStates(section);
    expect(Math.abs(first.currentTime - second.currentTime)).toBeLessThan(0.3);
  };

  test('plays, seeks and pauses all tracks together', async ({ page }) => {
    const { section, controls } = await openPlayer(page, 'multitrack-media');
    const getTrack = (index: number) => async () => (await getMediaStates(section))[index];
    await expect(section.locator('video, audio')).toHaveCount(2);

    await controls.playOrPause.click();
    await expectPlaying(getTrack(0));
    await expectPlaying(getTrack(1));
    await expectInSync(section);

    await controls.seekTo(0.5);
    await expect.poll(async () => (await getTrack(1)()).currentTime).toBeGreaterThan(3.5);
    await expectPlaying(getTrack(0));
    await expectPlaying(getTrack(1));
    await expectInSync(section);

    await controls.playOrPause.click();
    await expectPaused(getTrack(0));
    await expectPaused(getTrack(1));
    await expectInSync(section);
  });

  test('a volume preset and the solo button change the volume of the tracks', async ({ page }) => {
    const { section, controls } = await openPlayer(page, 'multitrack-media', content => ({
      ...content,
      volumePresets: [
        { name: 'E2E Both', tracks: [1, 1] },
        { name: 'E2E Second quieter', tracks: [1, 0.25] }
      ]
    }));
    const getVolumes = async () => (await getMediaStates(section)).map(state => Number(state.volume.toFixed(2)));
    await controls.playOrPause.click();
    await expect.poll(getVolumes).toEqual([1, 1]);

    await chooseOption(page, section.getByRole('combobox', { name: 'Volume preset' }), 'E2E Second quieter');
    await expect.poll(getVolumes).toEqual([1, 0.25]);

    await section.getByRole('button', { name: 'Solo' }).first().click();
    await expect.poll(getVolumes).toEqual([1, 0]);
  });
});

test.describe('Multitrack player (precise)', () => {
  // This player decodes the files itself and plays them through the Web Audio API.
  // Every track reads the audio clock itself, so the starts can be one audio buffer (about 11 ms) apart
  const expectSameStart = ([first, second]: Window['e2eSoundStarts']) => {
    expect(Math.abs(first.when - first.offset - (second.when - second.offset))).toBeLessThan(0.03);
  };

  test('loads the tracks, starts them at the same moment, seeks and pauses', async ({ page }) => {
    const getStarts = await recordSoundStarts(page);
    const section = await openPluginDocument(page, 'multitrack-media', media, content => ({
      ...content,
      multitrackPlayerType: 'precise'
    }));
    const controls = playerControls(section);

    const loadButton = section.getByRole('button', { name: 'Load tracks' });
    await loadButton.click();
    await expect(loadButton).toBeHidden();
    await expect(controls.time).toHaveText(/00:00\s*\/\s*00:08/);

    await controls.playOrPause.click();
    await expect(controls.time).toHaveText(/00:01\s*\/\s*00:08/);
    const starts = await getStarts();
    expect(starts).toHaveLength(2);
    expectSameStart(starts);

    await controls.seekTo(0.5);
    await expect(controls.time).toHaveText(/00:0[45]\s*\/\s*00:08/);
    const startsAfterSeeking = (await getStarts()).slice(-2);
    expectSameStart(startsAfterSeeking);
    expect(startsAfterSeeking[0].offset).toBeCloseTo(4, 0);

    await controls.playOrPause.click();
    const pausedTime = await controls.time.textContent();
    await page.waitForTimeout(1200);
    await expect(controls.time).toHaveText(pausedTime!);
  });
});

test.describe('Plugins with a media player', () => {
  test('a slideshow changes the chapter while the audio plays', async ({ page }) => {
    const { section, controls, getState } = await openPlayer(page, 'media-slideshow');
    await expect(section.getByText('E2E slideshow chapter text')).toBeHidden();
    await controls.seekTo(0.4);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expect(section.getByText('E2E slideshow chapter text')).toBeVisible();
    expect((await getState()).currentTime).toBeGreaterThan(3.9);
  });

  test('an interactive medium stops at the end of a chapter', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'interactive-media');
    await controls.seekTo(0.4);
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await expectPaused(getState);
    expect((await getState()).currentTime).toBeCloseTo(MEDIA_DURATION_IN_S / 2, 0);
  });

  test('a media analysis starts playing at the clicked chapter', async ({ page }) => {
    const { section, getState } = await openPlayer(page, 'media-analysis');
    // The chapter's title in the bar comes before the one above its text
    await section.getByText('E2E Outro').first().click();
    await expectPlaying(getState);
    expect((await getState()).currentTime).toBeGreaterThanOrEqual(3.9);
  });

  test('an ear training test plays its sound', async ({ page }) => {
    const { controls, getState } = await openPlayer(page, 'ear-training', content => ({
      ...content,
      tests: content.tests.filter(({ soundMode }) => soundMode === 'source')
    }));
    await controls.playOrPause.click();
    await expectPlaying(getState);
    await controls.playOrPause.click();
    await expectPaused(getState);
  });

  test('the two players of a combined multitrack medium work independently', async ({ page }) => {
    const { section, controls } = await openPlayer(page, 'combined-multitrack-media');
    const secondPlayer = section.getByRole('group', { name: 'Player 2' });
    const getVideo = firstMediaState(section);
    const getTrack = firstMediaState(secondPlayer);
    await controls.playOrPause.click();
    await expectPlaying(getVideo);
    await expectPaused(getTrack);
    await playerControls(secondPlayer).playOrPause.click();
    await expectPlaying(getTrack);
  });
});

// These players create the sound from notes, with instrument samples from the web
test.describe('Players for notes', () => {
  // One quarter note each: C4, E4, G4, at 120 beats per minute
  const MIDI_FILE = Buffer.from(
    [
      '4d546864 00000006 0000 0001 01e0',
      '4d54726b 00000026',
      '00 ff5103 07a120',
      '00 903c64 8360 803c00 00 904064 8360 804000 00 904364 8360 804300',
      '00 ff2f00'
    ]
      .join('')
      .replaceAll(' ', ''),
    'hex'
  );

  test('abc notation is turned into sound and played', async ({ page }) => {
    const requestedFiles = await simulateInstrumentSamples(page);
    const section = await openPluginDocument(page, 'abc-notation', media);
    const controls = playerControls(section);
    const getState = firstMediaState(section);

    await controls.playOrPause.click();
    await controls.waitUntilLoaded();
    await expectPlaying(getState);
    // Eight quarter notes at 180 beats per minute
    expect(requestedFiles.sort()).toEqual(['A4', 'B4', 'C4', 'C5', 'D4', 'E4', 'F4', 'G4'].map(note => `${note}.mp3`));
    const { duration, loudness } = await getSoundOfMediaElement(section, 8);
    expect(duration).toBeCloseTo(2.87, 1);
    expect(Math.min(...loudness)).toBeGreaterThan(0.1);
    await controls.playOrPause.click();
    await expectPaused(getState);
  });

  test('MEI is turned into sound and played', async ({ page }) => {
    const requestedFiles = await simulateInstrumentSamples(page);
    const section = await openPluginDocument(page, 'musikisum/educandu-plugin-mei-studio', media, content => ({
      ...content,
      playbackEnabled: true
    }));
    const controls = playerControls(section);
    const getState = firstMediaState(section);
    await expect(section.locator('svg g.note').first()).toBeVisible();

    await controls.playOrPause.click();
    await controls.waitUntilLoaded();
    await expectPlaying(getState);
    // Two bars at 120 beats per minute and one second for the last note to fade out. The samples count octaves
    // from one lower.
    for (const note of ['C3', 'E3', 'G3', 'C4']) {
      expect(requestedFiles.some(file => file.includes(` ${note}.`))).toBe(true);
    }
    const { duration, loudness } = await getSoundOfMediaElement(section, 10);
    expect(duration).toBeCloseTo(5, 1);
    expect(Math.min(...loudness.slice(0, 8))).toBeGreaterThan(0.03);
    await controls.playOrPause.click();
    await expectPaused(getState);
  });

  test('the piano plays the pressed key and a MIDI file', async ({ page }) => {
    const requestedFiles = await simulateInstrumentSamples(page);
    const getStarts = await recordSoundStarts(page);
    await page.route('https://e2e.invalid/notes.mid', route =>
      route.fulfill({ contentType: 'audio/midi', headers: { 'access-control-allow-origin': '*' }, body: MIDI_FILE })
    );
    const section = await openPluginDocument(page, 'benewagner/educandu-plugin-piano', media, content => ({
      ...content,
      sourceUrl: 'https://e2e.invalid/notes.mid'
    }));
    const key = (midiValue: number) => section.locator(`[data-midi-value="${midiValue}"]`).first();
    const colorOf = (midiValue: number) => key(midiValue).evaluate(element => element.style.backgroundColor);
    await expect.poll(() => requestedFiles.length).toBe(30);

    await key(60).click({ delay: 100 });
    await expect.poll(async () => (await getStarts()).length).toBe(1);

    await section.getByRole('button', { name: 'Play MIDI' }).click();
    // Key 64 is lit for only 500 ms; the default back-off of expect.poll can miss it
    await expect.poll(() => colorOf(64), { intervals: [50] }).toBe('rgb(130, 226, 255)');
    await expect.poll(async () => (await getStarts()).length).toBe(4);
    await section.getByRole('button', { name: 'Stop MIDI' }).click();
    const [, first, second, third] = await getStarts();
    for (const interval of [second.when - first.when, third.when - second.when]) {
      expect(Math.abs(interval - 0.5)).toBeLessThan(0.2);
    }
  });
});

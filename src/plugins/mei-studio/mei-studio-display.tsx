import MeiDocument from './mei-document.tsx';
import { extractVoices } from './mei-voice-utils.ts';
import type { MeiVoice, VoiceVolumes } from './mei-voice-utils.ts';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import HttpClient from '../../api-clients/http-client.ts';
import { useDebouncedCallback, useIsMounted } from '../../ui/hooks.ts';
import React, { useEffect, useState } from 'react';
import MeiStudioPracticeControls from './mei-studio-practice-controls.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.ts';
import { DEFAULT_HIGHLIGHT_COLOR_VALUE, DEFAULT_REMOVE_SILENCE_VALUE, DEFAULT_TEMPO_VALUE } from './constants.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MeiStudioContent } from './mei-studio-info.tsx';

export default function MeiStudioDisplay({ content }: SectionDisplayProps<MeiStudioContent>) {
  const isMounted = useIsMounted();
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const httpClient = useService(HttpClient);
  const [voices, setVoices] = useState<MeiVoice[]>([]);

  const {
    sourceUrl,
    zoom,
    spacingSystem,
    measuresPerLine,
    width,
    copyrightNotice,
    soundEnabled,
    playbackEnabled,
    tempo,
    removeSilence,
    voiceVolumes,
    highlightColor,
    hiddenVoices
  } = content;
  const soundEnabledValue = soundEnabled ?? true;

  // Practice controls let learners try out ear-training settings without needing edit access -
  // seeded from the content's own values, then fully independent of them. Never written back to
  // content, so a page reload always returns to the author's saved settings.
  const [practiceTempo, setPracticeTempo] = useState(tempo ?? DEFAULT_TEMPO_VALUE);
  const [practiceRemoveSilence, setPracticeRemoveSilence] = useState(removeSilence ?? DEFAULT_REMOVE_SILENCE_VALUE);
  const [practiceVoiceVolumes, setPracticeVoiceVolumes] = useState(voiceVolumes || {});
  const [practiceHighlightColor, setPracticeHighlightColor] = useState(highlightColor || DEFAULT_HIGHLIGHT_COLOR_VALUE);
  const [practiceHiddenVoices, setPracticeHiddenVoices] = useState(hiddenVoices || []);

  // Both the tempo slider and the voice volume mixer fire their change event continuously while
  // dragging - feeding that straight into MeiDocument would re-run its expensive Verovio re-render
  // on every tick. So each gets a second, separate state that only feeds MeiDocument: the tempo
  // slider (our own StepSlider) exposes a proper "drag complete" event, so its document-facing
  // state only updates once, exactly when dragging ends. The mixer (TrackMixerDisplay, reused from
  // educandu) offers no such event, so its document-facing state is debounced instead. Either way,
  // practiceTempo/practiceVoiceVolumes keep updating immediately so the sliders themselves stay
  // responsive - only the (expensive) value passed to MeiDocument lags behind.
  const [documentTempo, setDocumentTempo] = useState(practiceTempo);
  const [documentVoiceVolumes, setDocumentVoiceVolumes] = useState(practiceVoiceVolumes);
  const setDocumentVoiceVolumesDebounced = useDebouncedCallback(setDocumentVoiceVolumes, 250);

  const handlePracticeVoiceVolumesChange = (newVoiceVolumes: VoiceVolumes) => {
    setPracticeVoiceVolumes(newVoiceVolumes);
    setDocumentVoiceVolumesDebounced(newVoiceVolumes);
  };

  const actualUrl = sourceUrl ? getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl }) : null;
  // Only send along the user's session cookies for the app's own CDN-hosted content. External
  // URLs typically respond with a wildcard `Access-Control-Allow-Origin: *` (no
  // `Access-Control-Allow-Credentials`), which browsers reject outright for credentialed
  // requests - so a credentialed request there wouldn't just be unnecessary, it would fail.
  const withCredentials = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  // Voices are only needed for the practice controls (voice mixer, hide-voice checkboxes) below,
  // which are ear-training tools and thus only relevant while playbackEnabled - fetched
  // independently from MeiDocument's own load (which keeps its raw MEI data private to avoid a
  // second, unrelated component reaching into the same Verovio toolkit singleton).
  useEffect(() => {
    setVoices([]);

    if (!soundEnabledValue || !playbackEnabled || !sourceUrl) {
      return () => {};
    }

    const abortController = new AbortController();

    (async () => {
      try {
        const res = await httpClient.get(actualUrl!, {
          responseType: 'text',
          withCredentials,
          signal: abortController.signal
        });
        if (isMounted.current) {
          setVoices(extractVoices(res.data));
        }
      } catch {
        // Voice detection is a soft convenience feature for the practice controls - if the file
        // can't be fetched/parsed here, those controls simply won't have a voice list to offer.
      }
    })();

    return () => abortController.abort();
  }, [soundEnabledValue, playbackEnabled, sourceUrl, actualUrl, withCredentials, httpClient, isMounted]);

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width || 100)}`}>
        <MeiDocument
          url={actualUrl}
          withCredentials={withCredentials}
          zoom={zoom}
          width={width}
          spacingSystem={spacingSystem}
          measuresPerLine={measuresPerLine}
          soundEnabled={soundEnabledValue}
          playbackEnabled={playbackEnabled}
          tempo={documentTempo}
          removeSilence={practiceRemoveSilence}
          voiceVolumes={documentVoiceVolumes}
          highlightColor={practiceHighlightColor}
          hiddenVoices={practiceHiddenVoices}
        />
      </div>
      {!!soundEnabledValue && !!sourceUrl && (
        <MeiStudioPracticeControls
          voices={voices}
          playbackEnabled={!!playbackEnabled}
          tempo={practiceTempo}
          removeSilence={practiceRemoveSilence}
          voiceVolumes={practiceVoiceVolumes}
          highlightColor={practiceHighlightColor}
          hiddenVoices={practiceHiddenVoices}
          onTempoChange={setPracticeTempo}
          onTempoChangeComplete={setDocumentTempo}
          onRemoveSilenceChange={setPracticeRemoveSilence}
          onVoiceVolumesChange={handlePracticeVoiceVolumesChange}
          onHighlightColorChange={setPracticeHighlightColor}
          onHiddenVoicesChange={setPracticeHiddenVoices}
        />
      )}
      {!!copyrightNotice && (
        <div className={`mx-auto mt-(--oma-page-padding) mb-0 ${contentWidthClassName(width || 100)}`}>
          <CopyrightNotice value={copyrightNotice} />
        </div>
      )}
    </div>
  );
}

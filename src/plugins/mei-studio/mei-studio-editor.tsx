import { Switch } from '../../components/switch.tsx';
import { Alert } from '../../components/alert.tsx';
import { countNotes, extractVoices } from './mei-voice-utils.ts';
import { useTranslation } from 'react-i18next';
import Info from '../../components/info.tsx';
import UrlInput from '../../components/url-input.tsx';
import StepSlider from '../../components/step-slider.tsx';
import { useIsMounted } from '../../ui/hooks.ts';
import React, { Fragment, useEffect, useState } from 'react';
import HttpClient from '../../api-clients/http-client.ts';
import MeiStudioVoiceTools from './mei-studio-voice-tools.tsx';
import {
  MAX_ZOOM_VALUE,
  MIN_ZOOM_VALUE,
  MAX_SPACING_SYSTEM_VALUE,
  MIN_SPACING_SYSTEM_VALUE,
  MAX_MEASURES_PER_LINE_VALUE,
  MIN_MEASURES_PER_LINE_VALUE,
  LARGE_FILE_SIZE_WARNING_THRESHOLD_IN_BYTES,
  MAX_NOTE_COUNT_FOR_PLAYBACK,
  MAX_TEMPO_VALUE,
  MIN_TEMPO_VALUE,
  DEFAULT_TEMPO_VALUE,
  DEFAULT_REMOVE_SILENCE_VALUE
} from './constants.ts';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { ensureAreExcluded } from '../../utils/array-utils.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { useService } from '../../components/container-context.ts';
import { usePercentageFormat } from '../../components/locale-context.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MeiVoice, VoiceVolumes } from './mei-voice-utils.ts';
import type { MeiStudioContent } from './mei-studio-info.tsx';

export default function MeiStudioEditor({ content, onContentChanged }: SectionEditorProps<MeiStudioContent>) {
  const { t } = useTranslation('musikisum/educandu-plugin-mei-studio');
  const isMounted = useIsMounted();
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const httpClient = useService(HttpClient);
  const percentageFormatter = usePercentageFormat();
  const [isFileTooLarge, setIsFileTooLarge] = useState(false);
  const [voices, setVoices] = useState<MeiVoice[]>([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [isTooLargeForPlayback, setIsTooLargeForPlayback] = useState(false);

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
  // Content saved before these fields existed doesn't have them yet, so fall back to the same
  // defaults getDefaultContent() uses for new content - otherwise the controls would show a value
  // that doesn't match what's actually being played back. `||`/`??` rather than a destructuring
  // default: a destructuring default only kicks in for `undefined`, not a stored `null`.
  const soundEnabledValue = soundEnabled ?? true;
  const tempoValue = tempo ?? DEFAULT_TEMPO_VALUE;
  const removeSilenceValue = removeSilence ?? DEFAULT_REMOVE_SILENCE_VALUE;
  const voiceVolumesValue = voiceVolumes || {};
  const hiddenVoicesValue = hiddenVoices || [];

  useEffect(() => {
    setIsFileTooLarge(false);

    if (!sourceUrl) {
      return () => {};
    }

    const actualUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    // Only send the user's session cookies for the app's own CDN-hosted content - external hosts
    // typically respond with a wildcard Access-Control-Allow-Origin, which browsers reject for
    // credentialed requests.
    const withCredentials = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    const abortController = new AbortController();

    (async () => {
      try {
        const res = await fetch(actualUrl, {
          method: 'HEAD',
          credentials: withCredentials ? 'include' : 'omit',
          signal: abortController.signal
        });
        const contentLength = Number(res.headers.get('content-length'));
        if (isMounted.current && contentLength > LARGE_FILE_SIZE_WARNING_THRESHOLD_IN_BYTES) {
          setIsFileTooLarge(true);
        }
      } catch {
        // The file size is only used for a soft warning, so a failed HEAD request (e.g. no
        // CORS support on an external host) is not worth surfacing as an error to the user.
      }
    })();

    return () => abortController.abort();
  }, [sourceUrl, clientConfig, isMounted]);

  // isTooLargeForPlayback needs this regardless of playbackEnabled - audio playback itself is a
  // general feature (see mei-document.tsx), not an ear-training-only one, so it only depends on
  // soundEnabled. voices is used further down only for the ear-training tools (hide-voice
  // checkboxes, volume mixer), which stay gated behind playbackEnabled - fetching it here
  // regardless just means it goes unused in that case, which is cheap (a client-side XML parse)
  // compared to what MeiDocument itself already does for audio generation while sound is on.
  useEffect(() => {
    setVoices([]);
    setIsTooLargeForPlayback(false);

    if (!soundEnabledValue || !sourceUrl) {
      return () => {};
    }

    const actualUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    const withCredentials = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    const abortController = new AbortController();

    (async () => {
      setIsLoadingVoices(true);
      try {
        const res = await httpClient.get(actualUrl, {
          responseType: 'text',
          withCredentials,
          signal: abortController.signal
        });
        if (isMounted.current) {
          setVoices(extractVoices(res.data));
          setIsTooLargeForPlayback(countNotes(res.data) > MAX_NOTE_COUNT_FOR_PLAYBACK);
        }
      } catch {
        // Voice detection is a soft convenience feature for the dropdown below - if the file
        // can't be fetched/parsed here, the user simply won't get a voice list to pick from.
      } finally {
        if (isMounted.current) {
          setIsLoadingVoices(false);
        }
      }
    })();

    return () => abortController.abort();
  }, [soundEnabledValue, sourceUrl, clientConfig, httpClient, isMounted]);

  const triggerContentChanged = (newContentValues: Partial<MeiStudioContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleSourceUrlChange = (value: string) => {
    triggerContentChanged({ sourceUrl: value });
  };

  const handleZoomChange = (newValue: number) => {
    triggerContentChanged({ zoom: newValue });
  };

  const handleSpacingSystemChange = (newValue: number) => {
    triggerContentChanged({ spacingSystem: newValue });
  };

  const handleMeasuresPerLineChange = (newValue: number) => {
    triggerContentChanged({ measuresPerLine: newValue });
  };

  const formatMeasuresPerLine = (value: number) => (value === 0 ? t('automatic') : value.toString());

  const handleWidthChange = (newValue: number) => {
    triggerContentChanged({ width: newValue });
  };

  const handleCopyrightNoticeChange = (value: string) => {
    triggerContentChanged({ copyrightNotice: value });
  };

  const handleSoundEnabledChange = (newValue: boolean) => {
    triggerContentChanged({ soundEnabled: newValue });
  };

  const handlePlaybackEnabledChange = (newValue: boolean) => {
    triggerContentChanged({ playbackEnabled: newValue });
  };

  const handleTempoChange = (newValue: number) => {
    triggerContentChanged({ tempo: newValue });
  };

  const handleRemoveSilenceChange = (newValue: boolean) => {
    triggerContentChanged({ removeSilence: newValue });
  };

  const handleVoiceVolumesChange = (newVoiceVolumes: VoiceVolumes) => {
    triggerContentChanged({ voiceVolumes: newVoiceVolumes });
  };

  const handleHighlightColorChange = (hexColor: string) => {
    triggerContentChanged({ highlightColor: hexColor });
  };

  const handleHiddenVoicesChange = (newHiddenVoices: string[]) => {
    triggerContentChanged({ hiddenVoices: newHiddenVoices });
  };

  const allowedSourceTypes = ensureAreExcluded(Object.values(SOURCE_TYPE), [
    SOURCE_TYPE.youtube,
    SOURCE_TYPE.wikimedia
  ]);

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} allowedSourceTypes={allowedSourceTypes} />
        </FormItem>
        {!!isFileTooLarge && (
          <FormItem columns="editor" label=" " colon={false}>
            <Alert type="warning" showIcon message={t('largeFileWarning')} />
          </FormItem>
        )}
        <FormItem label={t('common:copyrightNotice')} columns="editor">
          <CopyrightNoticeEditor value={copyrightNotice} sourceUrl={sourceUrl} onChange={handleCopyrightNoticeChange} />
        </FormItem>
        <FormItem label={t('zoom')} columns="editor">
          <StepSlider
            alignOuterLabels
            step={0.05}
            value={zoom}
            marksStep={0.05}
            labelsStep={0.25}
            min={MIN_ZOOM_VALUE}
            max={MAX_ZOOM_VALUE}
            onChange={handleZoomChange}
            formatter={percentageFormatter}
          />
        </FormItem>
        <FormItem label={t('spacingSystem')} columns="editor">
          <StepSlider
            alignOuterLabels
            step={1}
            value={spacingSystem}
            marksStep={6}
            labelsStep={12}
            min={MIN_SPACING_SYSTEM_VALUE}
            max={MAX_SPACING_SYSTEM_VALUE}
            onChange={handleSpacingSystemChange}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('measuresPerLineInfo')}>{t('measuresPerLine')}</Info>} columns="editor">
          <StepSlider
            alignOuterLabels
            step={1}
            value={measuresPerLine}
            marksStep={2}
            labelsStep={4}
            min={MIN_MEASURES_PER_LINE_VALUE}
            max={MAX_MEASURES_PER_LINE_VALUE}
            onChange={handleMeasuresPerLineChange}
            formatter={formatMeasuresPerLine}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} alignOuterLabels />
        </FormItem>
        <FormItem label={<Info tooltip={t('soundEnabledInfo')}>{t('playbackSettings')}</Info>} columns="editor">
          <Switch checked={soundEnabledValue} onChange={handleSoundEnabledChange} />
        </FormItem>
        {!!soundEnabledValue && (
          <Fragment>
            <FormItem label={<Info tooltip={t('tempoInfo')}>{t('tempo')}</Info>} columns="editor">
              <StepSlider
                alignOuterLabels
                step={0.05}
                value={tempoValue}
                marksStep={0.25}
                labelsStep={0.25}
                min={MIN_TEMPO_VALUE}
                max={MAX_TEMPO_VALUE}
                onChange={handleTempoChange}
                formatter={percentageFormatter}
              />
            </FormItem>
            <FormItem label={<Info tooltip={t('removeSilenceInfo')}>{t('removeSilence')}</Info>} columns="editor">
              <Switch checked={removeSilenceValue} onChange={handleRemoveSilenceChange} />
            </FormItem>
            {!!isTooLargeForPlayback && (
              <FormItem columns="editor" label=" " colon={false}>
                <Alert type="warning" showIcon message={t('playbackTooLargeWarning')} />
              </FormItem>
            )}
            <FormItem label={<Info tooltip={t('playbackEnabledInfo')}>{t('playbackEnabled')}</Info>} columns="editor">
              <Switch checked={playbackEnabled} onChange={handlePlaybackEnabledChange} />
            </FormItem>
            {!!playbackEnabled && !isLoadingVoices && !!voices.length && (
              <FormItem columns="editor" label=" " colon={false}>
                <MeiStudioVoiceTools
                  colorRowClassName="gap-2"
                  voices={voices}
                  hiddenVoices={hiddenVoicesValue}
                  voiceVolumes={voiceVolumesValue}
                  highlightColor={highlightColor}
                  onHiddenVoicesChange={handleHiddenVoicesChange}
                  onVoiceVolumesChange={handleVoiceVolumesChange}
                  onHighlightColorChange={handleHighlightColorChange}
                />
              </FormItem>
            )}
          </Fragment>
        )}
      </Form>
    </div>
  );
}

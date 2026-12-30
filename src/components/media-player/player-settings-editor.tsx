import Info from '../info.tsx';
import UrlInput from '../url-input.tsx';
import React, { Fragment } from 'react';
import { Radio } from '../radio.tsx';
import { Switch } from '../switch.tsx';
import { useTranslation } from 'react-i18next';
import { useStableCallback } from '../../ui/hooks.js';
import MediaVolumeSlider from './media-volume-slider.tsx';
import ObjectWidthSlider from '../object-width-slider.tsx';
import WarningIcon from '../icons/general/warning-icon.jsx';
import { ensureIsExcluded } from '../../utils/array-utils.ts';
import { memoAndTransformProps } from '../../ui/react-helper.jsx';
import { MEDIA_ASPECT_RATIO, MULTITRACK_PLAYER_TYPE, SOURCE_TYPE, type ValueOf } from '../../domain/constants.ts';
import { FormItem } from '../form.tsx';
import type { RadioChangeEvent } from '../radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

// The form items for the settings of a player's content; the `use…` props choose the ones it has

type MultitrackPlayerType = ValueOf<typeof MULTITRACK_PLAYER_TYPE>;
type AspectRatio = ValueOf<typeof MEDIA_ASPECT_RATIO>;

type PlayerSettings = {
  multitrackPlayerType?: MultitrackPlayerType;
  showVideo?: boolean;
  aspectRatio?: AspectRatio;
  posterImage?: { sourceUrl: string };
  width?: number;
  initialVolume: number;
};

type PlayerSettingsEditorProps = {
  content: PlayerSettings;
  useMultitrackPlayerType?: boolean;
  useShowVideo?: boolean;
  useAspectRatio?: boolean;
  usePosterImage?: boolean;
  useWidth?: boolean;
  disableVideo?: boolean;
  // Gets the whole content with the changed settings
  onContentChange: (content: PlayerSettings) => void;
};

function PlayerSettingsEditor({
  content,
  useMultitrackPlayerType = false,
  useShowVideo = false,
  useAspectRatio = false,
  usePosterImage = false,
  useWidth = false,
  disableVideo = false,
  onContentChange
}: PlayerSettingsEditorProps) {
  const { t } = useTranslation('playerSettingsEditor');

  const { multitrackPlayerType, showVideo, aspectRatio, posterImage, width, initialVolume } = content;

  const changeContent = (newContentValues: Partial<PlayerSettings>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChange(newContent);
  };

  const handleMultitrackPlayerTypeChanged = (event: RadioChangeEvent<MultitrackPlayerType>) => {
    const newMultitrackPlayerType = event.target.value;

    const newContent: Partial<PlayerSettings> = { multitrackPlayerType: newMultitrackPlayerType };

    if (useShowVideo && newMultitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise) {
      newContent.showVideo = false;
    }

    if (useAspectRatio && newMultitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise) {
      newContent.aspectRatio = MEDIA_ASPECT_RATIO.sixteenToNine;
    }

    if (usePosterImage && newMultitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise) {
      newContent.posterImage = { sourceUrl: '' };
    }

    changeContent(newContent);
  };

  const handleShowVideoChanged = (newShowVideo: boolean) => {
    const newContent: Partial<PlayerSettings> = { showVideo: newShowVideo };

    if (useAspectRatio && !newShowVideo) {
      newContent.aspectRatio = MEDIA_ASPECT_RATIO.sixteenToNine;
    }

    if (usePosterImage && !newShowVideo) {
      newContent.posterImage = { sourceUrl: '' };
    }

    changeContent(newContent);
  };

  const handleAspectRatioChanged = (event: RadioChangeEvent<AspectRatio>) => {
    changeContent({ aspectRatio: event.target.value });
  };

  const handlePosterImageSourceUrlChange = (url: string) => {
    changeContent({ posterImage: { sourceUrl: url } });
  };

  const handleWidthChanged = (newValue: number) => {
    changeContent({ width: newValue });
  };

  const handleInitialVolumeChange = (newValue: number) => {
    changeContent({ initialVolume: newValue });
  };

  return (
    <Fragment>
      {!!useMultitrackPlayerType && (
        <FormItem label={t('multitrackPlayerType')} columns="editor">
          <div>
            <RadioGroup
              defaultValue={MULTITRACK_PLAYER_TYPE.default}
              value={multitrackPlayerType}
              onChange={handleMultitrackPlayerTypeChanged}
            >
              <RadioButton value={MULTITRACK_PLAYER_TYPE.default}>{t('multitrackPlayerType_default')}</RadioButton>
              <RadioButton value={MULTITRACK_PLAYER_TYPE.precise}>{t('multitrackPlayerType_precise')}</RadioButton>
            </RadioGroup>
            <div className="pt-2.5 text-(length:--oma-font-size-sm) italic">
              {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default
                ? t('multitrackPlayerTypeInfo_default')
                : t('multitrackPlayerTypeInfo_precise')}
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-[5px] pt-2.5 text-(length:--oma-font-size-sm) italic [align-items:start]">
              {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default && (
                <Fragment>
                  <WarningIcon className="pt-[3px] text-warning-dark" />
                  <div>{t('multitrackPlayerTypeWarning1_default')}</div>
                  <WarningIcon className="pt-[3px] text-warning-dark" />
                  <div>{t('multitrackPlayerTypeWarning2_default')}</div>
                </Fragment>
              )}
              {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise && (
                <Fragment>
                  <WarningIcon className="pt-[3px] text-warning-dark" />
                  <div>{t('multitrackPlayerTypeWarning_precise')}</div>
                </Fragment>
              )}
            </div>
          </div>
        </FormItem>
      )}
      {!!useShowVideo && (
        <FormItem label={t('videoDisplay')} columns="editor">
          <Switch
            size="small"
            checked={showVideo}
            onChange={handleShowVideoChanged}
            disabled={
              disableVideo || (useMultitrackPlayerType && multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise)
            }
          />
        </FormItem>
      )}
      {!!useAspectRatio && (
        <FormItem label={t('common:aspectRatio')} columns="editor">
          <RadioGroup
            defaultValue={MEDIA_ASPECT_RATIO.sixteenToNine}
            value={aspectRatio}
            disabled={disableVideo || (useShowVideo && !showVideo)}
            onChange={handleAspectRatioChanged}
          >
            {Object.values(MEDIA_ASPECT_RATIO).map(ratio => (
              <RadioButton key={ratio} value={ratio}>
                {ratio}
              </RadioButton>
            ))}
          </RadioGroup>
        </FormItem>
      )}
      {!!usePosterImage && (
        <FormItem label={t('common:posterImageUrl')} columns="editor">
          <UrlInput
            value={posterImage?.sourceUrl}
            onChange={handlePosterImageSourceUrlChange}
            allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
            disabled={disableVideo || (useShowVideo && !showVideo)}
          />
        </FormItem>
      )}
      {!!useWidth && (
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width ?? 100} onChange={handleWidthChanged} />
        </FormItem>
      )}
      <FormItem
        label={<Info tooltip={t('multitrackInitialVolumeInfo')}>{t('common:initialVolume')}</Info>}
        columns="editor"
      >
        <MediaVolumeSlider
          value={initialVolume}
          useValueLabel
          useButton={false}
          showIOSWarning={multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default}
          onChange={handleInitialVolumeChange}
        />
      </FormItem>
    </Fragment>
  );
}

export default memoAndTransformProps(PlayerSettingsEditor, ({ onContentChange, ...rest }) => ({
  onContentChange: useStableCallback(onContentChange),
  ...rest
}));

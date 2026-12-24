import type { ComponentType, ReactNode } from 'react';
import { Modal } from '../modal.tsx';
import { Spin } from '../spin.tsx';
import { Button } from '../ui/button.tsx';
import JsMediaPlayer from './media-player.jsx';
import { useTranslation } from 'react-i18next';
import { useService } from '../container-context.js';
import ClientConfig from '../../bootstrap/client-config.js';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import JsTimecodeFineTunningInput from './timecode-fine-tunning-input.jsx';
import { MEDIA_SCREEN_MODE, RESOURCE_TYPE } from '../../domain/constants.js';
import { getAccessibleUrl, getSourceDuration } from '../../utils/source-utils.js';
import { analyzeMediaUrl, ensureValidMediaPosition } from '../../utils/media-utils.js';
import { noop } from '../../utils/noop.ts';
import { modalClassName, modalBodyClassName } from '../utility-classes.ts';

// A button that opens a dialog with a player of the media, in which a part of it is chosen (as fractions of its
// duration, from 0 to 1): at the current position, or to the millisecond.

type MediaRange = [number, number];

type MediaInfo = {
  resourceType: string;
  sanitizedUrl: string;
  duration: number;
};

type RangePart = { startPosition: number; text: string };

// The media player and the time code input are JavaScript (their inferred props are too narrow for these callers)
const MediaPlayer = JsMediaPlayer as unknown as ComponentType<{
  allowLoop: boolean;
  allowPartClick: boolean;
  allowPlaybackRate: boolean;
  millisecondsLength: number;
  parts: RangePart[];
  screenMode: string;
  screenWidth: number;
  sourceUrl: string;
  onProgress: (timecode: number) => void;
}>;
const TimecodeFineTunningInput = JsTimecodeFineTunningInput as unknown as ComponentType<{
  lowerLimit: number;
  upperLimit: number;
  value: number;
  onValueChange: (value: number) => void;
}>;

const MINIMUM_LENGTH_IN_MILLISECONDS = 100;

const DEFAULT_MEDIA_RANGE_SELECTOR_RANGE: MediaRange = [0, 1];

type MediaRangeSelectorProps = {
  sourceUrl?: string;
  range?: MediaRange;
  onRangeChange?: (range: MediaRange) => void;
};

function MediaRangeSelector({
  sourceUrl = '',
  range = DEFAULT_MEDIA_RANGE_SELECTOR_RANGE,
  onRangeChange = noop
}: MediaRangeSelectorProps) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaRangeSelector');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentRange, setCurrentRange] = useState<MediaRange>(range);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [currentMediaInfo, setCurrentMediaInfo] = useState<MediaInfo | null>(null);
  const [isRetrievingMediaInfo, setIsRetrievingMediaInfo] = useState(false);

  const currentStartTime = useMemo(
    () => Math.trunc(currentRange[0] * (currentMediaInfo?.duration ?? Number.NaN)),
    [currentRange, currentMediaInfo]
  );
  const currentEndTime = useMemo(
    () => Math.trunc(currentRange[1] * (currentMediaInfo?.duration ?? Number.NaN)),
    [currentRange, currentMediaInfo]
  );

  useEffect(() => setCurrentRange(range), [range]);

  useEffect(() => {
    setCurrentPosition(currentMediaInfo?.duration ? currentProgress / currentMediaInfo.duration : 0);
  }, [currentProgress, currentMediaInfo]);

  const handleSelectButtonClick = async () => {
    setIsModalOpen(true);
    try {
      setIsRetrievingMediaInfo(true);
      const accessibleUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

      const { resourceType, sanitizedUrl } = analyzeMediaUrl(accessibleUrl);
      const duration = await getSourceDuration({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

      setCurrentMediaInfo({ resourceType, sanitizedUrl, duration });
    } catch {
      setCurrentMediaInfo(null);
    } finally {
      setIsRetrievingMediaInfo(false);
    }
  };

  const handleApply = () => {
    setCurrentProgress(0);
    onRangeChange(currentRange);
    setIsModalOpen(false);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setCurrentProgress(0);
    setCurrentRange(range);
    setCurrentMediaInfo(null);
  };

  const handleSetMaxRange = () => {
    setCurrentRange([0, 1]);
  };

  const modalRender = (modal: ReactNode) => <div onClick={event => event.stopPropagation()}>{modal}</div>;

  // The buttons and inputs that call these are only shown with the media info
  const duration = () => (currentMediaInfo as MediaInfo).duration;

  const handleSetAsStartClick = () => {
    const newRangeStart = ensureValidMediaPosition(currentProgress / duration());
    setCurrentRange([newRangeStart, currentRange[1]]);
  };

  const handleSetAsEndClick = () => {
    const newRangeEnd = ensureValidMediaPosition(currentProgress / duration());
    setCurrentRange([currentRange[0], newRangeEnd]);
  };

  const handleProgress = (timecode: number) => {
    setCurrentProgress(timecode);
  };

  const handleStartFineTunningValueChange = (newValue: number) => {
    const newRangeStart = ensureValidMediaPosition(newValue / duration());
    setCurrentRange([newRangeStart, currentRange[1]]);
  };

  const handleEndFineTunningValueChange = (newValue: number) => {
    const newRangeEnd = ensureValidMediaPosition(newValue / duration());
    setCurrentRange([currentRange[0], newRangeEnd]);
  };

  function getCurrentRangeParts(): RangePart[] {
    return [
      { startPosition: currentRange[0] || Number.MIN_VALUE, text: t('start') },
      { startPosition: currentRange[1] || 1, text: t('end') }
    ];
  }

  const renderFooter = () => (
    <div className="flex flex-wrap justify-between">
      <Button variant="outline" onClick={handleSetMaxRange}>
        {t('clearRange')}
      </Button>
      <div className="-mt-2.5 -ml-2.5 flex pt-2.5 *:mt-2.5 *:ml-2.5">
        <Button variant="outline" onClick={handleCancel}>
          {t('common:cancel')}
        </Button>
        <Button onClick={handleApply}>{t('common:apply')}</Button>
      </div>
    </div>
  );

  const getScreenMode = () => {
    return currentMediaInfo?.resourceType === RESOURCE_TYPE.video ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.none;
  };

  return (
    <div>
      <Button onClick={handleSelectButtonClick}>{t('common:select')}</Button>
      <Modal
        width="70%"
        open={isModalOpen}
        className={modalClassName}
        title={t('modalTitle')}
        onOk={handleApply}
        okText={t('common:apply')}
        okButtonProps={{ disabled: isRetrievingMediaInfo || !currentMediaInfo }}
        onCancel={handleCancel}
        cancelText={t('common:cancel')}
        modalRender={modalRender}
        footer={renderFooter()}
        destroyOnClose
        centered
      >
        <div className={modalBodyClassName}>
          {!!isRetrievingMediaInfo && (
            <div className="flex min-h-[250px] items-center justify-center">
              <Spin tip={t('loadingMessage')}>&nbsp;</Spin>
            </div>
          )}
          {!isRetrievingMediaInfo && !currentMediaInfo && (
            <div className="flex min-h-[250px] items-center justify-center">{t('errorMessage')}</div>
          )}
          {!isRetrievingMediaInfo && !!currentMediaInfo && (
            <Fragment>
              <div className="bg-background-light pt-[15px] pr-5 pb-2.5 pl-5">
                <MediaPlayer
                  allowLoop
                  allowPartClick
                  allowPlaybackRate
                  millisecondsLength={3}
                  parts={getCurrentRangeParts()}
                  screenMode={getScreenMode()}
                  screenWidth={70}
                  sourceUrl={currentMediaInfo.sanitizedUrl}
                  onProgress={handleProgress}
                />
              </div>
              <div className="mt-[30px] mb-[15px] grid grid-flow-row place-content-center gap-content">
                <div className="-mt-2.5 mb-5 -ml-2.5 flex flex-wrap items-baseline *:mt-2.5 *:ml-2.5">
                  <span>{t('selectRangeLabel')}</span>
                  <div className="grid grid-flow-col gap-control-wide">
                    <Button
                      variant="outline"
                      onClick={handleSetAsStartClick}
                      disabled={currentRange[1] <= currentPosition}
                    >
                      {`${t('as')} ${t('startTime')}`}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSetAsEndClick}
                      disabled={currentPosition <= currentRange[0]}
                    >
                      {`${t('as')} ${t('endTime')}`}
                    </Button>
                  </div>
                </div>
                <div className="grid grid-flow-row place-content-center gap-content">
                  <div className="-mt-2.5 mb-control -ml-2.5 flex flex-wrap items-center justify-between *:mt-2.5 *:ml-2.5">
                    <span>
                      <b>{t('startTime')}:</b>
                    </span>
                    <TimecodeFineTunningInput
                      lowerLimit={0}
                      upperLimit={currentEndTime - MINIMUM_LENGTH_IN_MILLISECONDS}
                      value={currentStartTime}
                      onValueChange={handleStartFineTunningValueChange}
                    />
                  </div>
                  <div className="-mt-2.5 mb-control -ml-2.5 flex flex-wrap items-center justify-between *:mt-2.5 *:ml-2.5">
                    <span>
                      <b>{t('endTime')}:</b>
                    </span>
                    <TimecodeFineTunningInput
                      lowerLimit={currentStartTime + MINIMUM_LENGTH_IN_MILLISECONDS}
                      upperLimit={currentMediaInfo?.duration || 0}
                      value={currentEndTime}
                      onValueChange={handleEndFineTunningValueChange}
                    />
                  </div>
                </div>
              </div>
            </Fragment>
          )}
        </div>
      </Modal>
    </div>
  );
}

export default MediaRangeSelector;

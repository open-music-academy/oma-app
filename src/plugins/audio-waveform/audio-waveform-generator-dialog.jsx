import PropTypes from 'prop-types';
import classNames from 'classnames';
import Logger from '../../common/logger.js';
import { useTranslation } from 'react-i18next';
import { cssUrl } from '../../utils/css-utils.js';
import * as reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../components/empty-state.jsx';
import HttpClient from '../../api-clients/http-client.ts';
import ColorPicker from '../../components/color-picker.jsx';
import { handleApiError } from '../../ui/error-helper.js';
import { submitForm } from '../../components/form.tsx';
import { Modal } from '../../components/modal.tsx';
import { Spin } from '../../components/spin.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import { useService } from '../../components/container-context.js';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { CloudUploadIcon, SearchIcon } from '../../components/icons/icons.tsx';
import { IMAGE_OPTIMIZATION_THRESHOLD_WIDTH } from '../../domain/constants.js';
import { createWaveformImageUrl, extractPeaks } from './audio-waveform-utils.js';
import MediaLibraryApiClient from '../../api-clients/media-library-api-client.js';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import ResourceSelectorDialog from '../../components/resource-selector/resource-selector-dialog.jsx';
import MediaLibraryMetadataForm from '../../components/resource-selector/media-library/media-library-metadata-form.jsx';
import {
  DEFAULT_WAVEFORM_BACKGROUND_COLOR,
  DEFAULT_WAVEFORM_BASELINE_COLOR,
  DEFAULT_WAVEFORM_PEN_COLOR
} from './constants.js';
import { noop } from '../../utils/noop.ts';
import { modalBodyClassName } from '../../components/utility-classes.ts';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

const logger = new Logger(import.meta.url);

function AudioWaveformGeneratorDialog({ isOpen = false, onSelect = noop, onCancel = noop }) {
  const dropzoneRef = useRef();
  const metadataFormRef = useRef(null);
  const { t } = useTranslation('audioWaveform');
  const clientConfig = useService(ClientConfig);
  const httpClient = useSessionAwareApiClient(HttpClient);
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  const [imageUrl, setImageUrl] = useState(null);
  const [generatedPeaks, setGeneratedPeaks] = useState(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isGeneratingPeaks, setIsGeneratingPeaks] = useState(false);
  const [waveformPenColor, setWaveformPenColor] = useState(DEFAULT_WAVEFORM_PEN_COLOR);
  const [isResourceSelectorDialogOpen, setIsResourceSelectorDialogOpen] = useState(false);
  const [waveformBaselineColor, setWaveformBaselineColor] = useState(DEFAULT_WAVEFORM_BASELINE_COLOR);
  const [waveformBackgroundColor, setWaveformBackgroundColor] = useState(DEFAULT_WAVEFORM_BACKGROUND_COLOR);

  useEffect(() => {
    if (!generatedPeaks) {
      setImageUrl(null);
      return () => {};
    }

    const url = createWaveformImageUrl({
      peaks: generatedPeaks,
      width: IMAGE_OPTIMIZATION_THRESHOLD_WIDTH,
      height: Math.round(IMAGE_OPTIMIZATION_THRESHOLD_WIDTH / 2.5),
      penWidth: 2,
      smoothing: true,
      penColor: waveformPenColor,
      baselineColor: waveformBaselineColor,
      backgroundColor: waveformBackgroundColor
    });

    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [generatedPeaks, waveformPenColor, waveformBaselineColor, waveformBackgroundColor]);

  const generatePeaks = async getAudioFileFunc => {
    setIsGeneratingPeaks(true);

    const audioContext = new AudioContext();

    try {
      const blob = await getAudioFileFunc();
      const peaks = await extractPeaks(blob, audioContext, IMAGE_OPTIMIZATION_THRESHOLD_WIDTH);
      setGeneratedPeaks(peaks);
    } catch (error) {
      handleApiError({ error, logger, t });
      setGeneratedPeaks(null);
    } finally {
      setIsGeneratingPeaks(false);
    }
  };

  const uploadFileToMediaLibrary = async ({ shortDescription, languages, licenses, tags }) => {
    const filename = 'waveform.png';

    let cdnUrl = null;
    setIsUploadingFile(true);
    try {
      const blob = await fetch(imageUrl).then(res => res.blob());
      const file = new File([blob], filename);

      const uploadedFile = await mediaLibraryApiClient.createMediaLibraryItem({
        file,
        shortDescription,
        languages,
        licenses,
        allRightsReserved: false,
        tags
      });

      cdnUrl = uploadedFile.portableUrl;
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsUploadingFile(false);
    }

    return cdnUrl;
  };

  const handleFileDrop = file => {
    generatePeaks(() => Promise.resolve(file));
  };

  const handleUploadAudioFileButtonClick = () => {
    dropzoneRef.current.open();
  };

  const handleSearchAudioFileButtonClick = () => {
    setIsResourceSelectorDialogOpen(true);
  };

  const handleResourceSelectorDialogSelect = sourceUrl => {
    setIsResourceSelectorDialogOpen(false);
    generatePeaks(async () => {
      const url = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

      const response = await httpClient.get(url, {
        responseType: 'blob',
        withCredentials: isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
      });

      return response.data;
    });
  };

  const handleResourceSelectorDialogClose = () => {
    setIsResourceSelectorDialogOpen(false);
  };

  const handleRegenerateImageButtonClick = () => {
    setImageUrl(null);
    setGeneratedPeaks(null);
  };

  const handleModalOk = () => {
    submitForm(metadataFormRef.current);
  };

  const handleMetadataFormFinish = async metadata => {
    const cdnUrl = await uploadFileToMediaLibrary(metadata);
    if (cdnUrl) {
      setImageUrl(null);
      setGeneratedPeaks(null);
      metadataFormRef.current.reset();
      onSelect(cdnUrl);
    }
  };

  const getDropzoneClasses = isDragActive =>
    classNames(
      'AudioWaveformGeneratorDialog-dropzone relative grid flex-[1_0_auto] rounded-md border bg-background-light',
      isDragActive ? 'border-solid' : 'border-dashed border-primary',
      isDragActive
        && !isGeneratingPeaks
        && "is-dropping border-success [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      isDragActive
        && isGeneratingPeaks
        && 'is-drop-rejected border-destructive [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );

  const renderDropzone = () => {
    return (
      <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={fs => fs.length && handleFileDrop(fs[0])}>
        {({ getRootProps, getInputProps, isDragActive }) => (
          <div {...getRootProps({ className: getDropzoneClasses(isDragActive) })}>
            <div className="AudioWaveformGeneratorDialog-dropzoneContent grid content-around p-content">
              <input {...getInputProps()} hidden />
              <EmptyState
                compact
                icon={<SearchIcon aria-label="search" />}
                title={t('searchAudioFileEmptyStateTitle')}
                subtitle={t('searchAudioFileEmptyStateSubtitle')}
                button={{
                  isDefaultType: true,
                  text: t('common:browse'),
                  onClick: handleSearchAudioFileButtonClick
                }}
              />
              <div className="AudioWaveformGeneratorDialog-dropzoneContentDivider min-w-[80%]">
                <Divider plain>{t('common:or')}</Divider>
              </div>
              <EmptyState
                compact
                icon={<CloudUploadIcon aria-label="cloud-upload" />}
                title={t('uploadAudioFileEmptyStateTitle')}
                subtitle={t('common:mediaUploadEmptyStateSubtitle')}
                button={{
                  isDefaultType: true,
                  text: t('common:browse'),
                  onClick: handleUploadAudioFileButtonClick
                }}
              />
            </div>
          </div>
        )}
      </ReactDropzone>
    );
  };

  const renderGeneratingPeaks = () => {
    return (
      <div className="AudioWaveformGeneratorDialog-generatingPeaksSpinner grid flex-[1_0_auto] content-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_60%,transparent)]">
        <Spin size="large" />
      </div>
    );
  };

  const renderGeneratedWafevorm = () => {
    return (
      <div className="AudioWaveformGeneratorDialog-generatedWaveform flex-[1_0_auto]">
        <div
          className="AudioWaveformGeneratorDialog-generatedWaveformImage grid h-[250px] items-center justify-items-center bg-contain bg-center bg-no-repeat"
          style={{ backgroundImage: cssUrl(imageUrl) }}
        />
        <Button variant="outline" onClick={handleRegenerateImageButtonClick}>
          {t('dialogRegenerateButton')}
        </Button>
      </div>
    );
  };

  const renderColorPickers = () => {
    return (
      <div className="AudioWaveformGeneratorDialog-colorPickers mt-[30px] grid auto-cols-max grid-flow-col gap-control-wide phone:grid-flow-row phone:place-content-start">
        <div className="AudioWaveformGeneratorDialog-colorPicker grid grid-flow-col place-content-between place-items-center gap-[5px]">
          <span>{t('penColor')}: </span>
          <ColorPicker color={waveformPenColor} onChange={setWaveformPenColor} inline />
        </div>
        <div className="AudioWaveformGeneratorDialog-colorPicker grid grid-flow-col place-content-between place-items-center gap-[5px]">
          <span>{t('baselineColor')}: </span>
          <ColorPicker color={waveformBaselineColor} onChange={setWaveformBaselineColor} inline />
        </div>
        <div className="AudioWaveformGeneratorDialog-colorPicker grid grid-flow-col place-content-between place-items-center gap-[5px]">
          <span>{t('backgroundColor')}: </span>
          <ColorPicker color={waveformBackgroundColor} onChange={setWaveformBackgroundColor} inline />
        </div>
      </div>
    );
  };

  return (
    <Fragment>
      <Modal
        centered
        open={isOpen}
        onOk={handleModalOk}
        onCancel={onCancel}
        title={t('dialogTitle')}
        okText={t('dialogOkText')}
        className="AudioWaveformGeneratorDialog w-auto!"
        okButtonProps={{ disabled: !imageUrl || isGeneratingPeaks, loading: isUploadingFile }}
      >
        <div
          className={`AudioWaveformGeneratorDialog-body ${modalBodyClassName} grid grid-cols-[1.5fr_1fr] gap-[50px] phone:grid-cols-[auto] phone:gap-[15px]`}
        >
          <div className="AudioWaveformGeneratorDialog-bodyColumn flex flex-col">
            {!imageUrl && !isGeneratingPeaks && renderDropzone()}
            {!imageUrl && !!isGeneratingPeaks && renderGeneratingPeaks()}
            {!!imageUrl && renderGeneratedWafevorm()}
            {renderColorPickers()}
          </div>
          <MediaLibraryMetadataForm
            formRef={metadataFormRef}
            useAllRightsReserved={false}
            onFinish={handleMetadataFormFinish}
          />
        </div>
      </Modal>
      <ResourceSelectorDialog
        isOpen={isResourceSelectorDialogOpen}
        onSelect={handleResourceSelectorDialogSelect}
        onClose={handleResourceSelectorDialogClose}
      />
    </Fragment>
  );
}

AudioWaveformGeneratorDialog.propTypes = {
  isOpen: PropTypes.bool,
  onCancel: PropTypes.func,
  onSelect: PropTypes.func
};

export default AudioWaveformGeneratorDialog;

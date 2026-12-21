import { Button } from '../../ui/button.tsx';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import ImageEditor from '../../image-editor.jsx';
import React, { useRef, useState } from 'react';
import { ArrowLeftIcon } from '../../icons/icons.tsx';
import { confirmExitFileEditor } from '../../confirmation-dialogs.jsx';

function FileEditorScreen({ file, onBackClick, onCancelClick, onApplyClick }) {
  const { t } = useTranslation('fileEditorScreen');
  const imageEditorRef = useRef(null);
  const [fileIsDirty, setFileIsDirty] = useState(false);

  const handleImageEditorCrop = ({ isCropped }) => {
    setFileIsDirty(isCropped);
  };

  const handleApplyChanges = async () => {
    const newFile = await imageEditorRef.current.getCroppedFile();
    onApplyClick(newFile);
  };

  const handleBackClick = () => {
    if (fileIsDirty) {
      confirmExitFileEditor(t, onBackClick);
    } else {
      onBackClick();
    }
  };

  return (
    <div className="u-resource-selector-screen">
      <h3 className="u-resource-selector-screen-headline">{t('headline')}</h3>
      <div className="u-resource-selector-screen-content">
        <div className="FileEditorScreen h-full overflow-hidden">
          <ImageEditor file={file} editorRef={imageEditorRef} onCrop={handleImageEditorCrop} />
        </div>
      </div>
      <div className="u-resource-selector-screen-footer">
        <Button variant="outline" onClick={handleBackClick}>
          <ArrowLeftIcon aria-label="arrow-left" />
          {t('common:back')}
        </Button>
        <div className="u-resource-selector-screen-footer-buttons">
          <Button variant="outline" onClick={onCancelClick}>
            {t('common:cancel')}
          </Button>
          <Button disabled={!fileIsDirty} onClick={handleApplyChanges}>
            {t('applyChanges')}
          </Button>
        </div>
      </div>
    </div>
  );
}

FileEditorScreen.propTypes = {
  file: PropTypes.object.isRequired,
  onApplyClick: PropTypes.func.isRequired,
  onBackClick: PropTypes.func.isRequired,
  onCancelClick: PropTypes.func.isRequired
};

export default FileEditorScreen;

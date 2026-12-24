import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import ImageEditor from '../../image-editor.tsx';
import React, { useRef, useState } from 'react';
import type { ImageEditorApi } from '../../image-editor.tsx';
import { IconArrowLeft } from '../../icons/icons.tsx';
import { confirmExitFileEditor } from '../../confirmation-dialogs.jsx';
import {
  resourceSelectorContentClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorHeadlineClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

type FileEditorScreenProps = {
  file: File;
  onBackClick: () => void;
  onCancelClick: () => void;
  onApplyClick: (newFile: File) => void;
};

function FileEditorScreen({ file, onBackClick, onCancelClick, onApplyClick }: FileEditorScreenProps) {
  const { t } = useTranslation('fileEditorScreen');
  const imageEditorRef = useRef<ImageEditorApi>(null);
  const [fileIsDirty, setFileIsDirty] = useState(false);

  const handleImageEditorCrop = ({ isCropped }: { isCropped: boolean }) => {
    setFileIsDirty(isCropped);
  };

  const handleApplyChanges = async () => {
    const newFile = await (imageEditorRef.current as ImageEditorApi).getCroppedFile();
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
    <div className={resourceSelectorScreenClassName}>
      <h3 className={resourceSelectorHeadlineClassName}>{t('headline')}</h3>
      <div className={resourceSelectorContentClassName}>
        <div className="h-full overflow-hidden">
          <ImageEditor file={file} editorRef={imageEditorRef} onCrop={handleImageEditorCrop} />
        </div>
      </div>
      <div className={resourceSelectorFooterClassName}>
        <Button variant="outline" onClick={handleBackClick}>
          <IconArrowLeft />
          {t('common:back')}
        </Button>
        <div className={resourceSelectorFooterButtonsClassName}>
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

export default FileEditorScreen;

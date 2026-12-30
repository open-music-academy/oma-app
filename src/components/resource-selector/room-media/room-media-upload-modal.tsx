import { Modal } from '../../modal.tsx';
import React, { useEffect, useState } from 'react';
import { useIsMounted } from '../../../ui/hooks.ts';
import FileEditorScreen from '../shared/file-editor-screen.tsx';
import RoomMediaUploadScreen, { type QueuedFile } from './room-media-upload-screen.tsx';
import { modalClassName } from '../../utility-classes.ts';

type RoomMediaUploadModalProps = {
  files: File[];
  isOpen: boolean;
  onOk: () => void;
  onCancel: () => void;
};

function RoomMediaUploadModal({ isOpen, files, onOk, onCancel }: RoomMediaUploadModalProps) {
  const isMounted = useIsMounted();
  const [uploadQueue, setUploadQueue] = useState<QueuedFile[]>([]);
  const [currentEditedFileIndex, setCurrentEditedFileIndex] = useState(-1);
  const [currentPreviewedFileIndex, setCurrentPreviewedFileIndex] = useState(0);

  useEffect(() => {
    setCurrentPreviewedFileIndex(0);
    setUploadQueue(files.map(file => ({ file, isPristine: true })));
  }, [files]);

  const handleEditFileClick = (fileIndex: number) => {
    setCurrentEditedFileIndex(fileIndex);
  };

  const handleEditBackClick = () => {
    setCurrentEditedFileIndex(-1);
  };

  const handleEditApplyClick = (newFile: File) => {
    setUploadQueue(queue =>
      queue.map((item, index) => (index !== currentEditedFileIndex ? item : { file: newFile, isPristine: false }))
    );
    setCurrentEditedFileIndex(-1);
  };

  const handleFileClick = (fileIndex: number) => {
    setCurrentPreviewedFileIndex(fileIndex);
  };

  return (
    !!isMounted.current && (
      <Modal
        width="80%"
        forceRender
        title={null}
        open={isOpen}
        footer={null}
        closable={false}
        className={modalClassName}
        maskClosable={false}
        onCancel={onCancel}
      >
        <div className="RoomMediaUploadModal relative h-[70vh]">
          {currentEditedFileIndex === -1 && (
            <RoomMediaUploadScreen
              canGoBack={false}
              uploadQueue={uploadQueue}
              canSelectFilesAfterUpload={false}
              previewedFileIndex={currentPreviewedFileIndex}
              onOkClick={onOk}
              onCancelClick={onCancel}
              onFileClick={handleFileClick}
              onEditFileClick={handleEditFileClick}
            />
          )}
          {currentEditedFileIndex !== -1 && (
            <FileEditorScreen
              file={uploadQueue[currentEditedFileIndex].file}
              onCancelClick={onCancel}
              onBackClick={handleEditBackClick}
              onApplyClick={handleEditApplyClick}
            />
          )}
        </div>
      </Modal>
    )
  );
}

export default RoomMediaUploadModal;

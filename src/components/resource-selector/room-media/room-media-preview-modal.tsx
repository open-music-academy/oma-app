import type { CommonMediaFile } from '../shared/types.ts';
import React from 'react';
import { Modal } from '../../modal.tsx';
import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useIsMounted } from '../../../ui/hooks.ts';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.tsx';
import { modalClassName } from '../../utility-classes.ts';

type RoomMediaPreviewModalProps = {
  file?: CommonMediaFile | null;
  isOpen?: boolean;
  onClose: () => void;
};

function RoomMediaPreviewModal({ isOpen = false, file = null, onClose }: RoomMediaPreviewModalProps) {
  const { t } = useTranslation();
  const isMounted = useIsMounted();

  return (
    !!isMounted.current && (
      <Modal
        forceRender
        open={isOpen}
        footer={null}
        closable={false}
        className={modalClassName}
        maskClosable={false}
        title={t('common:preview')}
        onCancel={onClose}
      >
        <div className="RoomMediaPreviewModal">
          <div className="p-5">
            {!!file && <ResourcePreviewWithMetadata urlOrFile={file.url} size={file.size} showName showUrl />}
          </div>
          <div className="mt-5 text-right">
            <Button onClick={onClose}>{t('common:ok')}</Button>
          </div>
        </div>
      </Modal>
    )
  );
}

export default RoomMediaPreviewModal;

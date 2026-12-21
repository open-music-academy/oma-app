import React from 'react';
import PropTypes from 'prop-types';
import { Modal } from '../../modal.tsx';
import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useIsMounted } from '../../../ui/hooks.js';
import { roomMediaItemShape } from '../../../ui/default-prop-types.js';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.jsx';
import { modalClassName } from '../../utility-classes.ts';

function RoomMediaPreviewModal({ isOpen = false, file = null, onClose }) {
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

RoomMediaPreviewModal.propTypes = {
  file: roomMediaItemShape,
  isOpen: PropTypes.bool,
  onClose: PropTypes.func.isRequired
};

export default RoomMediaPreviewModal;

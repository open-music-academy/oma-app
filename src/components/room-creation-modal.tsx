import { Modal } from './modal.tsx';
import routes from '../utils/routes.ts';
import Logger from '../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { submitForm } from './form.tsx';
import RoomMetadataForm, { type RoomMetadata, type RoomMetadataFormApi } from './room-metadata-form.tsx';
import { handleApiError } from '../ui/error-helper.ts';
import React, { useState, useRef, useEffect } from 'react';
import RoomApiClient from '../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

type RoomCreationModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

function RoomCreationModal({ isOpen, onClose }: RoomCreationModalProps) {
  const formRef = useRef<RoomMetadataFormApi>(null);
  const { t } = useTranslation('roomCreationModal');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [loading, setLoading] = useState(false);

  const defaultRoom = {
    name: t('newRoom'),
    slug: '',
    shortDescription: '',
    isCollaborative: false
  };

  useEffect(() => {
    if (isOpen && formRef.current) {
      formRef.current!.reset();
    }
  }, [isOpen]);

  const handleOk = () => {
    if (formRef.current) {
      submitForm(formRef.current);
    }
  };

  const handleFormSubmitted = async ({ name, slug, isCollaborative, shortDescription }: RoomMetadata) => {
    try {
      setLoading(true);
      const newRoom = await roomApiClient.addRoom({ name, slug, isCollaborative, shortDescription });
      setLoading(false);
      onClose();

      window.location.href = routes.getRoomUrl({ id: newRoom._id, slug: newRoom.slug });
    } catch (error) {
      handleApiError({ error, logger, t });
      setLoading(false);
    }
  };

  const handleCancel = () => onClose();

  return (
    <Modal
      title={t('newRoom')}
      className={modalClassName}
      onOk={handleOk}
      onCancel={handleCancel}
      maskClosable={false}
      open={isOpen}
      okButtonProps={{ loading }}
    >
      <div className={modalBodyClassName}>
        <RoomMetadataForm formRef={formRef} room={defaultRoom} onSubmit={handleFormSubmitted} />
      </div>
    </Modal>
  );
}

export default RoomCreationModal;

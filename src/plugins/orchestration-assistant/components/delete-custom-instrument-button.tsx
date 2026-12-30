import React, { useState } from 'react';
import { Modal } from '../../../components/modal.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import type { Instrument } from '../orchestration-assistant-types.ts';

type DeleteCustomInstrumentButtonProps = {
  instrument: Instrument | undefined;
  onDelete: (instrument: Instrument) => void;
};

function DeleteCustomInstrumentButton({ instrument, onDelete }: DeleteCustomInstrumentButtonProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const [open, setOpen] = useState(false);
  const showModal = () => {
    setOpen(true);
  };
  const hideModal = () => {
    setOpen(false);
  };
  const handleOnOkClick = () => {
    if (instrument) {
      onDelete(instrument);
    }
    hideModal();
  };

  if (!instrument) {
    return null;
  }
  return (
    <div className="ml-auto">
      <Button variant="destructive-solid" onClick={showModal}>
        {t('deleteCustom')}
      </Button>
      <Modal
        title={t('deleteCustomTitle')}
        open={open}
        onOk={handleOnOkClick}
        onCancel={hideModal}
        footer={[
          <Button variant="outline" key="back" onClick={hideModal}>
            {t('deleteCustomNo')}
          </Button>,
          <Button key="delete" variant="destructive-solid" onClick={handleOnOkClick}>
            {t('deleteCustom')}
          </Button>
        ]}
      >
        <p>{t('deleteCustomText')}</p>
      </Modal>
    </div>
  );
}

export default DeleteCustomInstrumentButton;

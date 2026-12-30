import React from 'react';
import { IconLoader2 } from '../../../components/icons/icons.tsx';
import { Modal } from '../../../components/modal.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import ModalSectionsContainer from './modal-sections-container.tsx';
import type { Instrument } from '../orchestration-assistant-types.ts';

type SelectDialogProps = {
  open: boolean;
  loading: boolean;
  onOk: () => void;
  onCancel: () => void;
  // The ids of the selected instruments
  modalSelections: string[];
  onSelectionsChange: (instrumentIds: string[]) => void;
  instrumentsSelection: Instrument[];
  customInstrumentsCache: Instrument[];
};

function SelectDialog({
  open,
  loading,
  onOk,
  onCancel,
  modalSelections,
  onSelectionsChange,
  instrumentsSelection,
  customInstrumentsCache
}: SelectDialogProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const defaultFooter = [
    <Button variant="outline" key="back" onClick={onCancel}>
      {t('dialogReturn')}
    </Button>,
    <Button key="submit" onClick={onOk} disabled={loading}>
      {loading ? <IconLoader2 spin /> : null}
      {t('dialogSubmit')}
    </Button>
  ];

  return (
    <Modal
      open={open}
      title={t('instrumentSelection')}
      onOk={onOk}
      onCancel={onCancel}
      footer={defaultFooter}
      width="90%"
      style={{ maxWidth: '800px' }}
    >
      <ModalSectionsContainer
        modalSelections={modalSelections}
        onSelectionsChange={onSelectionsChange}
        instrumentsSelection={instrumentsSelection}
        customInstrumentsCache={customInstrumentsCache}
      />
    </Modal>
  );
}

export default SelectDialog;

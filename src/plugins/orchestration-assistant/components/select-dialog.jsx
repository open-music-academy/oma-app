import React from 'react';
import { IconLoader2 } from '../../../components/icons/icons.tsx';
import PropTypes from 'prop-types';
import { Modal } from '../../../components/modal.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import ModalSectionsContainer from './modal-sections-container.jsx';

const DEFAULT_SELECT_DIALOG_MODAL_SELECTIONS = [];
const DEFAULT_SELECT_DIALOG_INSTRUMENTS_SELECTION = [];
const DEFAULT_SELECT_DIALOG_CUSTOM_INSTRUMENTS_CACHE = [];

function SelectDialog({
  open = false,
  loading = false,
  onOk = null,
  onCancel = null,
  modalSelections = DEFAULT_SELECT_DIALOG_MODAL_SELECTIONS,
  onSelectionsChange = null,
  instrumentsSelection = DEFAULT_SELECT_DIALOG_INSTRUMENTS_SELECTION,
  customInstrumentsCache = DEFAULT_SELECT_DIALOG_CUSTOM_INSTRUMENTS_CACHE
}) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const defaultFooter = [
    <Button variant="outline" key="back" onClick={onCancel}>
      {t('dialogReturn')}
    </Button>,
    <Button key="submit" onClick={onOk} disabled={loading}>
      {loading ? <IconLoader2 spin aria-label="loading" /> : null}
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
      type="primary"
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

SelectDialog.propTypes = {
  open: PropTypes.bool,
  loading: PropTypes.bool,
  onOk: PropTypes.func,
  onCancel: PropTypes.func,
  modalSelections: PropTypes.array,
  onSelectionsChange: PropTypes.func,
  instrumentsSelection: PropTypes.array,
  customInstrumentsCache: PropTypes.array
};

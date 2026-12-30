import React from 'react';
import { Modal } from '../modal.tsx';
import PropTypes from 'prop-types';
import ResourceSelector from './resource-selector.jsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import { noop } from '../../utils/noop.ts';
import { modalClassName } from '../utility-classes.ts';

const DEFAULT_RESOURCE_SELECTOR_DIALOG_ALLOWED_SOURCE_TYPES = Object.values(SOURCE_TYPE);

/** @param {{ isOpen?: boolean, url?: string, onSelect?: (url: string) => void, onClose?: () => void }} props */
function ResourceSelectorDialog({
  allowedSourceTypes = DEFAULT_RESOURCE_SELECTOR_DIALOG_ALLOWED_SOURCE_TYPES,
  isOpen,
  url = '',
  onSelect = noop,
  onClose = noop
}) {
  const handleCancel = event => {
    if (!event.key) {
      onClose();
    }
  };

  const modalRender = modal => <div onClick={event => event.stopPropagation()}>{modal}</div>;

  return (
    <Modal
      centered
      width="80%"
      className={modalClassName}
      open={isOpen}
      footer={null}
      destroyOnClose
      closable={false}
      onCancel={handleCancel}
      modalRender={modalRender}
    >
      <ResourceSelector
        initialUrl={url}
        onSelect={onSelect}
        onCancel={handleCancel}
        allowedSourceTypes={allowedSourceTypes}
      />
    </Modal>
  );
}

ResourceSelectorDialog.propTypes = {
  allowedSourceTypes: PropTypes.arrayOf(PropTypes.oneOf(Object.values(SOURCE_TYPE))),
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func,
  onSelect: PropTypes.func,
  url: PropTypes.string
};

export default ResourceSelectorDialog;

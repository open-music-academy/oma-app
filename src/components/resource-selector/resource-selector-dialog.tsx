import type { ReactNode, SyntheticEvent } from 'react';
import type { SourceType } from '../../utils/source-utils.ts';
import React from 'react';
import { Modal } from '../modal.tsx';
import ResourceSelector from './resource-selector.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { noop } from '../../utils/noop.ts';
import { modalClassName } from '../utility-classes.ts';

const DEFAULT_RESOURCE_SELECTOR_DIALOG_ALLOWED_SOURCE_TYPES = Object.values(SOURCE_TYPE);

export type ResourceSelectorDialogProps = {
  allowedSourceTypes?: SourceType[];
  isOpen: boolean;
  onClose?: () => void;
  onSelect?: (url: string) => void;
  url?: string;
};

function ResourceSelectorDialog({
  allowedSourceTypes = DEFAULT_RESOURCE_SELECTOR_DIALOG_ALLOWED_SOURCE_TYPES,
  isOpen,
  url = '',
  onSelect = noop,
  onClose = noop
}: ResourceSelectorDialogProps) {
  const handleCancel = (event?: { key?: string } | SyntheticEvent) => {
    if (!(event as { key?: string }).key) {
      onClose();
    }
  };

  const modalRender = (modal: ReactNode) => <div onClick={event => event.stopPropagation()}>{modal}</div>;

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

export default ResourceSelectorDialog;

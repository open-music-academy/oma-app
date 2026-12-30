import { Modal } from '../modal.tsx';
import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import React, { useEffect, useState } from 'react';
import MoveUpIcon from '../icons/general/move-up-icon.jsx';
import MoveDownIcon from '../icons/general/move-down-icon.jsx';
import { removeItemAt, swapItemsAt } from '../../utils/array-utils.ts';
import { modalClassName, modalBodyClassName } from '../utility-classes.ts';
import type { ChangeEvent } from 'react';
import type { VolumePreset } from './media-player-types.ts';

// The dialog that renames, sorts, adds and deletes the volume presets of a multitrack player

type VolumePresetsModalProps = {
  volumePresets: VolumePreset[];
  isOpen: boolean;
  // Gets no presets if nothing was changed
  onOk: (hasMadeChanges: boolean, volumePresets: VolumePreset[] | null) => void;
  onClose: () => void;
};

function VolumePresetsModal({ volumePresets, isOpen, onOk, onClose }: VolumePresetsModalProps) {
  const { t } = useTranslation('volumePresetsModal');

  const [isDirty, setIsDirty] = useState(false);
  const [managedVolumePresets, setManagedVolumePresets] = useState(volumePresets);

  useEffect(() => {
    setManagedVolumePresets(volumePresets);
  }, [isOpen, volumePresets]);

  const handleOk = () => {
    onOk(isDirty, isDirty ? managedVolumePresets : null);
  };

  const handleCancel = () => {
    onClose();
  };

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = event.target;
    setManagedVolumePresets(oldPresets => {
      const newPresets = cloneDeep(oldPresets);
      newPresets[index].name = value.trim();
      return newPresets;
    });
    setIsDirty(true);
  };

  const handleMoveUpClick = (index: number) => {
    setManagedVolumePresets(oldPresets => swapItemsAt(oldPresets, index, index - 1));
    setIsDirty(true);
  };

  const handleMoveDownClick = (index: number) => {
    setManagedVolumePresets(oldPresets => swapItemsAt(oldPresets, index, index + 1));
    setIsDirty(true);
  };

  const handleAddClick = () => {
    setManagedVolumePresets(oldPresets => [
      ...oldPresets,
      {
        name: '',
        tracks: Array.from({ length: volumePresets[0].tracks.length }, () => 1)
      }
    ]);
    setIsDirty(true);
  };

  const handleDeleteClick = (index: number) => {
    setManagedVolumePresets(oldPresets => removeItemAt(oldPresets, index));
    setIsDirty(true);
  };

  const renderVolumePreset = (preset: VolumePreset, index: number) => {
    return (
      <div key={index} className="mx-0 my-[15px] grid grid-cols-[auto_auto_1fr_auto] items-center gap-[5px]">
        <Button
          variant="outline"
          aria-label="Move up"
          disabled={index === 0}
          onClick={() => handleMoveUpClick(index)}
          size="icon"
        >
          <MoveUpIcon />
        </Button>
        <Button
          variant="outline"
          aria-label="Move down"
          onClick={() => handleMoveDownClick(index)}
          disabled={index === managedVolumePresets.length - 1}
          size="icon"
        >
          <MoveDownIcon />
        </Button>
        <Input
          value={preset.name}
          status={preset.name ? undefined : 'error'}
          onChange={event => handleNameChange(event, index)}
        />
        <DeleteButton onClick={() => handleDeleteClick(index)} disabled={managedVolumePresets.length === 1} />
      </div>
    );
  };

  const isModalOkButtonDisable = managedVolumePresets.some(preset => !preset.name.trim());

  return (
    <Modal
      title={t('modalTitle')}
      open={isOpen}
      className={modalClassName}
      onCancel={handleCancel}
      footer={[
        <Button variant="outline" key="cancel" onClick={handleCancel}>
          {t('common:cancel')}
        </Button>,
        <Button key="ok" disabled={isModalOkButtonDisable} onClick={handleOk}>
          {t('common:ok')}
        </Button>
      ]}
    >
      <div className={modalBodyClassName}>
        {managedVolumePresets.map(renderVolumePreset)}
        <Button aria-label="Add" onClick={handleAddClick} size="icon" className="rounded-full">
          <IconPlus />
        </Button>
      </div>
    </Modal>
  );
}

export default VolumePresetsModal;

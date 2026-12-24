import { cn } from 'cn';
import React, { Fragment, useState } from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from './tooltip.tsx';
import { IconLink } from './icons/icons.tsx';
import JsResourceSelectorDialog from './resource-selector/resource-selector-dialog.jsx';
import { noop } from '../utils/noop.ts';

// The button of a Markdown text area that opens the resource selector and inserts the chosen resource's URL.

// The dialog is JavaScript (batch 3): its inferred props take `noop`'s type for the callbacks
const ResourceSelectorDialog = JsResourceSelectorDialog as ComponentType<{
  isOpen: boolean;
  onSelect: (url: string) => void;
  onClose: () => void;
}>;

type MarkdownResourceSelectorProps = {
  small?: boolean;
  disabled?: boolean;
  onUrlSelect?: (url: string) => void;
};

function MarkdownResourceSelector({
  small = false,
  disabled = false,
  onUrlSelect = noop
}: MarkdownResourceSelectorProps) {
  const { t } = useTranslation('markdownResourceSelector');
  const [isResourceSelectorDialogOpen, setIsResourceSelectorDialogOpen] = useState(false);

  const handleOpenResourceSelectorClick = () => {
    if (!disabled) {
      setIsResourceSelectorDialogOpen(true);
    }
  };

  const handleResourceSelectorDialogSelect = (url: string) => {
    setIsResourceSelectorDialogOpen(false);
    onUrlSelect(url);
  };

  const handleResourceSelectorDialogClose = () => {
    setIsResourceSelectorDialogOpen(false);
  };

  const resourceSelector = (
    <div
      onClick={handleOpenResourceSelectorClick}
      className={cn(
        'MarkdownResourceSelector flex cursor-pointer items-center justify-center bg-[#E8E8E8] text-foreground opacity-45 [transition:all_300ms_ease]',
        small ? 'rounded-[2px] px-1 py-px text-(length:--oma-font-size-sm)' : 'rounded-[5px] px-[9px] py-[3px]',
        disabled
          ? 'hovered:cursor-not-allowed active:cursor-not-allowed focus:cursor-not-allowed'
          : 'hovered:opacity-100 active:opacity-100 focus:opacity-100'
      )}
    >
      <IconLink aria-label="Insert resource link" />
    </div>
  );

  if (disabled) {
    return resourceSelector;
  }

  return (
    <Fragment>
      <Tooltip title={t('tooltip')}>{resourceSelector}</Tooltip>
      <ResourceSelectorDialog
        isOpen={isResourceSelectorDialogOpen}
        onSelect={handleResourceSelectorDialogSelect}
        onClose={handleResourceSelectorDialogClose}
      />
    </Fragment>
  );
}

export default MarkdownResourceSelector;

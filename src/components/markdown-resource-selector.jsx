import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { IconLink } from './icons/icons.tsx';
import React, { Fragment, useState } from 'react';
import ResourceSelectorDialog from './resource-selector/resource-selector-dialog.jsx';
import { noop } from '../utils/noop.ts';

function MarkdownResourceSelector({ small = false, disabled = false, onUrlSelect = noop }) {
  const { t } = useTranslation('markdownResourceSelector');
  const [isResourceSelectorDialogOpen, setIsResourceSelectorDialogOpen] = useState(false);

  const handleOpenResourceSelectorClick = () => {
    if (!disabled) {
      setIsResourceSelectorDialogOpen(true);
    }
  };

  const handleResourceSelectorDialogSelect = url => {
    setIsResourceSelectorDialogOpen(false);
    onUrlSelect(url);
  };

  const handleResourceSelectorDialogClose = () => {
    setIsResourceSelectorDialogOpen(false);
  };

  const resourceSelector = (
    <div
      onClick={handleOpenResourceSelectorClick}
      className={classNames(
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

MarkdownResourceSelector.propTypes = {
  small: PropTypes.bool,
  disabled: PropTypes.bool,
  onUrlSelect: PropTypes.func
};

export default MarkdownResourceSelector;

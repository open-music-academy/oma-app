import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { LinkIcon } from './icons/icons.tsx';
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
      className={classNames({
        'MarkdownResourceSelector': true,
        'MarkdownResourceSelector--small': small,
        'is-disabled': disabled
      })}
    >
      <LinkIcon aria-label="link" />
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

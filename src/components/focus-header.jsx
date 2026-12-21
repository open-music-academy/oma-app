import React from 'react';
import { Button } from './ui/button.tsx';
import PropTypes from 'prop-types';
import { XIcon } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

function FocusHeader({ title, children = null, onClose = noop }) {
  return (
    <div className="FocusHeader grid grid-flow-col grid-cols-[auto_1fr_auto] items-center gap-control-wide">
      <div className="truncate font-medium text-(length:--oma-font-size-xl)">{title}</div>
      <div className="grid min-h-[50px] grid-flow-col items-center [justify-content:end] gap-control-wide">
        {children}
      </div>
      <div>
        <Button variant="link" onClick={onClose} size="icon">
          <XIcon aria-label="close" />
        </Button>
      </div>
    </div>
  );
}

FocusHeader.propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node,
  onClose: PropTypes.func
};

export default FocusHeader;

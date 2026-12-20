import React from 'react';
import { Button } from './ui/button.tsx';
import PropTypes from 'prop-types';
import { XIcon } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

function FocusHeader({ title, children = null, onClose = noop }) {
  return (
    <div className="FocusHeader">
      <div className="FocusHeader-title">{title}</div>
      <div className="FocusHeader-content">{children}</div>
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

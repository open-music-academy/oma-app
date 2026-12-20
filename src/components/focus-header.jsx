import React from 'react';
import { Button } from 'antd';
import PropTypes from 'prop-types';
import { XIcon } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

function FocusHeader({ title, children = null, onClose = noop }) {
  return (
    <div className="FocusHeader">
      <div className="FocusHeader-title">{title}</div>
      <div className="FocusHeader-content">{children}</div>
      <div>
        <Button type="link" icon={<XIcon aria-label="close" />} onClick={onClose} />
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

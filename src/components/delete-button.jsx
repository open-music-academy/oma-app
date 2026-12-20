import React from 'react';
import { Button } from './ui/button.tsx';
import PropTypes from 'prop-types';
import DeleteIcon from './icons/general/delete-icon.jsx';

function DeleteButton({ className = '', ...props }) {
  return (
    <Button className={`DeleteButton ${className}`} size="icon-sm" variant="link" {...props}>
      <DeleteIcon />
    </Button>
  );
}

DeleteButton.propTypes = {
  className: PropTypes.string
};

export default DeleteButton;

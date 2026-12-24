import React from 'react';
import type { ComponentProps } from 'react';
import { Button } from './ui/button.tsx';
import DeleteIcon from './icons/general/delete-icon.jsx';

// A small button with the delete icon in the error color.

function DeleteButton(props: Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children'>) {
  return (
    <Button size="icon-sm" variant="link-destructive" {...props}>
      <DeleteIcon />
    </Button>
  );
}

export default DeleteButton;

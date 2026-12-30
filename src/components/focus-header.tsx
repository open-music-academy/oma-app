import type { ReactNode } from 'react';
import React from 'react';
import { Button } from './ui/button.tsx';
import { IconX } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

type FocusHeaderProps = {
  title: string;
  children?: ReactNode | null;
  onClose?: () => void;
};

function FocusHeader({ title, children = null, onClose = noop }: FocusHeaderProps) {
  return (
    <div className="FocusHeader grid grid-flow-col grid-cols-[auto_1fr_auto] items-center gap-control-wide">
      <div className="truncate font-medium text-(length:--oma-font-size-xl)">{title}</div>
      <div className="grid min-h-[50px] grid-flow-col items-center [justify-content:end] gap-control-wide">
        {children}
      </div>
      <div>
        <Button aria-label="Close" variant="link" onClick={onClose} size="icon">
          <IconX />
        </Button>
      </div>
    </div>
  );
}

export default FocusHeader;

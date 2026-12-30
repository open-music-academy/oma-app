import React from 'react';
import type { DragAndDropItemState } from '../../../components/drag-and-drop-container.tsx';

type ArrowPanelProps = {
  label: string;
  dragHandleProps: DragAndDropItemState['dragHandleProps'];
};

function ArrowPanel({ label, dragHandleProps }: ArrowPanelProps) {
  return (
    <div className="pt-2" {...dragHandleProps}>
      {label}
    </div>
  );
}

export default ArrowPanel;

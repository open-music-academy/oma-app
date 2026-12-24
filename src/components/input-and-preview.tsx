import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

// An input and the preview of its value side by side (one above the other on phones).

type InputAndPreviewProps = {
  input?: ReactNode;
  preview?: ReactNode;
  inline?: boolean;
};

function InputAndPreview({ input = null, preview = null, inline = false }: InputAndPreviewProps) {
  const previewClasses = cn(
    'InputAndPreview-preview grid min-h-[calc(2*var(--oma-control-height))] rounded-md border border-border-light bg-background-light px-[11px] py-1 [outline:0] [transition:border-color_0.3s,box-shadow_0.3s] [&_.InputAndPreview-preview--inline]:min-h-(--oma-control-height)',
    inline && 'InputAndPreview-preview--inline'
  );
  return (
    <div className="InputAndPreview grid grid-cols-[50%_50%] gap-control phone:grid-cols-[1fr] phone:gap-content">
      <div className="grid">{input}</div>
      <div className={previewClasses}>{preview}</div>
    </div>
  );
}

export default InputAndPreview;

import { createLazyDialog } from '../lazy-dialog.tsx';
import type { ComponentType } from 'react';
import type { SourceType } from '../../utils/source-utils.ts';

type ResourceSelectorDialogProps = {
  isOpen: boolean;
  url?: string;
  allowedSourceTypes?: SourceType[];
  onSelect: (url: string) => void;
  onClose: () => void;
};

// The resource selector with its libraries (file tables, dropzone, image editor), loaded when it is opened. The dialog
// is JavaScript: its inferred props take `noop`'s type for the callbacks.
export default createLazyDialog<ResourceSelectorDialogProps>(
  async () =>
    (await import('./resource-selector-dialog.jsx')).default as unknown as ComponentType<ResourceSelectorDialogProps>
);

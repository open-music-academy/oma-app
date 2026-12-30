import { createLazyDialog } from '../lazy-dialog.tsx';
import type { ResourceSelectorDialogProps } from './resource-selector-dialog.tsx';

// The resource selector with its libraries (file tables, dropzone, image editor), loaded when it is opened
export default createLazyDialog<ResourceSelectorDialogProps>(
  async () => (await import('./resource-selector-dialog.tsx')).default
);

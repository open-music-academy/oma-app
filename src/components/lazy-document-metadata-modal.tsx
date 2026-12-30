import { createLazyDialog } from './lazy-dialog.tsx';
import type { DocumentMetadataModalProps } from './document-metadata-modal.tsx';

// The dialog for a document's title, categories and other metadata, loaded when it is opened
export default createLazyDialog<DocumentMetadataModalProps>(
  async () => (await import('./document-metadata-modal.tsx')).default
);

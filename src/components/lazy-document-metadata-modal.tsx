import { createLazyDialog } from './lazy-dialog.tsx';
import type { ComponentType } from 'react';

type DocumentMetadataModalProps = {
  isOpen: boolean;
  mode: string;
  allowDraftInRoomContext?: boolean;
  allowMultipleInCreateMode?: boolean;
  documentToClone?: object | null;
  initialDocumentMetadata: Record<string, unknown>;
  // biome-ignore lint/suspicious/noExplicitAny: the saved documents, in the type that each caller uses
  onSave: (savedDocuments: any[], templateDocumentId: string | null) => void;
  onClose: () => void;
};

// The dialog for a document's title, categories and other metadata, loaded when it is opened
export default createLazyDialog<DocumentMetadataModalProps>(
  async () =>
    (await import('./document-metadata-modal.tsx')).default as unknown as ComponentType<DocumentMetadataModalProps>
);

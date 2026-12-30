import type { PublicDocumentDefinition, SeedContext } from './types.ts';
import type { PublicContext } from '../../src/domain/schemas/document-schemas.ts';
import { image, markdown } from './sections.ts';

export const DEFAULT_PUBLIC_CONTEXT: PublicContext = {
  allowedEditors: [],
  protected: false,
  archived: false,
  archiveRedirectionDocumentId: null,
  verified: false,
  review: ''
};

// Public documents with different metadata. They are created in this order, so a document can
// refer to an earlier one (ctx.documents.<key>). `createdBy` is a user key from users.ts.
export function getPublicDocuments(ctx: SeedContext): PublicDocumentDefinition[] {
  return [
    {
      key: 'harmony',
      createdBy: 'editor',
      data: {
        title: 'E2E Basics of Harmony',
        shortDescription: 'An introduction to triads and cadences for the end-to-end tests.',
        slug: 'e2e-basics-of-harmony',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'harmony', 'cadence'],
        sections: [
          markdown(
            'harmony-intro',
            '# Triads\n\nA triad consists of a root, a third and a fifth. This text is part of the E2E fixture.'
          ),
          image('harmony-image', ctx.media.image.portableUrl),
          markdown('harmony-cadence', '## Cadences\n\nThe authentic cadence leads from the dominant to the tonic.')
        ]
      }
    },
    {
      key: 'rhythm',
      createdBy: 'user',
      data: {
        title: 'E2E Rhythmusübungen',
        shortDescription: 'Deutschsprachiges Dokument für die End-to-End-Tests.',
        slug: 'e2e-rhythmusuebungen',
        language: 'de',
        tags: ['e2e', 'e2e-fixture', 'rhythmus', 'metrum'],
        sections: [
          markdown('rhythm-intro', '# Rhythmus\n\nViertel, Achtel und Sechzehntel. Dieser Text gehört zur E2E-Fixture.')
        ]
      }
    },
    {
      key: 'protected',
      createdBy: 'maintainer',
      publicContext: { protected: true },
      data: {
        title: 'E2E Protected Document',
        shortDescription: 'Only privileged users and allowed editors may edit this document.',
        slug: 'e2e-protected-document',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'protected'],
        sections: [markdown('protected-intro', 'This document is **protected**.')]
      }
    },
    {
      key: 'allowedEditors',
      createdBy: 'maintainer',
      publicContext: { protected: true, allowedEditors: [ctx.users.user._id] },
      data: {
        title: 'E2E Document With Allowed Editor',
        shortDescription: 'Protected, but E2E User is an allowed editor.',
        slug: 'e2e-document-with-allowed-editor',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'protected', 'allowed-editors'],
        sections: [markdown('allowed-intro', 'E2E User may edit this protected document.')]
      }
    },
    {
      key: 'verified',
      createdBy: 'maintainer',
      publicContext: { verified: true },
      data: {
        title: 'E2E Verified Document',
        shortDescription: 'A document marked as verified.',
        slug: 'e2e-verified-document',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'verified'],
        sections: [markdown('verified-intro', 'This document is **verified**.')]
      }
    },
    {
      key: 'review',
      createdBy: 'maintainer',
      publicContext: { review: 'E2E: please check the terminology.' },
      data: {
        title: 'E2E Document Under Review',
        shortDescription: 'A document with an open review note.',
        slug: 'e2e-document-under-review',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'review'],
        sections: [markdown('review-intro', 'This document has a review note.')]
      }
    },
    {
      key: 'archived',
      createdBy: 'maintainer',
      publicContext: { archived: true, archiveRedirectionDocumentId: ctx.documents.harmony?._id || null },
      data: {
        title: 'E2E Archived Document',
        shortDescription: 'Archived; redirects to the basics of harmony.',
        slug: 'e2e-archived-document',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'archived'],
        sections: [markdown('archived-intro', 'This document is archived.')]
      }
    }
  ];
}

import type { SeedContext } from './types.ts';

// Admin settings that the production homepage uses. Without them the homepage template hides the
// document cards and the trust footer, so neither would be tested or in the gallery.
export const HOMEPAGE_DOCUMENT_KEYS = ['harmony', 'rhythm', 'verified'];

export function getHomepageSettings(ctx: Pick<SeedContext, 'documents' | 'media'>) {
  return {
    homepageDocuments: HOMEPAGE_DOCUMENT_KEYS.map(key => ctx.documents[key]._id),
    homepageTrustLogos: [
      {
        key: 'e2eTrustLogo1',
        logoUrl: ctx.media.svg.portableUrl,
        institutionUrl: 'https://example.org/e2e-institution-1'
      },
      {
        key: 'e2eTrustLogo2',
        logoUrl: ctx.media.image2.portableUrl,
        institutionUrl: 'https://example.org/e2e-institution-2'
      }
    ]
  };
}

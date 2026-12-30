// The fixed configuration of the application. The values that differ between environments come from the
// OMA_* environment variables (environment-config.js); ServerConfig combines both and validates the result.

const samlIdentityProviders = {
  hfmutm: {
    key: 'hfmutm',
    displayName: 'Hochschule für Musik und Theater München',
    logoUrl: 'https://hmtm.de/wp-content/uploads/logos/hmtm_logo.svg',
    expiryTimeoutInDays: 6 * 30,
    metadata: {
      url: 'https://www.aai.dfn.de/metadata/dfn-aai-idp-metadata.xml',
      entityId: 'https://sso.hmtm.de/idp/shibboleth'
    }
  },
  hfmn: {
    key: 'hfmn',
    displayName: 'Hochschule für Musik Nürnberg',
    logoUrl: 'https://cdn.openmusic.academy/media-library/hf-m-nuernberg-logo-023-web-klein-GDyJ8hWx2J3wMzCWDLon1g.jpg',
    expiryTimeoutInDays: 6 * 30,
    metadata: {
      url: 'https://www.aai.dfn.de/metadata/dfn-aai-idp-metadata.xml',
      entityId: 'https://sso.hfm-nuernberg.de/idp/shibboleth'
    }
  },
  hfmdd: {
    key: 'hfmdd',
    displayName: 'Hochschule für Musik Dresden',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/76/Musik_HS_Dresden.svg',
    expiryTimeoutInDays: 6 * 30,
    metadata: {
      url: 'https://www.aai.dfn.de/metadata/dfn-aai-idp-metadata.xml',
      entityId: 'https://idp-vw.hfmdd.de/idp/shibboleth'
    }
  },
  samltest: {
    key: 'samltest',
    displayName: 'SAMLTEST.ID',
    logoUrl: 'https://samltest.id/wp-content/uploads/2018/08/Logo-2-73x73.png',
    expiryTimeoutInDays: 6 * 30,
    metadata: {
      url: 'https://samltest.id/saml/idp',
      entityId: 'https://samltest.id/saml/idp'
    }
  },
  // The identity provider of the e2e tests (e2e/harness/saml-idp.js); it only exists while they run
  localtest: {
    key: 'localtest',
    displayName: 'Local test identity provider',
    expiryTimeoutInDays: 6 * 30,
    metadata: {
      url: 'http://127.0.0.1:8100/simplesaml/module.php/saml/idp/metadata',
      entityId: 'http://127.0.0.1:8100/idp'
    }
  }
};

// The plugins in the order in which they are offered; OMA_DISABLED_PLUGINS disables some of them
const plugins = [
  'markdown',
  'markdown-with-image',
  'image',
  'catalog',
  'separator',
  'music-accentuation',
  'audio',
  'video',
  'table',
  'pdf-viewer',
  'table-of-contents',
  'matching-cards',
  'diagram-net',
  'iframe',
  'abc-notation',
  'music-xml-viewer',
  'quick-tester',
  'ear-training',
  'audio-waveform',
  'media-slideshow',
  'interactive-media',
  'multitrack-media',
  'combined-multitrack-media',
  'media-analysis',
  'benewagner/educandu-plugin-piano',
  'benewagner/educandu-plugin-music-mapping',
  'text-field',
  'select-field',
  'file-upload-field',
  'whiteboard',
  'benewagner/educandu-plugin-list',
  'musikisum/educandu-plugin-progression-models',
  'musikisum/educandu-plugin-gap-genius',
  'musikisum/educandu-plugin-orchestration-assistant',
  'musikisum/educandu-plugin-pitch-analyzer',
  'musikisum/educandu-plugin-embedded-html',
  'musikisum/educandu-plugin-flipbook',
  'musikisum/educandu-plugin-charts',
  'musikisum/educandu-plugin-mei-studio'
];

export const APP_CONFIG = {
  appName: 'Open Music Academy',
  plugins,
  // Mails to these addresses are not sent (test accounts)
  emailAddressIgnorePattern: '^.+@test\\.com$',
  // The metadata of the AMB endpoint (/api/v1/amb/metadata), next to the API key from OMA_AMB_API_KEY
  ambMetadata: {
    publisher: [
      {
        type: 'Organization',
        name: 'Open Music Academy'
      }
    ],
    about: [
      {
        id: 'https://w3id.org/kim/hochschulfaechersystematik/n78'
      }
    ],
    image: './images/oma-amb-hero-logo.png'
  },
  // The SAML identity providers that OMA_SAML_IDENTITY_PROVIDER_KEYS can enable
  samlIdentityProviders
};

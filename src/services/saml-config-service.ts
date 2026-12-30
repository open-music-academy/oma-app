import sax, { type QualifiedTag } from 'sax';
import memoizee from 'memoizee';
import HttpClient from '../api-clients/http-client.ts';
import ServerConfig, { type IdentityProvider } from '../bootstrap/server-config.ts';
import { ensureIsUnique } from '../utils/array-utils.ts';

const REQUEST_TIMEOUT_IN_MS = 30 * 1000;
const XMLSN_URI_DS = 'http://www.w3.org/2000/09/xmldsig#';
const XMLNS_URI_SM = 'urn:oasis:names:tc:SAML:2.0:metadata';
const REDIRECT_BINDING = 'urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect';

type SamlMetadata = {
  entryPoint: string;
  certificates: string[];
};

export type ResolvedIdentityProvider = IdentityProvider & {
  resolvedMetadata: SamlMetadata;
  lastUpdatedOn: Date;
};

export default class SamlConfigService {
  static dependencies = [ServerConfig, HttpClient];

  httpClient: HttpClient;
  _identityProviderMap: Map<string, ResolvedIdentityProvider>;
  serverConfig: ServerConfig;

  constructor(serverConfig: ServerConfig, httpClient: HttpClient) {
    this.httpClient = httpClient;
    this.serverConfig = serverConfig;
    this._identityProviderMap = new Map();
  }

  getIdentityProviders() {
    return [...this._identityProviderMap.values()];
  }

  getIdentityProviderByKey(providerKey: string) {
    return this._identityProviderMap.get(providerKey) || null;
  }

  async loadXml(url: string) {
    try {
      const response = await this.httpClient.get(url, {
        responseType: 'text',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_IN_MS)
      });
      return response.data;
    } catch (error) {
      if ((error as Error).name === 'TimeoutError') {
        throw new Error(`Timeout trying to fetch "${url}"`);
      } else {
        throw error;
      }
    }
  }

  resolveMetadata(xml: string, entityId: string): Promise<SamlMetadata | null> {
    return new Promise((resolve, reject) => {
      let entryPoint: string | null = null;
      let certificates: string[] = [];
      let currentEntityIdValue: string | null = null;
      let readNextTextAsCertificate = false;

      const parser = sax.parser(true, { xmlns: true });

      parser.onopentag = tag => {
        // With the option `xmlns` the tags are qualified
        const node = tag as QualifiedTag;
        if (node.local === 'EntityDescriptor' && node.uri === XMLNS_URI_SM) {
          currentEntityIdValue = node.attributes.entityID?.value || null;
        }

        if (currentEntityIdValue !== entityId) {
          return;
        }

        // From here on we can be sure that we are inside the `EntityDescriptor`
        // parent element belonging to the `entityId` we are interested in.

        if (node.local === 'X509Certificate' && node.uri === XMLSN_URI_DS) {
          readNextTextAsCertificate = true;
          return;
        }

        if (node.local === 'SingleSignOnService' && node.uri === XMLNS_URI_SM) {
          let isRedirectBinding = false;
          let foundEntryPoint: string | null = null;
          for (const attr of Object.values(node.attributes)) {
            if (attr.local === 'Binding' && attr.uri === '' && attr.value === REDIRECT_BINDING) {
              isRedirectBinding = true;
            }
            if (attr.local === 'Location' && attr.uri === '' && !!attr.value) {
              foundEntryPoint = attr.value;
            }
          }

          if (isRedirectBinding && !!foundEntryPoint) {
            entryPoint = foundEntryPoint;
          }
        }
      };

      parser.onclosetag = () => {
        readNextTextAsCertificate = false;
      };

      parser.ontext = text => {
        if (readNextTextAsCertificate) {
          const trimmedCert = text.trim();
          if (trimmedCert) {
            certificates = ensureIsUnique([...certificates, trimmedCert]);
          }
        }
      };

      parser.onerror = error => {
        reject(error);
      };

      parser.onend = () => {
        const result = !!entryPoint && !!certificates.length ? { entryPoint, certificates } : null;

        resolve(result);
      };

      parser.write(xml).close();
    });
  }

  async resolveIdentityProviderMetadata() {
    const loadXmlMemoized = memoizee((url: string) => this.loadXml(url), { promise: true });

    for (const provider of this.serverConfig.samlAuth?.identityProviders || []) {
      const xml = await loadXmlMemoized(provider.metadata.url);
      const resolvedMetadata = await this.resolveMetadata(xml, provider.metadata.entityId);
      if (resolvedMetadata) {
        this._identityProviderMap.set(provider.key, {
          ...provider,
          resolvedMetadata,
          lastUpdatedOn: new Date()
        });
      }
    }
  }
}

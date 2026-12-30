import MarkdownIt from 'markdown-it';
import type { RenderRule } from 'markdown-it/lib/renderer.mjs';
import slugify from '@sindresorhus/slugify';
import type Token from 'markdown-it/lib/token.mjs';
import type { PluginWithOptions } from 'markdown-it';
import markdownItAnchor from 'markdown-it-anchor';
import { escapeHtml } from '../utils/string-utils.ts';
import { RESOURCE_TYPE } from '../domain/constants.ts';
import { getResourceType } from '../utils/resource-utils.ts';
import { getAccessibleUrl, isPortableCdnUrl, getCdnPath, getPortableUrl } from '../utils/source-utils.ts';

// Matches both URLs in e.g.: [![alt](cdn://image.png "image title")](cdn://some-target)
const imageInsideOfLinkPattern = /(\[!\[[^\]]*\]\()(\S*?)((?:\s+[^)]*)?\s*\)]\()(\S*?)((?:\s+[^)]*)?\s*\))(?!\])/g;

// Matches the URL in e.g.: ![alt](cdn://image.png "image title")
const simpleLinkOrImagePattern = /(!?\[[^\]]*\]\()(\S*?)((?:\s+[^)]*)?\s*\))(?!\])/g;

// Matches the URL in e.g.: <cdn://image.png>
const autoLinkPattern = /(<)([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^<>]*)(>)/g;

// The environment that is passed to the renderer
type RenderEnvironment = {
  cdnRootUrl?: string;
  renderMedia?: boolean;
  collectCdnUrl?: (url: string) => void;
};

type RenderOptions = Pick<RenderEnvironment, 'cdnRootUrl' | 'renderMedia'> & { renderAnchors?: boolean };

type RedactionCallback = (url: string) => string;

const overrideRenderer = (
  md: MarkdownIt,
  tokenType: string,
  targetAttributeName: string,
  allowMediaRendering: boolean
) => {
  // Remember original renderer, if overridden, or proxy to default renderer
  const originalRender: RenderRule =
    md.renderer.rules[tokenType] || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules[tokenType] = (tokens, idx, options, env: RenderEnvironment, self) => {
    const token = tokens[idx];
    const nextToken = tokens[idx + 1];

    let targetUrl = token.attrGet(targetAttributeName) || '';
    if (isPortableCdnUrl(targetUrl)) {
      const isNonEmptyCdnUrl = !!getCdnPath({ url: targetUrl });

      if (isNonEmptyCdnUrl) {
        env.collectCdnUrl?.(targetUrl);
      }

      targetUrl = getAccessibleUrl({ url: targetUrl, cdnRootUrl: env.cdnRootUrl });
      token.attrSet(targetAttributeName, targetUrl);
      if (token.markup === 'autolink') {
        nextToken.content = targetUrl;
      }
    }

    if (env.renderMedia && allowMediaRendering && targetUrl) {
      const resourceType = getResourceType(targetUrl);
      if (resourceType === RESOURCE_TYPE.audio || resourceType === RESOURCE_TYPE.video) {
        return `<${resourceType} src="${escapeHtml(targetUrl)}" controls></${resourceType}>`;
      }
    }

    // Pass token to original renderer
    return originalRender(tokens, idx, options, env, self);
  };
};

function educanduFeatures(md: MarkdownIt) {
  overrideRenderer(md, 'link_open', 'href', false);
  overrideRenderer(md, 'image', 'src', true);
}

const markdownBlock = new MarkdownIt().use(educanduFeatures);

const markdownBlockWithAnchors = new MarkdownIt()
  .use(markdownItAnchor as unknown as PluginWithOptions<markdownItAnchor.AnchorOptions>, {
    slugify,
    tabIndex: false,
    callback: (token: Token) => {
      token.attrSet('data-header', 'true');
    },
    permalink: markdownItAnchor.permalink.linkInsideHeader({
      space: '',
      symbol: '',
      class: 'invisible',
      placement: 'before'
    })
  })
  .use(educanduFeatures);

const markdownInline = new MarkdownIt('zero')
  .enable(['text', 'escape', 'emphasis', 'link', 'autolink'])
  .use(educanduFeatures);

class GithubFlavoredMarkdown {
  render(markdown: string, { cdnRootUrl, renderMedia, renderAnchors }: RenderOptions = {}) {
    return renderAnchors
      ? markdownBlockWithAnchors.render(markdown, { cdnRootUrl, renderMedia })
      : markdownBlock.render(markdown, { cdnRootUrl, renderMedia });
  }

  renderInline(markdown: string, { cdnRootUrl }: Pick<RenderOptions, 'cdnRootUrl'> = {}) {
    return markdownInline.renderInline(markdown, { cdnRootUrl });
  }

  extractCdnResources(markdown: string | null | undefined) {
    if (!markdown) {
      return [];
    }

    const linkSet = new Set<string>();
    markdownBlock.render(markdown, {
      collectCdnUrl: (link: string) => {
        if (link) {
          linkSet.add(link);
        }
      }
    });
    return [...linkSet];
  }

  _redactUrls<T extends string | null | undefined>(markdown: T, redactionCallback: RedactionCallback): T {
    return typeof markdown === 'string'
      ? (markdown
          .replace(
            imageInsideOfLinkPattern,
            (_match, g1, g2, g3, g4, g5) => `${g1}${redactionCallback(g2)}${g3}${redactionCallback(g4)}${g5}`
          )
          .replace(simpleLinkOrImagePattern, (_match, g1, g2, g3) => `${g1}${redactionCallback(g2)}${g3}`)
          .replace(autoLinkPattern, (_match, g1, g2, g3) => `${g1}${redactionCallback(g2)}${g3}`) as T)
      : markdown;
  }

  redactCdnResources<T extends string | null | undefined>(markdown: T, redactionCallback: RedactionCallback) {
    return this._redactUrls(markdown, url => {
      const isRedactableUrl = isPortableCdnUrl(url) && !!getCdnPath({ url });
      return isRedactableUrl ? redactionCallback(url) : url;
    });
  }

  makeCdnResourcesPortable<T extends string | null | undefined>(markdown: T, cdnRootUrl: string) {
    return this._redactUrls(markdown, url => getPortableUrl({ url, cdnRootUrl }));
  }
}

export default GithubFlavoredMarkdown;

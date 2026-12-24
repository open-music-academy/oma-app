import { cn } from 'cn';
import React from 'react';
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import { useService } from './container-context.js';
import ClientConfig from '../bootstrap/client-config.js';
import GithubFlavoredMarkdown from '../common/github-flavored-markdown.js';

// Rendered Markdown: a string is rendered as HTML (inline or as blocks), other children as they are. The class name
// Markdown is the hook of the rules for the rendered elements in `markdown.css`.

type GithubFlavoredMarkdownService = {
  renderInline: (markdown: string, options: { cdnRootUrl: string }) => string;
  render: (markdown: string, options: { cdnRootUrl: string; renderAnchors: boolean; renderMedia: boolean }) => string;
};

type MarkdownProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  children?: ReactNode;
  inline?: boolean;
  renderAnchors?: boolean;
  tag?: ElementType;
};

function Markdown({ className, children = null, inline = false, renderAnchors = false, tag, ...rest }: MarkdownProps) {
  const gfm = useService(GithubFlavoredMarkdown) as GithubFlavoredMarkdownService;
  const { cdnRootUrl } = useService(ClientConfig) as { cdnRootUrl: string };

  const Tag = tag || (inline ? 'span' : 'div');
  const classes = cn('Markdown overflow-x-hidden [word-break:break-word]', className);

  if (typeof children !== 'string') {
    return (
      <Tag className={classes} {...rest}>
        {children}
      </Tag>
    );
  }

  const html = inline
    ? gfm.renderInline(String(children), { cdnRootUrl })
    : gfm.render(String(children), { cdnRootUrl, renderAnchors, renderMedia: true });

  return <Tag className={classes} {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default Markdown;

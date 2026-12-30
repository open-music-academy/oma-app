import React from 'react';
import { parse, type DefaultTreeAdapterTypes } from 'parse5';
import memoizee from 'memoizee';
import { kebabCaseToCamelCase } from '../utils/string-utils.ts';

const parseElementDefinitions = memoizee((html: string) => {
  const htmlElem = parse(html).childNodes[0] as DefaultTreeAdapterTypes.Element;
  const headElem = htmlElem.childNodes[0] as DefaultTreeAdapterTypes.Element;
  return headElem.childNodes
    .filter(({ nodeName }) => !nodeName.startsWith('#'))
    .map(node => {
      const { tagName, attrs } = node as DefaultTreeAdapterTypes.Element;
      const attributes = attrs.reduce<Record<string, string>>(
        (accu, { name, value }) => ({
          ...accu,
          [kebabCaseToCamelCase(name)]: value
        }),
        {}
      );

      return { tagName, attributes };
    });
});

type HtmlDocumentScript = { src?: string; content?: string };
type HtmlDocumentStyle = { href?: string; content?: string };

const DEFAULT_HTML_DOCUMENT_SCRIPTS: HtmlDocumentScript[] = [];
const DEFAULT_HTML_DOCUMENT_STYLES: HtmlDocumentStyle[] = [];
const DEFAULT_HTML_DOCUMENT_PRELOADS: string[] = [];

type HtmlDocumentProps = {
  additionalHeadHtml?: string;
  content: string;
  fetchPreloads?: (string | undefined)[];
  modulePreloads?: string[];
  scripts?: HtmlDocumentScript[];
  styles?: HtmlDocumentStyle[];
  title: string;
  uiLanguage: string;
};

function HtmlDocument({
  uiLanguage,
  title,
  content,
  styles = DEFAULT_HTML_DOCUMENT_STYLES,
  scripts = DEFAULT_HTML_DOCUMENT_SCRIPTS,
  modulePreloads = DEFAULT_HTML_DOCUMENT_PRELOADS,
  fetchPreloads = DEFAULT_HTML_DOCUMENT_PRELOADS,
  additionalHeadHtml = ''
}: HtmlDocumentProps) {
  const additionalHeadElementDefinitions = parseElementDefinitions(additionalHeadHtml);

  const additionalHeadElements = additionalHeadElementDefinitions.map((elem, index) => {
    return React.createElement(elem.tagName, { key: index.toString(), ...elem.attributes });
  });

  const styleElements = styles.map((style, index) => {
    return style.href ? (
      <link key={index.toString()} rel="stylesheet" href={style.href} />
    ) : (
      <style key={index.toString()} dangerouslySetInnerHTML={{ __html: style.content! }} />
    );
  });

  const scriptElements = scripts.map((script, index) => {
    return script.src ? (
      <script key={index.toString()} type="module" src={script.src} />
    ) : (
      <script key={index.toString()} type="module" dangerouslySetInnerHTML={{ __html: script.content! }} />
    );
  });

  // `language` is not an attribute of HTML (that would be `lang`); a known bug, kept as it was
  const htmlAttributes = { language: uiLanguage };

  return (
    <html {...htmlAttributes}>
      <head>
        <title>{title}</title>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="height=device-height, width=device-width, initial-scale=1.0, minimum-scale=1.0"
        />
        {additionalHeadElements}
        {styleElements}
        {fetchPreloads.map(href => (
          <link key={href} rel="preload" as="fetch" crossOrigin="anonymous" href={href} />
        ))}
        {modulePreloads.map(href => (
          <link key={href} rel="modulepreload" href={href} />
        ))}
      </head>
      <body>
        <div id="root" dangerouslySetInnerHTML={{ __html: content }} />
        {scriptElements}
      </body>
    </html>
  );
}

export default HtmlDocument;

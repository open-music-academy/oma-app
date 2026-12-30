import classNames from 'classnames';
import React, { Fragment } from 'react';
import routes from '../../utils/routes.js';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import Collapsible from '../../components/collapsible.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import { TILES_HOVER_EFFECT, LINK_SOURCE_TYPE, DISPLAY_MODE } from './constants.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { CatalogContent, CatalogItem } from './catalog-utils.ts';
import type { CSSProperties } from 'react';

const getItemLinkUrl = ({ item, cdnRootUrl }: { item: CatalogItem; cdnRootUrl: string }) => {
  const link = item.link || {};
  switch (link.sourceType) {
    case LINK_SOURCE_TYPE.sourceUrl:
      return getAccessibleUrl({ url: link.sourceUrl, cdnRootUrl });
    case LINK_SOURCE_TYPE.documentId:
      return link.documentId ? routes.getDocUrl({ id: link.documentId }) : '';
    default:
      return '';
  }
};

function CatalogDisplay({ content }: SectionDisplayProps<CatalogContent>) {
  const { t } = useTranslation('catalog');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const { title, displayMode, width, items, imageTilesConfig } = content;

  const renderLinkListItem = (item: CatalogItem, index: number) => {
    const itemLinkUrl = getItemLinkUrl({ item, cdnRootUrl: clientConfig.cdnRootUrl });

    const itemTitle = item.title ? <Markdown inline>{item.title}</Markdown> : `[${t('noTitle')}]`;

    return (
      <li key={index.toString()} className="mx-0 my-[5px] flex flex-col">
        {!itemLinkUrl && itemTitle}
        {!!itemLinkUrl && <a href={itemLinkUrl}>{itemTitle}</a>}
        <Markdown className="text-left text-(length:--oma-font-size-sm) text-foreground-secondary-dark">
          {item.link.description}
        </Markdown>
      </li>
    );
  };

  const renderImageTileItem = (item: CatalogItem, index: number) => {
    const itemLinkUrl = getItemLinkUrl({ item, cdnRootUrl: clientConfig.cdnRootUrl });
    const itemImageUrl = getAccessibleUrl({ url: item.image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

    const itemClasses = classNames({
      'overflow-x-hidden text-center': true,
      'cursor-not-allowed': !itemLinkUrl,
      '[filter:grayscale(100%)] [transition:all_0.2s_ease-in-out] hovered:[filter:grayscale(0%)] hovered:[transform:scale(1.05)]':
        imageTilesConfig.hoverEffect === TILES_HOVER_EFFECT.colorizeZoom && itemLinkUrl,
      '[filter:grayscale(100%)]': imageTilesConfig.hoverEffect === TILES_HOVER_EFFECT.colorizeZoom && !itemLinkUrl
    });

    const itemImage = <img className="max-w-full" src={itemImageUrl} />;
    const itemTitle = (
      <Markdown className="block text-inherit" inline>
        {item.title}
      </Markdown>
    );

    return (
      <li key={index.toString()} className={itemClasses}>
        {!itemLinkUrl && (
          <Fragment>
            {itemImage}
            {itemTitle}
          </Fragment>
        )}
        {!!itemLinkUrl && (
          <a href={itemLinkUrl}>
            {itemImage}
            {itemTitle}
          </a>
        )}
        <Markdown className="text-center text-(length:--oma-font-size-sm) text-foreground-secondary-dark">
          {item.link.description}
        </Markdown>
      </li>
    );
  };

  const renderLinkListItems = () => {
    return <ol className="m-0 p-0 [list-style:none]">{items.map(renderLinkListItem)}</ol>;
  };

  const renderImageTileItems = () => {
    return (
      <ol
        className="m-0 grid grid-cols-[repeat(var(--tiles-per-row),1fr)] gap-5 p-0 [align-items:start] [list-style:none] phone:grid-cols-[1fr]"
        style={{ '--tiles-per-row': imageTilesConfig.maxTilesPerRow } as CSSProperties}
      >
        {items.map(renderImageTileItem)}
      </ol>
    );
  };

  const renderItems = () => {
    switch (displayMode) {
      case DISPLAY_MODE.linkList:
        return renderLinkListItems();
      case DISPLAY_MODE.imageTiles:
        return renderImageTileItems();
      default:
        throw new Error(`Invalid display mode: '${displayMode}'`);
    }
  };

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        {!!title && (
          <Collapsible width={width} isCollapsible isCollapsed={false} title={<Markdown inline>{title}</Markdown>}>
            {renderItems()}
          </Collapsible>
        )}
        {!title && renderItems()}
      </div>
    </div>
  );
}

export default CatalogDisplay;

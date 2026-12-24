import classNames from 'classnames';
import React, { Fragment } from 'react';
import routes from '../../utils/routes.js';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import Collapsible from '../../components/collapsible.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { TILES_HOVER_EFFECT, LINK_SOURCE_TYPE, DISPLAY_MODE } from './constants.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

const getItemLinkUrl = ({ item, cdnRootUrl }) => {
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

function CatalogDisplay({ content }) {
  const { t } = useTranslation('catalog');
  const clientConfig = useService(ClientConfig);

  const { title, displayMode, width, items, imageTilesConfig } = content;

  const renderLinkListItem = (item, index) => {
    const itemLinkUrl = getItemLinkUrl({ item, cdnRootUrl: clientConfig.cdnRootUrl });

    const itemTitle = item.title ? <Markdown inline>{item.title}</Markdown> : `[${t('noTitle')}]`;

    return (
      <li key={index.toString()} className="CatalogDisplay-linkListItem mx-0 my-[5px] flex flex-col">
        {!itemLinkUrl && itemTitle}
        {!!itemLinkUrl && <a href={itemLinkUrl}>{itemTitle}</a>}
        <Markdown className="CatalogDisplay-itemLinkDescription text-left text-(length:--oma-font-size-sm) text-foreground-secondary-dark">
          {item.link.description}
        </Markdown>
      </li>
    );
  };

  const renderImageTileItem = (item, index) => {
    const itemLinkUrl = getItemLinkUrl({ item, cdnRootUrl: clientConfig.cdnRootUrl });
    const itemImageUrl = getAccessibleUrl({ url: item.image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

    const itemClasses = classNames({
      'CatalogDisplay-imageTile overflow-x-hidden text-center': true,
      'CatalogDisplay-imageTile--noLink cursor-not-allowed': !itemLinkUrl,
      '[filter:grayscale(100%)] [transition:all_0.2s_ease-in-out] hovered:[filter:grayscale(0%)] hovered:[transform:scale(1.05)]':
        imageTilesConfig.hoverEffect === TILES_HOVER_EFFECT.colorizeZoom && itemLinkUrl,
      '[filter:grayscale(100%)]': imageTilesConfig.hoverEffect === TILES_HOVER_EFFECT.colorizeZoom && !itemLinkUrl
    });

    const itemImage = <img className="CatalogDisplay-imageTileImage max-w-full" src={itemImageUrl} />;
    const itemTitle = (
      <Markdown className="CatalogDisplay-imageTileTitle block text-inherit" inline>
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
        <Markdown className="CatalogDisplay-itemLinkDescription CatalogDisplay-itemLinkDescription--centered text-center text-(length:--oma-font-size-sm) text-foreground-secondary-dark">
          {item.link.description}
        </Markdown>
      </li>
    );
  };

  const renderLinkListItems = () => {
    return <ol className="CatalogDisplay-linkList m-0 p-0 [list-style:none]">{items.map(renderLinkListItem)}</ol>;
  };

  const renderImageTileItems = () => {
    return (
      <ol
        className="CatalogDisplay-imageTiles m-0 grid grid-cols-[repeat(var(--tiles-per-row),1fr)] gap-5 p-0 [align-items:start] [list-style:none] phone:grid-cols-[1fr]"
        style={{ '--tiles-per-row': imageTilesConfig.maxTilesPerRow }}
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
    <div className="CatalogDisplay">
      <div className={`CatalogDisplay-container mx-auto my-0 ${contentWidthClassName(width)}`}>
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

CatalogDisplay.propTypes = {
  ...sectionDisplayProps
};

export default CatalogDisplay;

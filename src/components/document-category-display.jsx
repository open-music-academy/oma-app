import PropTypes from 'prop-types';
import classNames from 'classnames';
import Markdown from './markdown.jsx';
import routes from '../utils/routes.js';
import React, { Fragment } from 'react';
import slugify from '@sindresorhus/slugify';
import { useTranslation } from 'react-i18next';
import { useService } from './container-context.js';
import ClientConfig from '../bootstrap/client-config.js';
import { getAccessibleUrl } from '../utils/source-utils.js';
import { documentCategoryShape } from '../ui/default-prop-types.js';

function DocumentCategoryDisplay({
  documentCategory,
  bordered = false,
  detailed = false,
  asLink = false,
  minimizable = false
}) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('documentCategoryDisplay');

  const iconUrl = documentCategory.iconUrl
    ? getAccessibleUrl({ url: documentCategory.iconUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    : null;

  const getDocumentCategoryUrl = () =>
    routes.getDocumentCategoryUrl({ id: documentCategory._id, slug: slugify(documentCategory.name) });

  const rootClasses = classNames(
    'DocumentCategoryDisplay grid grid-flow-col',
    detailed ? 'grid-cols-[40px_1fr] [align-items:start] gap-[10px]' : 'grid-cols-[20px_1fr] items-center gap-[5px]',
    bordered
      && 'DocumentCategoryDisplay--bordered rounded-md border border-primary-dark bg-[color-mix(in_srgb,var(--oma-primary-dark)_10%,transparent)] px-5',
    bordered && (detailed ? 'py-[15px]' : 'py-2.5'),
    minimizable && 'phone:gap-0'
  );

  const iconClasses = classNames('block', detailed ? 'max-h-[40px] max-w-[40px]' : 'max-h-[20px] max-w-[20px]');

  const nameClasses = classNames(detailed && 'font-bold', minimizable && 'phone:hidden');

  const renderContent = () => {
    return (
      <Fragment>
        <div className="grid min-h-[20px] items-center">
          {!!iconUrl && <img src={iconUrl} className={iconClasses} />}
        </div>
        <div>
          <div className={nameClasses}>{documentCategory.name}</div>
          {!!detailed && !!documentCategory.description && (
            <Markdown className="mt-5">{documentCategory.description}</Markdown>
          )}
          {!!detailed && (
            <div className="mt-5 text-right text-(length:--oma-font-size-sm)">
              <a href={getDocumentCategoryUrl()}>
                {t('navigateToDocumentCategoryPage', { documentCategoryName: documentCategory.name })}
              </a>
            </div>
          )}
        </div>
      </Fragment>
    );
  };

  if (asLink) {
    return (
      <a href={getDocumentCategoryUrl()} className={rootClasses}>
        {renderContent()}
      </a>
    );
  }

  return <div className={rootClasses}>{renderContent()}</div>;
}

DocumentCategoryDisplay.propTypes = {
  documentCategory: documentCategoryShape.isRequired,
  asLink: PropTypes.bool,
  bordered: PropTypes.bool,
  detailed: PropTypes.bool,
  minimizable: PropTypes.bool
};

export default DocumentCategoryDisplay;

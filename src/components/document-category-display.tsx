import type { ClientDocumentCategory } from '../ui/client-types.ts';
import classNames from 'classnames';
import Markdown from './markdown.tsx';
import routes from '../utils/routes.ts';
import React, { Fragment } from 'react';
import slugify from '@sindresorhus/slugify';
import { useTranslation } from 'react-i18next';
import { useService } from './container-context.ts';
import ClientConfig from '../bootstrap/client-config.ts';
import { getAccessibleUrl } from '../utils/source-utils.ts';

type DocumentCategoryDisplayProps = {
  documentCategory: ClientDocumentCategory;
  asLink?: boolean;
  bordered?: boolean;
  detailed?: boolean;
  minimizable?: boolean;
};

function DocumentCategoryDisplay({
  documentCategory,
  bordered = false,
  detailed = false,
  asLink = false,
  minimizable = false
}: DocumentCategoryDisplayProps) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('documentCategoryDisplay');

  const iconUrl = documentCategory.iconUrl
    ? getAccessibleUrl({ url: documentCategory.iconUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    : null;

  const getDocumentCategoryUrl = () =>
    routes.getDocumentCategoryUrl({ id: documentCategory._id, slug: slugify(documentCategory.name) });

  const rootClasses = classNames(
    'grid grid-flow-col',
    detailed ? 'grid-cols-[40px_1fr] [align-items:start] gap-[10px]' : 'grid-cols-[20px_1fr] items-center gap-[5px]',
    bordered
      && 'rounded-md border border-primary-dark text-primary-dark bg-[color-mix(in_srgb,var(--oma-primary-dark)_10%,transparent)] px-5',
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

export default DocumentCategoryDisplay;

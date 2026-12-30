import type { ClientDocumentCategory } from '../../ui/client-types.ts';
import React from 'react';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.ts';
import EmptyState from '../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import DocumentIcon from '../icons/general/document-icon.tsx';
import DocumentCategoryDisplay from '../document-category-display.tsx';

type CategoryDocument = NonNullable<ClientDocumentCategory['documents']>[number];

type DocumentCategoryProps = {
  initialState: {
    currentDocumentCategory: ClientDocumentCategory & { documents: CategoryDocument[] };
    otherDocumentCategories: ClientDocumentCategory[];
  };
};

function DocumentCategory({ initialState }: DocumentCategoryProps) {
  const { t } = useTranslation('documentCategory');

  const { currentDocumentCategory, otherDocumentCategories } = initialState;

  const renderDocument = (doc: CategoryDocument) => {
    const url = routes.getDocUrl({ id: doc._id, slug: doc.slug });

    return (
      <div key={doc._id} className="px-0 py-[5px]">
        <a href={url}>{doc.title}</a>
      </div>
    );
  };

  const renderOtherDocumentCategory = (documentCategory: ClientDocumentCategory) => {
    return <DocumentCategoryDisplay key={documentCategory._id} bordered asLink documentCategory={documentCategory} />;
  };

  return (
    <PageTemplate>
      <div className="DocumentCategoryPage">
        <div className="mx-auto my-0 w-fit">
          <DocumentCategoryDisplay bordered documentCategory={currentDocumentCategory} />
        </div>

        <div className="text-center">
          <section className="mx-0 my-[60px]">
            <Markdown>{currentDocumentCategory.description}</Markdown>
          </section>

          <section className="mx-0 my-[60px]">
            <div className="mx-0 mt-[30px] mb-[15px] text-center font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
              {t('common:documentCategoryDocumentListHeader')}
            </div>
            {!currentDocumentCategory.documents.length && (
              <EmptyState
                icon={<DocumentIcon />}
                title={t('documentsSectionmptyStateTitle')}
                subtitle={t('documentsSectionmptyStateSubtitle')}
              />
            )}
            {!!currentDocumentCategory.documents.length && currentDocumentCategory.documents.map(renderDocument)}
          </section>

          {!!otherDocumentCategories.length && (
            <section className="mx-0 my-[60px]">
              <div className="mx-0 mt-[30px] mb-[15px] text-center font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
                {t('otherDocumentCategories')}
              </div>
              <div className="DocumentCategoryPage-otherCategories -mt-2.5 -ml-2.5 flex flex-wrap justify-center *:mt-2.5 *:ml-2.5">
                {otherDocumentCategories.map(renderOtherDocumentCategory)}
              </div>
            </section>
          )}
        </div>
      </div>
    </PageTemplate>
  );
}

export default DocumentCategory;

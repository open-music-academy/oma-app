import Spinner from '../spinner.jsx';
import Markdown from '../markdown.tsx';
import EmptyState from '../empty-state.tsx';
import { Pagination } from '../pagination.tsx';
import { Checkbox } from '../checkbox.tsx';
import FilterInput from '../filter-input.tsx';
import { useUser } from '../user-context.jsx';
import DocumentCard from '../document-card.tsx';
import type { CardDocument } from '../document-card.tsx';
import type { CheckboxChangeEvent } from '../checkbox.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import FileIcon from '../icons/general/file-icon.jsx';
import FilterIcon from '../icons/general/filter-icon.jsx';

const PAGE_SIZE = 8;
const DEFAULT_PAGE_NUMBER = 1;

type UserRef = { _id: string; displayName: string };

type ContributedDocument = CardDocument & {
  _id: string;
  title: string;
  shortDescription: string;
  createdBy: UserRef;
  updatedBy: UserRef;
};

type DocumentsTabProps = {
  documents: ContributedDocument[];
  loading: boolean;
};

function DocumentsTab({ documents, loading }: DocumentsTabProps) {
  const user = useUser() as UserRef;
  const { t } = useTranslation('documentsTab');

  const [filterText, setFilterText] = useState('');
  const [pageDocuments, setPageDocuments] = useState<ContributedDocument[]>([]);
  const [ownDocumentsOnly, setOwnDocumentsOnly] = useState(false);
  const [displayedDocuments, setDisplayedDocuments] = useState<ContributedDocument[]>([]);
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE_NUMBER);

  useEffect(() => {
    setCurrentPage(DEFAULT_PAGE_NUMBER);
  }, [documents, filterText, ownDocumentsOnly]);

  useEffect(() => {
    const lowerCasedFilter = filterText.toLowerCase();
    let filteredDocuments = filterText
      ? documents.filter(doc => {
          return (
            doc.title.toLowerCase().includes(lowerCasedFilter)
            || doc.shortDescription.toLowerCase().includes(lowerCasedFilter)
            || doc.createdBy.displayName.toLowerCase().includes(lowerCasedFilter)
            || doc.updatedBy.displayName.toLowerCase().includes(lowerCasedFilter)
          );
        })
      : documents;

    filteredDocuments = ownDocumentsOnly
      ? filteredDocuments.filter(doc => doc.createdBy._id === user._id)
      : filteredDocuments;

    const indexOfFirstPageDocument = (currentPage - 1) * PAGE_SIZE;
    const indexOfLastPageDocument = indexOfFirstPageDocument + PAGE_SIZE;

    setDisplayedDocuments(filteredDocuments);
    setPageDocuments(filteredDocuments.slice(indexOfFirstPageDocument, indexOfLastPageDocument));
  }, [user, documents, filterText, ownDocumentsOnly, currentPage]);

  const handleFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setFilterText(value);
  };

  const handleOwnDocumentsOnlyChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setOwnDocumentsOnly(checked);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const showNoDataEmptyState = !documents.length;
  const showNoMatchingDataEmptyState = !!filterText && !displayedDocuments.length;

  return (
    <div>
      <section>
        {!!loading && <Spinner />}

        {!loading && !!showNoDataEmptyState && (
          <EmptyState
            icon={<FileIcon />}
            title={t('emptyStateTitle')}
            subtitle={<Markdown>{t('emptyStateSubtitleMarkdown')}</Markdown>}
          />
        )}

        {!loading && !showNoDataEmptyState && (
          <div className="grid grid-flow-row gap-page">
            <div className="mt-[calc(-1*var(--oma-content-padding))] ml-[calc(-1*var(--oma-content-padding))] flex flex-wrap items-baseline *:mt-(--oma-content-padding) *:ml-(--oma-content-padding)">
              <FilterInput value={filterText} className="max-w-[300px]" onChange={handleFilterChange} />
              <Checkbox checked={ownDocumentsOnly} onChange={handleOwnDocumentsOnlyChange}>
                {t('ownDocumentOnly')}
              </Checkbox>
            </div>
            <div>
              {!!displayedDocuments.length && (
                <span className="mb-content flex justify-end text-(length:--oma-font-size-sm)">
                  {t('documentsCount', { count: displayedDocuments.length })}
                </span>
              )}
              <div className="mt-[-25px] ml-[-25px] flex flex-row flex-wrap items-start *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px] phone:mt-[-15px] phone:ml-[-15px] phone:flex-col phone:items-center">
                {pageDocuments.map(doc => (
                  <DocumentCard key={doc._id} doc={doc} />
                ))}
                {!!showNoMatchingDataEmptyState && (
                  <div className="mx-auto my-0 w-full">
                    <EmptyState
                      icon={<FilterIcon />}
                      title={t('common:filterResultEmptyStateTitle')}
                      subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
                    />
                  </div>
                )}
              </div>
            </div>
            <Pagination
              hideOnSinglePage
              pageSize={PAGE_SIZE}
              current={currentPage}
              onChange={handlePageChange}
              className="ml-auto"
              total={displayedDocuments.length}
            />
          </div>
        )}
      </section>
    </div>
  );
}

export default DocumentsTab;

import type { TFunction } from 'i18next';
import type { ChangeEvent, ComponentProps } from 'react';
import type { ValueOf } from '../../domain/constants.ts';
import type { Sorting } from '../sorting-selector.tsx';
import type { DocumentMetadataModalMode } from '../document-metadata-modal-utils.ts';
import type { DocumentRating } from '../../stores/document-rating-store.ts';
import type { ClientDocument, ClientDocumentExtendedMetadata, ClientRequest } from '../../ui/client-types.ts';
import type { SortingDirection } from '../../ui/sorting-hooks.ts';
import { firstBy as by } from 'thenby';
import { TAB } from './constants.ts';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Button } from '../ui/button.tsx';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import { useTranslation } from 'react-i18next';
import TagsExpander from '../tags-expander.tsx';
import { useRequest } from '../request-context.ts';
import EditIcon from '../icons/general/edit-icon.tsx';
import SortingSelector from '../sorting-selector.tsx';
import { replaceItem } from '../../utils/array-utils.ts';
import ResourceTitleCell from '../resource-title-cell.tsx';
import DocumentBadgesCell from '../document-bagdes-cell.tsx';
import { useDebouncedFetchingState } from '../../ui/hooks.ts';
import DuplicateIcon from '../icons/general/duplicate-icon.tsx';
import DocumentMetadataModal from '../lazy-document-metadata-modal.tsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import DocumentApiClient from '../../api-clients/document-api-client.ts';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DOCUMENT_METADATA_MODAL_MODE } from '../document-metadata-modal-utils.ts';
import { DOC_VIEW_QUERY_PARAM, SORTING_DIRECTION } from '../../domain/constants.ts';
import DocumentRatingApiClient from '../../api-clients/document-rating-api-client.ts';
import ActionButton, { ActionButtonGroup, ACTION_BUTTON_INTENT } from '../action-button.tsx';
import { tableWithPaginationClassName } from '../utility-classes.ts';

const SORTING_VALUE = {
  title: 'title',
  createdOn: 'createdOn',
  updatedOn: 'updatedOn',
  creator: 'creator',
  archived: 'archived',
  protected: 'protected',
  verified: 'verified',
  ratingsCount: 'ratingsCount',
  averageRatingValue: 'averageRatingValue'
} as const;

type SortingValue = ValueOf<typeof SORTING_VALUE>;

// A document without ratings gets an empty rating without an ID
type ContentManagementRating = Omit<DocumentRating, '_id'> & { _id: string | null };

type ModalState = Pick<
  ComponentProps<typeof DocumentMetadataModal>,
  'mode' | 'isOpen' | 'documentToClone' | 'initialDocumentMetadata'
>;

// `t` is only needed to clone a document
function getDocumentMetadataModalState({
  t,
  mode = DOCUMENT_METADATA_MODAL_MODE.create,
  document = null,
  isOpen = false
}: {
  t?: TFunction;
  mode?: DocumentMetadataModalMode;
  document?: ClientDocumentExtendedMetadata | null;
  isOpen?: boolean;
}): ModalState {
  let initialDocumentMetadata: ModalState['initialDocumentMetadata'];
  switch (mode) {
    case DOCUMENT_METADATA_MODAL_MODE.create:
      initialDocumentMetadata = {};
      break;
    case DOCUMENT_METADATA_MODAL_MODE.update:
      initialDocumentMetadata = { ...document };
      break;
    case DOCUMENT_METADATA_MODAL_MODE.clone:
      initialDocumentMetadata = {
        ...document,
        title: `${document!.title} ${t!('common:copyTitleSuffix')}`,
        slug: document!.slug ? `${document!.slug}-${t!('common:copySlugSuffix')}` : ''
      };
      break;
    default:
      throw new Error(`Invalid document metadata modal mode: '${mode}'`);
  }
  return {
    mode,
    isOpen,
    documentToClone: document,
    initialDocumentMetadata
  };
}

type TableRow = ReturnType<typeof createTableRows>[number];

function createTableRows(documents: ClientDocumentExtendedMetadata[], documentRatings: ContentManagementRating[]) {
  const documentRatingsByDocumentId = new Map(documentRatings.map(r => [r.documentId, r]));
  return documents.map(doc => {
    const documentRating = documentRatingsByDocumentId.get(doc._id) || {
      _id: null,
      documentId: doc._id,
      ratingsCount: 0,
      ratingsCountPerValue: [0, 0, 0, 0, 0],
      averageRatingValue: null
    };
    return {
      key: doc._id,
      _id: doc._id,
      documentId: doc._id,
      title: doc.title,
      shortDescription: doc.shortDescription,
      slug: doc.slug,
      createdOn: doc.createdOn,
      createdBy: doc.createdBy,
      updatedOn: doc.updatedOn,
      updatedBy: doc.updatedBy,
      contributors: doc.contributors,
      allowedEditors: doc.publicContext!.allowedEditors,
      protected: doc.publicContext!.protected,
      archived: doc.publicContext!.archived,
      verified: doc.publicContext!.verified,
      tags: doc.tags,
      rating: documentRating
    };
  });
}

const getSanitizedQueryFromRequest = (request: ClientRequest) => {
  const query = request.query.tab === TAB.documents ? request.query : {};

  const pageNumber = Number(query.page);
  const pageSizeNumber = Number(query.pageSize);

  return {
    filter: (query.filter || '').trim(),
    sorting: Object.values(SORTING_VALUE).includes(query.sorting as SortingValue)
      ? (query.sorting as SortingValue)
      : SORTING_VALUE.updatedOn,
    direction: Object.values(SORTING_DIRECTION).includes(query.direction as SortingDirection)
      ? (query.direction as SortingDirection)
      : SORTING_DIRECTION.desc,
    page: !isNaN(pageNumber) ? pageNumber : 1,
    pageSize: !isNaN(pageSizeNumber) ? pageSizeNumber : 10
  };
};

function ContentManagementDocumentsTab() {
  const request = useRequest();
  const [documents, setDocuments] = useState<ClientDocumentExtendedMetadata[]>([]);
  const { t } = useTranslation('contentManagementDocumentsTab');
  const [documentRatings, setDocumentRatings] = useState<ContentManagementRating[]>([]);
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);
  const [fetchingData, setFetchingData] = useDebouncedFetchingState(true);
  const documentRatingApiClient = useSessionAwareApiClient(DocumentRatingApiClient);
  const [documentMetadataModalState, setDocumentMetadataModalState] = useState(getDocumentMetadataModalState({ t }));

  const requestQuery = useMemo(() => getSanitizedQueryFromRequest(request), [request]);

  const [filter, setFilter] = useState(requestQuery.filter);
  const [pagination, setPagination] = useState({ page: requestQuery.page, pageSize: requestQuery.pageSize });
  const [sorting, setSorting] = useState<Sorting>({ value: requestQuery.sorting, direction: requestQuery.direction });

  const [allRows, setAllRows] = useState<TableRow[]>([]);
  const [displayedRows, setDisplayedRows] = useState<TableRow[]>([]);

  const fetchData = useCallback(async () => {
    try {
      setFetchingData(true);

      const [documentApiResponse, documentRatingApiResponse] = await Promise.all([
        documentApiClient.getContentManagementDocuments(),
        documentRatingApiClient.getContentManagementDocumentRatings()
      ]);

      setDocuments(documentApiResponse.documents);
      setDocumentRatings(documentRatingApiResponse.documentRatings);
    } finally {
      setFetchingData(false);
    }
  }, [setFetchingData, documentApiClient, documentRatingApiClient]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setAllRows(createTableRows(documents, documentRatings));
  }, [documents, documentRatings]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [pagination]);

  useEffect(() => {
    const queryParams = {
      filter,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sorting: sorting.value,
      direction: sorting.direction
    };

    history.replaceState(null, '', routes.getContentManagementUrl(TAB.documents, queryParams));
  }, [filter, sorting, pagination]);

  const sortingOptions = useMemo(
    () => [
      { label: t('common:title'), appliedLabel: t('common:sortedByTitle'), value: SORTING_VALUE.title },
      { label: t('common:creationDate'), appliedLabel: t('common:sortedByCreatedOn'), value: SORTING_VALUE.createdOn },
      { label: t('common:updateDate'), appliedLabel: t('common:sortedByUpdatedOn'), value: SORTING_VALUE.updatedOn },
      { label: t('common:creator'), appliedLabel: t('common:sortedByCreator'), value: SORTING_VALUE.creator },
      { label: t('common:archived'), appliedLabel: t('common:sortedByArchived'), value: SORTING_VALUE.archived },
      { label: t('common:protected'), appliedLabel: t('common:sortedByProtected'), value: SORTING_VALUE.protected },
      { label: t('common:verified'), appliedLabel: t('common:sortedByVerified'), value: SORTING_VALUE.verified },
      {
        label: t('common:ratingsCount'),
        appliedLabel: t('common:sortedByRatingsCount'),
        value: SORTING_VALUE.ratingsCount
      },
      {
        label: t('common:averageRatingValue'),
        appliedLabel: t('common:sortedByAverageRatingValue'),
        value: SORTING_VALUE.averageRatingValue
      }
    ],
    [t]
  );

  const tableSorters = useMemo(
    () => ({
      title: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.title, { direction, ignoreCase: true })),
      createdOn: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.createdOn, direction)),
      updatedOn: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.updatedOn, direction)),
      creator: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.createdBy.displayName, { direction, ignoreCase: true })),
      archived: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.archived, direction)),
      protected: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.protected, direction)),
      verified: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.verified, direction)),
      ratingsCount: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.rating.ratingsCount, direction)),
      averageRatingValue: (rowsToSort: TableRow[], direction: SortingDirection) =>
        [...rowsToSort].sort(by((row: TableRow) => row.rating.averageRatingValue, direction))
    }),
    []
  );

  useEffect(() => {
    const lowerCasedFilter = filter.toLowerCase();

    const filteredRows = lowerCasedFilter
      ? allRows.filter(
          row =>
            row.title.toLowerCase().includes(lowerCasedFilter)
            || row.contributors.some(contributor => contributor.displayName.toLowerCase().includes(lowerCasedFilter))
        )
      : allRows;

    const sorter = tableSorters[sorting.value as SortingValue];
    const sortedRows = sorter ? sorter(filteredRows, sorting.direction) : filteredRows;

    setDisplayedRows(sortedRows);
  }, [allRows, filter, sorting, tableSorters]);

  const handlePageChange = (page: number, pageSize: number) => {
    setPagination({ page, pageSize });
  };

  const handleSortingChange = ({ value, direction }: Sorting) => {
    setSorting({ value, direction });
  };

  const handleFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newFilter = event.target.value;
    setFilter(newFilter);
  };

  const handleDocumentEditClick = (row: TableRow) => {
    const document = documents.find(d => d._id === row.documentId);
    setDocumentMetadataModalState(
      getDocumentMetadataModalState({
        t,
        mode: DOCUMENT_METADATA_MODAL_MODE.update,
        document,
        isOpen: true
      })
    );
  };

  const handleDocumentCloneClick = (row: TableRow) => {
    const document = documents.find(d => d._id === row.documentId);
    setDocumentMetadataModalState(
      getDocumentMetadataModalState({
        t,
        mode: DOCUMENT_METADATA_MODAL_MODE.clone,
        document,
        isOpen: true
      })
    );
  };

  const handleCreateDocumentClick = () => {
    setDocumentMetadataModalState(
      getDocumentMetadataModalState({
        mode: DOCUMENT_METADATA_MODAL_MODE.create,
        isOpen: true
      })
    );
  };

  const handleDocumentMetadataModalSave = (savedDocuments: ClientDocument[], templateDocumentId: string | null) => {
    setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));
    switch (documentMetadataModalState.mode) {
      case DOCUMENT_METADATA_MODAL_MODE.create:
      case DOCUMENT_METADATA_MODAL_MODE.clone:
        window.location.href = routes.getDocUrl({
          id: savedDocuments[0]._id,
          slug: savedDocuments[0].slug,
          view: DOC_VIEW_QUERY_PARAM.edit,
          templateDocumentId
        });
        break;
      case DOCUMENT_METADATA_MODAL_MODE.update:
        setDocuments(oldDocuments => {
          return savedDocuments.reduce(
            (all: ClientDocumentExtendedMetadata[], doc) => replaceItem(all, doc),
            oldDocuments
          );
        });
        break;
      default:
        throw new Error(`Invalid document metadata modal mode: '${documentMetadataModalState.mode}'`);
    }
  };

  const handleDocumentMetadataModalClose = () => {
    setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));
  };

  const renderDocumentTitle = (row: TableRow) => {
    return (
      <ResourceTitleCell
        title={row.title}
        shortDescription={row.shortDescription}
        url={routes.getDocUrl({ id: row._id, slug: row.slug })}
        documentRating={row.rating as ComponentProps<typeof ResourceTitleCell>['documentRating']}
        createdOn={row.createdOn}
        createdBy={row.createdBy}
        updatedOn={row.updatedOn}
        updatedBy={row.updatedBy}
      />
    );
  };

  const renderCellTags = (row: TableRow) => <TagsExpander tags={row.tags} />;

  const renderDocumentActions = (row: TableRow) => {
    return (
      <div>
        <ActionButtonGroup>
          <ActionButton
            title={t('common:editMetadata')}
            icon={<EditIcon />}
            intent={ACTION_BUTTON_INTENT.default}
            onClick={() => handleDocumentEditClick(row)}
          />
          <ActionButton
            title={t('common:duplicate')}
            icon={<DuplicateIcon />}
            intent={ACTION_BUTTON_INTENT.default}
            onClick={() => handleDocumentCloneClick(row)}
          />
        </ActionButtonGroup>
      </div>
    );
  };

  const renderDocumentBadges = (row: TableRow) => {
    return <DocumentBadgesCell publicContext={row} />;
  };

  const columns: DataTableColumn<TableRow>[] = [
    { id: 'title', header: t('common:title'), cell: ({ row }) => renderDocumentTitle(row.original) },
    {
      id: 'tags',
      header: t('common:tags'),
      cell: ({ row }) => renderCellTags(row.original),
      meta: { minScreen: 'lg', width: '300px' }
    },
    {
      id: 'badges',
      header: t('common:badges'),
      cell: ({ row }) => renderDocumentBadges(row.original),
      meta: { minScreen: 'md', width: '150px' }
    },
    {
      id: 'actions',
      header: t('common:actions'),
      cell: ({ row }) => renderDocumentActions(row.original),
      meta: { width: '100px' }
    }
  ];

  return (
    <div className="ContentManagementDocumentsTab">
      <div className="mb-10 grid grid-cols-[2fr_1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(3,auto)]">
        <FilterInput
          size="large"
          className="w-full"
          value={filter}
          onChange={handleFilterChange}
          placeholder={t('filterPlaceholder')}
        />
        <SortingSelector size="large" sorting={sorting} options={sortingOptions} onChange={handleSortingChange} />
        <Button onClick={handleCreateDocumentClick}>{t('common:create')}</Button>
      </div>
      <DataTable
        data={displayedRows}
        getRowId={row => row.key}
        columns={columns}
        className={tableWithPaginationClassName}
        pagination={{ page: pagination.page, pageSize: pagination.pageSize, onChange: handlePageChange }}
        loading={fetchingData}
      />
      <DocumentMetadataModal
        {...documentMetadataModalState}
        onSave={handleDocumentMetadataModalSave}
        onClose={handleDocumentMetadataModalClose}
      />
    </div>
  );
}

export default ContentManagementDocumentsTab;

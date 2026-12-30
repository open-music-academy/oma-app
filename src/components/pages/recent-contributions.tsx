import type { ReactNode } from 'react';
import type { ClientDocumentExtendedMetadata, ClientMediaLibraryItem, ClientRequest } from '../../ui/client-types.ts';
import { DataTable, type DataTableColumn, type DataTableColumnMeta } from '../data-table.tsx';
import { Tabs } from '../tabs.tsx';
import routes from '../../utils/routes.ts';
import TagsExpander from '../tags-expander.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import React, { useEffect, useState } from 'react';
import { useRequest } from '../request-context.ts';
import IconFile from '../icons/general/file-icon.tsx';
import { IconBuildingBank } from '../icons/icons.tsx';
import ResourceTypeCell from '../resource-type-cell.tsx';
import ResourceTitleCell from '../resource-title-cell.tsx';
import DocumentBadgesCell from '../document-bagdes-cell.tsx';
import { SEARCH_RESOURCE_TYPE } from '../../domain/constants.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import RecentContributionsApiClient from '../../api-clients/recent-contributions-api-client.ts';
import {
  pageSubtitleClassName,
  pageTitleWithSubtitleClassName,
  tableWithPaginationClassName
} from '../utility-classes.ts';

const TAB = {
  documents: 'documents',
  mediaLibraryItems: 'media-library-items'
};

const DEFAULT_PAGE_SIZE = 10;

const determineTab = (query: string | undefined): string =>
  Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

const getSanitizedQueryFromRequest = (request: ClientRequest) => {
  const query = request.query || {};
  const tab = determineTab(query.tab);

  const pageNumber = Number(query.page);
  const pageSizeNumber = Number(query.pageSize);

  return {
    tab,
    page: !isNaN(pageNumber) ? pageNumber : 1,
    pageSize: !isNaN(pageSizeNumber) ? pageSizeNumber : DEFAULT_PAGE_SIZE
  };
};

function RecentContributions() {
  const request = useRequest();
  const { t } = useTranslation('recentContributions');
  const recentContributionsApiClient = useSessionAwareApiClient(RecentContributionsApiClient);

  const requestQuery = getSanitizedQueryFromRequest(request);

  const [tab, setTab] = useState(requestQuery.tab);
  const [pagination, setPagination] = useState({
    page: requestQuery.page,
    pageSize: requestQuery.pageSize
  });

  const [documents, setDocuments] = useState<ClientDocumentExtendedMetadata[]>([]);
  const [fetchingData, setFetchingData] = useState(false);
  const [mediaLibraryItems, setMediaLibraryItems] = useState<ClientMediaLibraryItem[]>([]);
  const [documentsTotalCount, setDocumentsTotalCount] = useState(0);
  const [mediaLibraryItemsTotalCount, setMediaLibraryItemsTotalCount] = useState(0);

  useEffect(() => {
    (async () => {
      setFetchingData(true);
      history.replaceState(null, '', routes.getRecentContributionsUrl({ tab, ...pagination }));

      if (tab === TAB.documents) {
        const response = await recentContributionsApiClient.getDocuments({ ...pagination });
        setDocuments(response.documents);
        setDocumentsTotalCount(response.documentsTotalCount);
      }

      if (tab === TAB.mediaLibraryItems) {
        const response = await recentContributionsApiClient.getMediaLibraryItems({ ...pagination });
        setMediaLibraryItems(response.mediaLibraryItems);
        setMediaLibraryItemsTotalCount(response.mediaLibraryItemsTotalCount);
      }

      setFetchingData(false);
    })();
  }, [tab, pagination, recentContributionsApiClient]);

  const handleTabChange = (newTab: string) => {
    setPagination({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    setTab(newTab);
  };

  const handlePageChange = (page: number, pageSize: number) => {
    setPagination({ page, pageSize });
  };

  const renderDocumentType = () => <ResourceTypeCell searchResourceType={SEARCH_RESOURCE_TYPE.document} />;

  const renderDocumentTitle = (docRow: ClientDocumentExtendedMetadata) => (
    <ResourceTitleCell
      title={docRow.title}
      shortDescription={docRow.shortDescription}
      url={routes.getDocUrl({ id: docRow._id, slug: docRow.slug })}
      createdOn={docRow.createdOn}
      createdBy={docRow.createdBy}
      updatedOn={docRow.updatedOn}
      updatedBy={docRow.updatedBy}
    />
  );

  const renderDocumentBadges = (docRow: ClientDocumentExtendedMetadata) => (
    <DocumentBadgesCell publicContext={docRow.publicContext!} />
  );

  const renderMediaLibraryItemType = (mediaLibraryItemRow: ClientMediaLibraryItem) => (
    <ResourceTypeCell searchResourceType={mediaLibraryItemRow.resourceType} />
  );

  const renderMediaLibraryItemName = (mediaLibraryItemRow: ClientMediaLibraryItem) => {
    return (
      <ResourceTitleCell
        title={mediaLibraryItemRow.name}
        shortDescription={mediaLibraryItemRow.shortDescription}
        url={routes.getMediaLibraryItemUrl(mediaLibraryItemRow._id)}
        createdOn={mediaLibraryItemRow.createdOn}
        createdBy={mediaLibraryItemRow.createdBy}
        updatedOn={mediaLibraryItemRow.updatedOn}
        updatedBy={mediaLibraryItemRow.updatedBy}
      />
    );
  };

  const renderTagsOrLicenses = (tagsOrLicenses: string[]) => <TagsExpander tags={tagsOrLicenses} />;

  const typeColumn = <T extends object>(renderType: (row: T) => ReactNode): DataTableColumn<T> => ({
    id: 'type',
    header: t('common:type'),
    cell: ({ row }) => renderType(row.original),
    meta: { width: '60px' }
  });

  const tagsOrLicensesColumn = <K extends 'tags' | 'licenses', T extends Record<K, string[]>>(
    key: K,
    headerKey: string,
    meta: DataTableColumnMeta
  ): DataTableColumn<T> => ({
    id: key,
    header: t(headerKey),
    cell: ({ row }) => renderTagsOrLicenses(row.original[key]),
    meta
  });

  const documentTableColumns: DataTableColumn<ClientDocumentExtendedMetadata>[] = [
    typeColumn(renderDocumentType),
    { id: 'title', header: t('common:title'), cell: ({ row }) => renderDocumentTitle(row.original) },
    tagsOrLicensesColumn('tags', 'common:tags', { minScreen: 'lg', width: '300px' }),
    {
      id: 'badges',
      header: t('common:badges'),
      cell: ({ row }) => renderDocumentBadges(row.original),
      meta: { minScreen: 'md', width: '150px' }
    }
  ];

  const mediaLibraryItemsTableColumns: DataTableColumn<ClientMediaLibraryItem>[] = [
    typeColumn(renderMediaLibraryItemType),
    { id: 'name', header: t('common:name'), cell: ({ row }) => renderMediaLibraryItemName(row.original) },
    tagsOrLicensesColumn('tags', 'common:tags', { minScreen: 'lg', width: '300px' }),
    tagsOrLicensesColumn('licenses', 'common:licenses', { minScreen: 'md', width: '150px' })
  ];

  const tabsItems = [
    {
      key: TAB.documents,
      icon: <IconFile />,
      label: t('documentsTabTitle'),
      children: (
        <div className="pt-[30px]">
          <DataTable
            getRowId={row => row._id}
            data={documents}
            columns={documentTableColumns}
            className={tableWithPaginationClassName}
            pagination={{
              page: pagination.page,
              pageSize: pagination.pageSize,
              total: documentsTotalCount,
              onChange: handlePageChange
            }}
            loading={fetchingData}
          />
        </div>
      )
    },
    {
      key: TAB.mediaLibraryItems,
      icon: <IconBuildingBank />,
      label: t('mediaLibraryTabTitle'),
      children: (
        <div className="pt-[30px]">
          <DataTable
            getRowId={row => row._id}
            data={mediaLibraryItems}
            columns={mediaLibraryItemsTableColumns}
            className={tableWithPaginationClassName}
            pagination={{
              page: pagination.page,
              pageSize: pagination.pageSize,
              total: mediaLibraryItemsTotalCount,
              onChange: handlePageChange
            }}
            loading={fetchingData}
          />
        </div>
      )
    }
  ];

  return (
    <PageTemplate>
      <div className="RecentContributionsPage">
        <h1 className={pageTitleWithSubtitleClassName}>{t('pageNames:recentContributions')}</h1>
        <div className={pageSubtitleClassName}>{t('pageSubtitle')}</div>
        <Tabs
          type="line"
          size="middle"
          className="pt-[50px]"
          items={tabsItems}
          activeKey={tab}
          onChange={handleTabChange}
        />
      </div>
    </PageTemplate>
  );
}

export default RecentContributions;

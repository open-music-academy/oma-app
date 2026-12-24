import { DataTable } from '../data-table.tsx';
import { Tabs } from '../tabs.tsx';
import routes from '../../utils/routes.js';
import TagsExpander from '../tags-expander.jsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import React, { useEffect, useState } from 'react';
import { useRequest } from '../request-context.js';
import IconFile from '../icons/general/file-icon.jsx';
import { IconBuildingBank } from '../icons/icons.tsx';
import ResourceTypeCell from '../resource-type-cell.jsx';
import ResourceTitleCell from '../resource-title-cell.jsx';
import DocumentBadgesCell from '../document-bagdes-cell.jsx';
import { SEARCH_RESOURCE_TYPE } from '../../domain/constants.js';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import RecentContributionsApiClient from '../../api-clients/recent-contributions-api-client.js';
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

const determineTab = query => Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

const getSanitizedQueryFromRequest = request => {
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

  const [documents, setDocuments] = useState([]);
  const [fetchingData, setFetchingData] = useState(false);
  const [mediaLibraryItems, setMediaLibraryItems] = useState([]);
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

  const handleTabChange = newTab => {
    setPagination({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    setTab(newTab);
  };

  const handlePageChange = (page, pageSize) => {
    setPagination({ page, pageSize });
  };

  const renderDocumentType = () => <ResourceTypeCell searchResourceType={SEARCH_RESOURCE_TYPE.document} />;

  const renderDocumentTitle = docRow => (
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

  const renderDocumentBadges = docRow => <DocumentBadgesCell publicContext={docRow.publicContext} />;

  const renderMediaLibraryItemType = mediaLibraryItemRow => (
    <ResourceTypeCell searchResourceType={mediaLibraryItemRow.resourceType} />
  );

  const renderMediaLibraryItemName = mediaLibraryItemRow => {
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

  const renderTagsOrLicenses = tagsOrLicenses => <TagsExpander tags={tagsOrLicenses} />;

  const typeColumn = renderType => ({
    id: 'type',
    header: t('common:type'),
    cell: ({ row }) => renderType(row.original),
    meta: { width: '60px' }
  });

  const tagsOrLicensesColumn = (key, headerKey, meta) => ({
    id: key,
    header: t(headerKey),
    cell: ({ row }) => renderTagsOrLicenses(row.original[key]),
    meta
  });

  const documentTableColumns = [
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

  const mediaLibraryItemsTableColumns = [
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

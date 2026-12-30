import { firstBy } from 'thenby';
import { TAB } from './constants.js';
import deepEqual from 'fast-deep-equal';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import type { DataTableColumn } from '../data-table.tsx';
import { useTranslation } from 'react-i18next';
import { IconTableDown } from '../icons/icons.tsx';
import { usePaging } from '../../ui/paging-hooks.js';
import { useService } from '../container-context.js';
import SortingSelector from '../sorting-selector.jsx';
import { objectsToCsv } from '../../utils/csv-utils.ts';
import HttpClient from '../../api-clients/http-client.ts';
import { SORTING_DIRECTION } from '../../domain/constants.ts';
import { DateRangeField } from '../date-range-field.tsx';
import { DataTable } from '../data-table.tsx';
import { Spin } from '../spin.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import { useNumberFormat } from '../locale-context.jsx';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import StatisticsApiClient from '../../api-clients/statistics-api-client.js';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.js';
import { createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.js';
import {
  createDateFilter,
  createTextFilter as jsCreateTextFilter,
  useFiltering,
  useFilteringConfiguration
} from '../../ui/filtering-hooks.js';
import { tableWithPaginationClassName } from '../utility-classes.ts';

// JavaScript modules whose inferred types are too narrow (their optional arguments)
const createTextFilter = jsCreateTextFilter as unknown as <TItem>(
  name: string,
  filterFunc?: ((item: TItem, filterValue: string) => boolean) | null,
  options?: {
    defaultValue?: string;
    prepareFilterValue?: (filterValue: string) => string;
    skipFilterIf?: (filterValue: string) => boolean;
  }
) => ReturnType<typeof jsCreateTextFilter>;
const getDocUrl = routes.getDocUrl as unknown as (args: { id: string; slug: string }) => string;

type UserContribution = {
  userId: string;
  userDisplayName: string;
  documentsCreatedCount: number;
  documentsContributedToCount: number;
  ownDocumentsContributedToCount: number;
  otherDocumentsContributedToCount: number;
};

type CountKey = Exclude<keyof UserContribution, 'userId' | 'userDisplayName'>;

type Totals = Record<CountKey, number>;

type ContributedDocument = { _id: string; slug: string; title: string };

type ContributionsDetails = {
  isLoading: boolean;
  hasError: boolean;
  contributions: {
    documentsCreated: string[];
    ownDocumentsContributedTo: string[];
    otherDocumentsContributedTo: string[];
  } | null;
};

const byCount = (key: CountKey) => (direction: 'asc' | 'desc') =>
  firstBy((item: UserContribution) => item[key], { direction });

const textFilter = createTextFilter(
  'text',
  (item: UserContribution, filterValue: string) => {
    return item.userDisplayName.toLowerCase().includes(filterValue);
  },
  {
    prepareFilterValue: (filterValue: string) => filterValue.toLowerCase(),
    skipFilterIf: (filterValue: string) => !filterValue
  }
);
const contributedFromFilter = createDateFilter('contributedFrom');
const contributedUntilFilter = createDateFilter('contributedUntil');

const filteringParams = {
  filters: [textFilter, contributedFromFilter, contributedUntilFilter]
};

const querySorter = createSorter('user', 'userNameColumnHeader', 'sortedByUserName', (direction: 'asc' | 'desc') =>
  firstBy((item: UserContribution) => item.userDisplayName, { direction, ignoreCase: true })
);
const documentsCreatedSorter = createSorter(
  'documentsCreated',
  'createdDocumentsCountColumnHeader',
  'sortedByCreatedDocuments',
  byCount('documentsCreatedCount')
);
const documentsContributedToSorter = createSorter(
  'documentsContributedTo',
  'editedDocumentsCountColumnHeader',
  'sortedByEditedDocuments',
  byCount('documentsContributedToCount')
);
const ownDocumentsContributedToSorter = createSorter(
  'ownDocumentsContributedTo',
  'ownEditedDocumentsCountSortingHeader',
  'sortedByOwnEditedDocuments',
  byCount('ownDocumentsContributedToCount')
);
const otherDocumentsContributedToSorter = createSorter(
  'otherDocumentsContributedTo',
  'otherEditedDocumentsCountSortingHeader',
  'sortedByOtherEditedDocuments',
  byCount('otherDocumentsContributedToCount')
);

const sortingParams = {
  sorters: [
    querySorter,
    documentsCreatedSorter,
    documentsContributedToSorter,
    ownDocumentsContributedToSorter,
    otherDocumentsContributedToSorter
  ],
  defaultSorting: [['documentsContributedTo', SORTING_DIRECTION.desc]]
};

function StatisticsUserContributionsTab() {
  const formatNumber = useNumberFormat();
  const httpClient = useService(HttpClient);
  const { t } = useTranslation('statisticsUserContributionsTab');
  const statisticsApiClient = useSessionAwareApiClient(StatisticsApiClient);
  const [isFetchingItems, setIsFetchingItems] = useDebouncedFetchingState(true);

  const initialQuery = useInitialQuery(query => (query.tab === TAB.userContributions ? query : {}));

  const { filteringConfiguration } = useFilteringConfiguration(filteringParams.filters);

  const { sortingConfiguration, sortingSelectorOptions } = useSortingConfiguration(
    sortingParams.sorters,
    sortingParams.defaultSorting,
    t
  );

  const {
    filtering,
    getTextFilterValue,
    getDateFilterValuesAsMilliseconds,
    getDateRangeFilterValues,
    handleTextFilterChange,
    handleDateRangeFilterChange,
    filterItems
  } = useFiltering(initialQuery, filteringConfiguration);
  const { sorting, handleSortingSelectorChange, sortItems } = useSorting(initialQuery, sortingConfiguration);
  const { paging, handlePageChange, adjustPagingToItems } = usePaging(initialQuery);

  const [totals, setTotals] = useState<Totals | null>(null);
  const [allItems, setAllItems] = useState<UserContribution[]>([]);
  const [documentsMap, setDocumentsMap] = useState<Record<string, ContributedDocument>>({});
  const [displayedItems, setDisplayedItems] = useState<UserContribution[]>([]);
  const [userContributionsDetailsMap, setUserContributionsDetailsMap] = useState<Record<string, ContributionsDetails>>(
    {}
  );

  const [serverSideFilters, setServerSideFilters] = useState(
    getDateFilterValuesAsMilliseconds(['contributedFrom', 'contributedUntil'])
  );

  const fetchItems = useCallback(async () => {
    try {
      setIsFetchingItems(true);
      const apiClientResponse = await statisticsApiClient.getUserContributions({ ...serverSideFilters });

      const userContributions: UserContribution[] = apiClientResponse.userContributions;

      for (const userContribution of userContributions) {
        userContribution.documentsContributedToCount =
          userContribution.ownDocumentsContributedToCount + userContribution.otherDocumentsContributedToCount;
      }

      setAllItems(userContributions);
      setUserContributionsDetailsMap({});
    } finally {
      setIsFetchingItems(false);
    }
  }, [serverSideFilters, setIsFetchingItems, statisticsApiClient]);

  const fetchUserContributionsDetails = useCallback(
    async (userId: string) => {
      setUserContributionsDetailsMap(oldValue => ({
        ...oldValue,
        [userId]: { isLoading: true, hasError: false, contributions: null }
      }));
      try {
        const apiClientResponse = await statisticsApiClient.getUserContributionsDetails({
          userId,
          ...serverSideFilters
        });
        const { contributions, documents } = apiClientResponse;
        setUserContributionsDetailsMap(oldValue => ({
          ...oldValue,
          [userId]: { isLoading: false, hasError: false, contributions }
        }));
        setDocumentsMap(oldValue => ({
          ...oldValue,
          ...Object.fromEntries((documents as ContributedDocument[]).map(doc => [doc._id, doc]))
        }));
      } catch {
        setUserContributionsDetailsMap(oldValue => ({
          ...oldValue,
          [userId]: { isLoading: false, hasError: true, contributions: null }
        }));
      }
    },
    [serverSideFilters, statisticsApiClient]
  );

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [paging]);

  useEffect(() => {
    history.replaceState(
      null,
      '',
      routes.getStatisticsUrl(TAB.userContributions, {
        ...filtering.query,
        ...sorting.query,
        ...paging.query
      })
    );
  }, [filtering, sorting, paging]);

  useEffect(() => {
    if (isFetchingItems) {
      return;
    }

    setServerSideFilters(oldRange => {
      const newRange = getDateFilterValuesAsMilliseconds(['contributedFrom', 'contributedUntil']);
      return deepEqual(oldRange, newRange) ? oldRange : newRange;
    });

    const newDisplayedItems: UserContribution[] = sortItems(filterItems(allItems));

    const newTotals: Totals = {
      documentsCreatedCount: 0,
      documentsContributedToCount: 0,
      ownDocumentsContributedToCount: 0,
      otherDocumentsContributedToCount: 0
    };

    for (const item of newDisplayedItems) {
      newTotals.documentsCreatedCount += item.documentsCreatedCount;
      newTotals.documentsContributedToCount += item.documentsContributedToCount;
      newTotals.ownDocumentsContributedToCount += item.ownDocumentsContributedToCount;
      newTotals.otherDocumentsContributedToCount += item.otherDocumentsContributedToCount;
    }

    setTotals(newTotals);
    setDisplayedItems(newDisplayedItems);
    adjustPagingToItems(newDisplayedItems);
  }, [isFetchingItems, allItems, getDateFilterValuesAsMilliseconds, filterItems, sortItems, adjustPagingToItems]);

  const handleExportToCsvButtonClick = async () => {
    const rowPropsToIncludeInCsv = [
      'userDisplayName',
      'documentsContributedToCount',
      'ownDocumentsContributedToCount',
      'otherDocumentsContributedToCount',
      'documentsCreatedCount'
    ] as const;
    const csv = objectsToCsv(displayedItems, rowPropsToIncludeInCsv);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    await httpClient.download(url, 'user-contributions.csv');
    URL.revokeObjectURL(url);
  };

  const determineDisabledDate = (date: Date) => {
    return date > new Date();
  };

  const renderColumnTitleWithCountSubtitle = ({
    title,
    count = 0,
    distinct = false
  }: {
    title: string;
    count?: number;
    distinct?: boolean;
  }) => {
    return (
      <div className="leading-narrow-em">
        <div>{title}</div>
        <div className="text-(length:--oma-font-size-xs) text-foreground-secondary">
          ({distinct ? t('distinctCount', { count: formatNumber(count) }) : formatNumber(count)})
        </div>
      </div>
    );
  };

  const renderDocumentLink = (documentId: string) => {
    const doc = documentsMap[documentId];
    return <a href={getDocUrl({ id: doc._id, slug: doc.slug })}>{doc.title}</a>;
  };

  const renderDocumentList = (documentIds: string[], header: string) => {
    if (!documentIds.length) {
      return null;
    }

    return (
      <Fragment>
        <div className="mb-[5px] font-bold not-first:mt-5">{header}:</div>
        <ul className="m-0 list-none p-0">
          {documentIds.map(documentId => (
            <li key={documentId}>{renderDocumentLink(documentId)}</li>
          ))}
        </ul>
      </Fragment>
    );
  };

  const renderExpandedRow = ({ userId }: UserContribution) => {
    const entry = userContributionsDetailsMap[userId];
    if (!entry) {
      setTimeout(() => fetchUserContributionsDetails(userId), 0);
    }

    if (!entry || entry.isLoading) {
      return (
        <div className="grid justify-center px-0 py-[100px]">
          <Spin />
        </div>
      );
    }

    if (entry.hasError || !entry.contributions) {
      return (
        <div className="grid justify-center px-0 py-[15px] font-bold text-destructive">
          {t('tagDetailsErrorMessage')}
        </div>
      );
    }

    return (
      <div className="text-(length:--oma-font-size-sm)">
        {renderDocumentList(entry.contributions.documentsCreated, t('createdDocumentsCountColumnHeader'))}
        {renderDocumentList(entry.contributions.ownDocumentsContributedTo, t('ownEditedDocumentsCountSortingHeader'))}
        {renderDocumentList(
          entry.contributions.otherDocumentsContributedTo,
          t('otherEditedDocumentsCountSortingHeader')
        )}
      </div>
    );
  };

  const renderUser = (item: UserContribution) => {
    const userProfileUrl = routes.getUserProfileUrl(item.userId);
    return (
      <a href={userProfileUrl} className="line-clamp-1 no-underline">
        {item.userDisplayName}
      </a>
    );
  };

  const renderCountColumn = (
    key: CountKey,
    columnHeaderKey: string,
    totalKey: CountKey,
    distinct: boolean
  ): DataTableColumn<UserContribution> => ({
    id: key,
    header: () =>
      renderColumnTitleWithCountSubtitle({ title: t(columnHeaderKey), count: totals?.[totalKey], distinct }),
    cell: ({ row }) => formatNumber(row.original[key]),
    meta: { align: 'center', width: '140px' }
  });

  const tableColumns: DataTableColumn<UserContribution>[] = [
    { id: 'userName', header: t('userNameColumnHeader'), cell: ({ row }) => renderUser(row.original) },
    renderCountColumn('documentsCreatedCount', 'createdDocumentsCountColumnHeader', 'documentsCreatedCount', false),
    renderCountColumn(
      'documentsContributedToCount',
      'editedDocumentsCountColumnHeader',
      'documentsContributedToCount',
      true
    ),
    {
      id: 'editedDocumentsCategorizedCount',
      header: t('editedDocumentsCategorizedCountColumnHeader'),
      meta: { minScreen: 'md' },
      columns: [
        renderCountColumn(
          'ownDocumentsContributedToCount',
          'ownEditedDocumentsCountColumnHeader',
          'ownDocumentsContributedToCount',
          true
        ),
        renderCountColumn(
          'otherDocumentsContributedToCount',
          'otherEditedDocumentsCountColumnHeader',
          'otherDocumentsContributedToCount',
          true
        )
      ]
    }
  ];

  return (
    <div>
      <div className="mb-[40px] grid grid-cols-[2fr_1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(3,auto)]">
        <FilterInput
          disabled={isFetchingItems}
          value={getTextFilterValue('text')}
          placeholder={t('userNamePlaceholder')}
          className="w-full min-w-[150px]"
          onChange={event => handleTextFilterChange('text', event.target.value)}
        />
        <DateRangeField
          allowClear
          disabled={isFetchingItems}
          disabledDate={determineDisabledDate}
          className="min-w-[320px]"
          placeholder={[t('common:fromDate'), t('common:untilDate')]}
          value={getDateRangeFilterValues(['contributedFrom', 'contributedUntil']) as [Date | null, Date | null]}
          onChange={newValues => handleDateRangeFilterChange(['contributedFrom', 'contributedUntil'], newValues)}
        />
        <div className="grid [justify-content:end]">
          <SortingSelector
            size="large"
            options={sortingSelectorOptions}
            sorting={sorting.sortingSelectorSorting}
            onChange={handleSortingSelectorChange}
          />
        </div>
      </div>
      <div className="mb-2.5 text-right">
        <Tooltip title={t('exportAsCsv')}>
          <Button variant="outline" disabled={isFetchingItems} onClick={handleExportToCsvButtonClick} size="icon">
            <IconTableDown />
          </Button>
        </Tooltip>
      </div>
      <DataTable
        getRowId={item => item.userId}
        columns={tableColumns}
        loading={isFetchingItems}
        data={displayedItems}
        className={tableWithPaginationClassName}
        pagination={{ page: paging.values.page, pageSize: paging.values.pageSize, onChange: handlePageChange }}
        renderExpandedRow={renderExpandedRow}
      />
    </div>
  );
}

export default StatisticsUserContributionsTab;

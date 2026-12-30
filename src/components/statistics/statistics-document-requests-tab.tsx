import { firstBy } from 'thenby';
import { TAB } from './constants.js';
import deepEqual from 'fast-deep-equal';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import type { DataTableColumn, DataTableColumnMeta } from '../data-table.tsx';
import { useTranslation } from 'react-i18next';
import { IconTableDown } from '../icons/icons.tsx';
import { usePaging } from '../../ui/paging-hooks.ts';
import { useService } from '../container-context.js';
import { objectsToCsv } from '../../utils/csv-utils.ts';
import DaysOfWeekSelect from '../days-of-week-select.tsx';
import HttpClient from '../../api-clients/http-client.ts';
import { DateRangeField } from '../date-range-field.tsx';
import { DataTable } from '../data-table.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import MultiSortingSelector from '../multi-sorting-selector.jsx';
import React, { useCallback, useEffect, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { useNumberFormat } from '../locale-context.jsx';
import { DAY_OF_WEEK, SORTING_DIRECTION } from '../../domain/constants.ts';
import StatisticsApiClient from '../../api-clients/statistics-api-client.ts';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.ts';
import { createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.ts';
import {
  createDateFilter,
  createTextFilter as jsCreateTextFilter,
  useFiltering,
  useFilteringConfiguration
} from '../../ui/filtering-hooks.ts';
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

type DocumentRequestCounter = {
  documentId: string;
  documentTitle: string;
  documentSlug: string;
  totalCount: number;
  readCount: number;
  writeCount: number;
  anonymousCount: number;
  loggedInCount: number;
};

type CountKey = 'totalCount' | 'readCount' | 'writeCount' | 'anonymousCount' | 'loggedInCount';

type Totals = Record<CountKey, number>;

const byCount = (key: CountKey) => (direction: 'asc' | 'desc') =>
  firstBy((item: DocumentRequestCounter) => item[key], { direction });

const textFilter = createTextFilter(
  'text',
  (item: DocumentRequestCounter, filterValue: string) => {
    return item.documentTitle.toLowerCase().includes(filterValue);
  },
  {
    prepareFilterValue: (filterValue: string) => filterValue.toLowerCase(),
    skipFilterIf: (filterValue: string) => !filterValue
  }
);
const registeredFromFilter = createDateFilter('registeredFrom');
const registeredUntilFilter = createDateFilter('registeredUntil');
const daysOfWeekFilter = createTextFilter('daysOfWeek', null, { defaultValue: Object.values(DAY_OF_WEEK).join('') });

const filteringParams = {
  filters: [textFilter, registeredFromFilter, registeredUntilFilter, daysOfWeekFilter]
};

const totalCountSorter = createSorter(
  'totalCount',
  'totalCountColumnHeader',
  'sortedByTotalCount',
  byCount('totalCount')
);
const readCountSorter = createSorter('readCount', 'readCountColumnHeader', 'sortedByReadCount', byCount('readCount'));
const writeCountSorter = createSorter(
  'writeCount',
  'writeCountColumnHeader',
  'sortedByWriteCount',
  byCount('writeCount')
);
const anonymousCountSorter = createSorter(
  'anonymousCount',
  'anonymousCountColumnHeader',
  'sortedByAnonymousCount',
  byCount('anonymousCount')
);
const loggedInCountSorter = createSorter(
  'loggedInCount',
  'loggedInCountColumnHeader',
  'sortedByLoggedInCount',
  byCount('loggedInCount')
);

const sortingParams = {
  sorters: [totalCountSorter, readCountSorter, writeCountSorter, anonymousCountSorter, loggedInCountSorter],
  defaultSorting: [['totalCount', SORTING_DIRECTION.desc]]
};

function StatisticsDocumentRequestsTab() {
  const formatNumber = useNumberFormat();
  const httpClient = useService(HttpClient);
  const { t } = useTranslation('statisticsDocumentRequestsTab');
  const statisticsApiClient = useSessionAwareApiClient(StatisticsApiClient);
  const [isFetchingItems, setIsFetchingItems] = useDebouncedFetchingState(true);

  const initialQuery = useInitialQuery(query => (query.tab === TAB.documentRequests ? query : {}));

  const { filteringConfiguration } = useFilteringConfiguration(filteringParams.filters);

  const { sortingConfiguration, sortingSelectorOptions, multiSortingSelectorDefaultSorting } = useSortingConfiguration(
    sortingParams.sorters,
    sortingParams.defaultSorting,
    t,
    true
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
  const { sorting, handleMultiSortingSelectorChange, sortItems } = useSorting(initialQuery, sortingConfiguration);
  const { paging, handlePageChange, adjustPagingToItems } = usePaging(initialQuery);

  const [totals, setTotals] = useState<Partial<Totals>>({});
  const [allItems, setAllItems] = useState<DocumentRequestCounter[]>([]);
  const [displayedItems, setDisplayedItems] = useState<DocumentRequestCounter[]>([]);

  const [serverSideFilters, setServerSideFilters] = useState({
    ...getDateFilterValuesAsMilliseconds(['registeredFrom', 'registeredUntil']),
    daysOfWeek: getTextFilterValue('daysOfWeek') || null
  });

  const fetchItems = useCallback(async () => {
    try {
      setIsFetchingItems(true);
      const apiClientResponse = await statisticsApiClient.getStatisticsDocumentRequests({ ...serverSideFilters });
      setAllItems(apiClientResponse.documentRequestCounters);
    } finally {
      setIsFetchingItems(false);
    }
  }, [serverSideFilters, setIsFetchingItems, statisticsApiClient]);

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
      routes.getStatisticsUrl(TAB.documentRequests, {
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
      const newRange = {
        ...getDateFilterValuesAsMilliseconds(['registeredFrom', 'registeredUntil']),
        daysOfWeek: getTextFilterValue('daysOfWeek')
      };
      return deepEqual(oldRange, newRange) ? oldRange : newRange;
    });

    const newDisplayedItems: DocumentRequestCounter[] = sortItems(filterItems(allItems));

    const newTotals: Totals = {
      totalCount: 0,
      readCount: 0,
      writeCount: 0,
      anonymousCount: 0,
      loggedInCount: 0
    };

    for (const item of newDisplayedItems) {
      newTotals.totalCount += item.totalCount;
      newTotals.readCount += item.readCount;
      newTotals.writeCount += item.writeCount;
      newTotals.anonymousCount += item.anonymousCount;
      newTotals.loggedInCount += item.loggedInCount;
    }

    setTotals(newTotals);
    setDisplayedItems(newDisplayedItems);
    adjustPagingToItems(newDisplayedItems);
  }, [
    isFetchingItems,
    allItems,
    getDateFilterValuesAsMilliseconds,
    getTextFilterValue,
    filterItems,
    sortItems,
    adjustPagingToItems
  ]);

  const handleExportToCsvButtonClick = async () => {
    const rowPropsToIncludeInCsv = [
      'documentId',
      'documentTitle',
      'totalCount',
      'readCount',
      'writeCount',
      'anonymousCount',
      'loggedInCount'
    ] as const;
    const csv = objectsToCsv(displayedItems, rowPropsToIncludeInCsv);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    await httpClient.download(url, 'document-requests.csv');
    URL.revokeObjectURL(url);
  };

  const determineDisabledDate = (date: Date) => {
    return date > new Date();
  };

  const renderColumnTitleWithCountSubtitle = ({ title, count = 0 }: { title: string; count?: number }) => {
    return (
      <div className="leading-narrow-em">
        <div>{title}</div>
        <div className="text-(length:--oma-font-size-xs) text-foreground-secondary">({formatNumber(count)})</div>
      </div>
    );
  };

  const renderDocument = (item: DocumentRequestCounter) => {
    const documentUrl = getDocUrl({ id: item.documentId, slug: item.documentSlug });
    return (
      <a href={documentUrl} className="line-clamp-1 no-underline">
        {item.documentTitle}
      </a>
    );
  };

  const renderCountColumn = (
    key: CountKey,
    columnHeaderKey: string,
    minScreen?: DataTableColumnMeta['minScreen']
  ): DataTableColumn<DocumentRequestCounter> => ({
    id: key,
    header: () => renderColumnTitleWithCountSubtitle({ title: t(columnHeaderKey), count: totals?.[key] }),
    cell: ({ row }) => formatNumber(row.original[key]),
    meta: { align: 'center', width: '100px', minScreen }
  });

  const tableColumns: DataTableColumn<DocumentRequestCounter>[] = [
    {
      id: 'document',
      header: t('common:document'),
      cell: ({ row }) => renderDocument(row.original)
    },
    renderCountColumn('totalCount', 'totalCountColumnHeader'),
    {
      id: 'requests',
      header: t('requestColumnHeader'),
      meta: { minScreen: 'sm' },
      columns: [
        renderCountColumn('readCount', 'readCountColumnHeader'),
        renderCountColumn('writeCount', 'writeCountColumnHeader')
      ]
    },
    {
      id: 'users',
      header: t('userColumnHeader'),
      meta: { minScreen: 'md' },
      columns: [
        renderCountColumn('anonymousCount', 'anonymousCountColumnHeader'),
        renderCountColumn('loggedInCount', 'loggedInCountColumnHeader')
      ]
    }
  ];

  return (
    <div>
      <div className="mb-10 grid grid-cols-[repeat(3,1fr)] grid-rows-[auto_1fr] [align-items:start] gap-x-10 gap-y-5 [grid-template-areas:'text_text_sorting'_'registerDate_daysOfWeek_sorting'] tablet:grid-cols-[repeat(2,1fr)] tablet:grid-rows-[auto_auto_1fr] tablet:[grid-template-areas:'text_sorting'_'registerDate_sorting'_'daysOfWeek_sorting'] phone:grid-cols-[1fr] phone:grid-rows-[repeat(4,auto)] phone:gap-x-0 phone:[grid-template-areas:'text'_'registerDate'_'daysOfWeek'_'sorting']">
        <FilterInput
          disabled={isFetchingItems}
          value={getTextFilterValue('text')}
          placeholder={t('titlePlaceholder')}
          className="[grid-area:text]"
          onChange={event => handleTextFilterChange('text', event.target.value)}
        />
        <DateRangeField
          allowClear
          disabled={isFetchingItems}
          disabledDate={determineDisabledDate}
          className="[grid-area:registerDate]"
          placeholder={[t('common:fromDate'), t('common:untilDate')]}
          value={getDateRangeFilterValues(['registeredFrom', 'registeredUntil']) as [Date | null, Date | null]}
          onChange={newValues => handleDateRangeFilterChange(['registeredFrom', 'registeredUntil'], newValues)}
        />
        <div className="[grid-area:daysOfWeek]">
          <DaysOfWeekSelect
            disabled={isFetchingItems}
            value={getTextFilterValue('daysOfWeek')}
            onChange={newValue => handleTextFilterChange('daysOfWeek', newValue)}
          />
        </div>
        <div className="grid [justify-content:end] [grid-area:sorting]">
          <MultiSortingSelector
            size="large"
            options={sortingSelectorOptions}
            sortings={sorting.multiSortingSelectorSorting}
            defaultSorting={multiSortingSelectorDefaultSorting}
            onChange={handleMultiSortingSelectorChange}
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
        getRowId={item => item.documentId}
        columns={tableColumns}
        loading={isFetchingItems}
        data={displayedItems}
        className={tableWithPaginationClassName}
        pagination={{ page: paging.values.page, pageSize: paging.values.pageSize, onChange: handlePageChange }}
      />
    </div>
  );
}

export default StatisticsDocumentRequestsTab;

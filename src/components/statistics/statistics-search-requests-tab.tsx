import type StatisticsService from '../../services/statistics-service.ts';
import type { Mapped } from '../../services/client-data-mapping-service.ts';
import { firstBy as by } from 'thenby';
import { TAB } from './constants.ts';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import { useTranslation } from 'react-i18next';
import { IconTableDown } from '../icons/icons.tsx';
import { usePaging } from '../../ui/paging-hooks.ts';
import { useService } from '../container-context.ts';
import SortingSelector from '../sorting-selector.tsx';
import { objectsToCsv } from '../../utils/csv-utils.ts';
import HttpClient from '../../api-clients/http-client.ts';
import { SORTING_DIRECTION } from '../../domain/constants.ts';
import { DateRangeField } from '../date-range-field.tsx';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Tag } from '../tag.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { tokenizeForSearch } from '../../utils/string-utils.ts';
import React, { useCallback, useEffect, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { useDateFormat, useNumberFormat } from '../locale-context.tsx';
import StatisticsApiClient from '../../api-clients/statistics-api-client.ts';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.ts';
import { type SortingValues, createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.ts';
import {
  createDateFilter,
  createTextFilter,
  useFiltering,
  useFilteringConfiguration
} from '../../ui/filtering-hooks.ts';
import { tableWithPaginationClassName } from '../utility-classes.ts';

type SearchRequest = Omit<Mapped<Awaited<ReturnType<StatisticsService['getSearchRequests']>>[number]>, '_id'> & {
  _id: string;
  totalMatchCount: number;
};

type CountKey = 'totalMatchCount' | 'documentMatchCount' | 'mediaLibraryItemMatchCount';

type Totals = Record<CountKey, number>;

const textFilter = createTextFilter(
  'text',
  (item, filterValue) => {
    return item.query.toLowerCase().includes(filterValue);
  },
  { prepareFilterValue: filterValue => filterValue.toLowerCase(), skipFilterIf: filterValue => !filterValue }
);
const registeredFromFilter = createDateFilter(
  'registeredFrom',
  (item, filterValue) => new Date(item.registeredOn) >= filterValue
);
const registeredUntilFilter = createDateFilter(
  'registeredUntil',
  (item, filterValue) => new Date(item.registeredOn) <= filterValue
);

const filteringParams = {
  filters: [textFilter, registeredFromFilter, registeredUntilFilter]
};

const querySorter = createSorter('query', 'query', 'sortedByQuery', direction =>
  by((item: SearchRequest) => item.query, { direction, ignoreCase: true })
);
const registeredOnSorter = createSorter('registeredOn', 'registeredOn', 'sortedByRegisteredOn', direction =>
  by((item: SearchRequest) => item.registeredOn, { direction })
);
const totalMatchCountSorter = createSorter('totalMatchCount', 'totalMatchCount', 'sortedByTotalMatchCount', direction =>
  by((item: SearchRequest) => item.totalMatchCount, { direction })
);
const documentMatchCountSorter = createSorter(
  'documentMatchCount',
  'documentMatchCount',
  'sortedByDocumentMatchCount',
  direction => by((item: SearchRequest) => item.documentMatchCount, { direction })
);
const mediaLibraryItemMatchCountSorter = createSorter(
  'mediaLibraryItemMatchCount',
  'mediaLibraryItemMatchCount',
  'sortedByMediaLibraryItemMatchCount',
  direction => by((item: SearchRequest) => item.mediaLibraryItemMatchCount, { direction })
);

const sortingParams: { sorters: ReturnType<typeof createSorter<SearchRequest>>[]; defaultSorting: SortingValues } = {
  sorters: [
    querySorter,
    registeredOnSorter,
    totalMatchCountSorter,
    documentMatchCountSorter,
    mediaLibraryItemMatchCountSorter
  ],
  defaultSorting: [['registeredOn', SORTING_DIRECTION.desc]]
};

function StatisticsSearchRequestsTab() {
  const formatNumber = useNumberFormat();
  const httpClient = useService(HttpClient);
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('statisticsSearchRequestsTab');
  const statisticsApiClient = useSessionAwareApiClient(StatisticsApiClient);
  const [isFetchingItems, setIsFetchingItems] = useDebouncedFetchingState(true);

  const initialQuery = useInitialQuery(query => (query.tab === TAB.searchRequests ? query : {}));

  const { filteringConfiguration } = useFilteringConfiguration(filteringParams.filters);

  const { sortingConfiguration, sortingSelectorOptions } = useSortingConfiguration(
    sortingParams.sorters,
    sortingParams.defaultSorting,
    t
  );

  const {
    filtering,
    getTextFilterValue,
    getDateRangeFilterValues,
    handleTextFilterChange,
    handleDateRangeFilterChange,
    filterItems
  } = useFiltering(initialQuery, filteringConfiguration);
  const { sorting, handleSortingSelectorChange, sortItems } = useSorting(initialQuery, sortingConfiguration);
  const { paging, handlePageChange, adjustPagingToItems } = usePaging(initialQuery);

  const [totals, setTotals] = useState<Totals | null>(null);
  const [allItems, setAllItems] = useState<SearchRequest[]>([]);
  const [displayedItems, setDisplayedItems] = useState<SearchRequest[]>([]);

  const fetchItems = useCallback(async () => {
    try {
      setIsFetchingItems(true);
      const apiClientResponse = await statisticsApiClient.getSearchRequests();

      const { searchRequests } = apiClientResponse;

      for (const searchRequest of searchRequests) {
        searchRequest.totalMatchCount = searchRequest.documentMatchCount + searchRequest.mediaLibraryItemMatchCount;
      }

      setAllItems(searchRequests);
    } finally {
      setIsFetchingItems(false);
    }
  }, [setIsFetchingItems, statisticsApiClient]);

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
      routes.getStatisticsUrl(TAB.searchRequests, {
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

    const newDisplayedItems = sortItems(filterItems(allItems));

    const newTotals = {
      totalMatchCount: 0,
      documentMatchCount: 0,
      mediaLibraryItemMatchCount: 0
    };

    for (const item of newDisplayedItems) {
      newTotals.totalMatchCount += item.totalMatchCount;
      newTotals.documentMatchCount += item.documentMatchCount;
      newTotals.mediaLibraryItemMatchCount += item.mediaLibraryItemMatchCount;
    }

    setTotals(newTotals);
    setDisplayedItems(newDisplayedItems);
    adjustPagingToItems(newDisplayedItems);
  }, [isFetchingItems, allItems, filterItems, sortItems, adjustPagingToItems]);

  const handleExportToCsvButtonClick = async () => {
    const itemPropsToIncludeInCsv = [
      'query',
      'registeredOn',
      'totalMatchCount',
      'documentMatchCount',
      'mediaLibraryItemMatchCount'
    ] as const;
    const csv = objectsToCsv(displayedItems, itemPropsToIncludeInCsv);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    await httpClient.download(url, 'user-contributions.csv');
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

  const renderExpandedRow = (row: SearchRequest) => {
    const searchTokens = [...tokenizeForSearch(row.query).allTokens];
    return (
      <div className="text-(length:--oma-font-size-sm)">
        <div className="mb-[5px] font-bold not-first:mt-5">{t('searchTokens')}:</div>
        <div className="m-0 list-none p-0">
          {!searchTokens.length && <i>({t('noSearchTokens')})</i>}
          {!!searchTokens.length
            && searchTokens.map(token => (
              <Tag variant="pill" key={token}>
                {token}
              </Tag>
            ))}
        </div>
      </div>
    );
  };

  const renderQuery = (query: string) => {
    return (
      <span title={query} className="line-clamp-1 [text-decoration:none]">
        {query}
      </span>
    );
  };

  const renderCountColumn = (key: CountKey, columnHeaderKey: string): DataTableColumn<SearchRequest> => ({
    id: key,
    header: () => renderColumnTitleWithCountSubtitle({ title: t(columnHeaderKey), count: totals?.[key] }),
    cell: ({ row }) => formatNumber(row.original[key]),
    meta: { align: 'center', width: '140px' }
  });

  const tableColumns: DataTableColumn<SearchRequest>[] = [
    { id: 'query', header: t('query'), cell: ({ row }) => renderQuery(row.original.query) },
    {
      id: 'registeredOn',
      header: t('registeredOn'),
      cell: ({ row }) => formatDate(row.original.registeredOn),
      meta: { width: '180px' }
    },
    renderCountColumn('totalMatchCount', 'totalMatchCountColumnHeader'),
    {
      id: 'categorizedMatchCount',
      header: t('categorizedMatchCountColumnHeader'),
      meta: { minScreen: 'sm' },
      columns: [
        renderCountColumn('documentMatchCount', 'documentMatchCountColumnHeader'),
        renderCountColumn('mediaLibraryItemMatchCount', 'mediaLibraryItemMatchCountColumnHeader')
      ]
    }
  ];

  return (
    <div className="StatisticsSearchRequestsTab">
      <div className="mb-[40px] grid grid-cols-[2fr_1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(3,auto)]">
        <FilterInput
          disabled={isFetchingItems}
          value={getTextFilterValue('text')}
          placeholder={t('textFilterPlaceholder')}
          className="w-full"
          onChange={event => handleTextFilterChange('text', event.target.value)}
        />
        <DateRangeField
          allowClear
          disabled={isFetchingItems}
          disabledDate={determineDisabledDate}
          className="min-w-[320px]"
          placeholder={[t('common:fromDate'), t('common:untilDate')]}
          value={getDateRangeFilterValues(['registeredFrom', 'registeredUntil'])}
          onChange={newValues => handleDateRangeFilterChange(['registeredFrom', 'registeredUntil'], newValues)}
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
        getRowId={item => item._id}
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

export default StatisticsSearchRequestsTab;

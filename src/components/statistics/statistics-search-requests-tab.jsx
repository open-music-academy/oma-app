import by from 'thenby';
import { TAB } from './constants.js';
import routes from '../../utils/routes.js';
import FilterInput from '../filter-input.jsx';
import { useTranslation } from 'react-i18next';
import { TableExportIcon } from '../icons/icons.tsx';
import { usePaging } from '../../ui/paging-hooks.js';
import { useService } from '../container-context.js';
import SortingSelector from '../sorting-selector.jsx';
import { objectsToCsv } from '../../utils/csv-utils.js';
import HttpClient from '../../api-clients/http-client.ts';
import { SORTING_DIRECTION } from '../../domain/constants.js';
import { DateRangeField } from '../date-range-field.tsx';
import { DataTable } from '../data-table.tsx';
import { Tag } from '../tag.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { tokenizeForSearch } from '../../utils/string-utils.js';
import React, { useCallback, useEffect, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import { useDateFormat, useNumberFormat } from '../locale-context.jsx';
import StatisticsApiClient from '../../api-clients/statistics-api-client.js';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.js';
import { createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.js';
import {
  createDateFilter,
  createTextFilter,
  useFiltering,
  useFilteringConfiguration
} from '../../ui/filtering-hooks.js';
import { tableWithPaginationClassName } from '../utility-classes.ts';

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
  by(item => item.query, { direction, ignoreCase: true })
);
const registeredOnSorter = createSorter('registeredOn', 'registeredOn', 'sortedByRegisteredOn', direction =>
  by(item => item.registeredOn, { direction })
);
const totalMatchCountSorter = createSorter('totalMatchCount', 'totalMatchCount', 'sortedByTotalMatchCount', direction =>
  by(item => item.totalMatchCount, { direction })
);
const documentMatchCountSorter = createSorter(
  'documentMatchCount',
  'documentMatchCount',
  'sortedByDocumentMatchCount',
  direction => by(item => item.documentMatchCount, { direction })
);
const mediaLibraryItemMatchCountSorter = createSorter(
  'mediaLibraryItemMatchCount',
  'mediaLibraryItemMatchCount',
  'sortedByMediaLibraryItemMatchCount',
  direction => by(item => item.mediaLibraryItemMatchCount, { direction })
);

const sortingParams = {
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

  const [totals, setTotals] = useState({});
  const [allItems, setAllItems] = useState([]);
  const [displayedItems, setDisplayedItems] = useState([]);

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
    ];
    const csv = objectsToCsv(displayedItems, itemPropsToIncludeInCsv);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    await httpClient.download(url, 'user-contributions.csv');
    URL.revokeObjectURL(url);
  };

  const determineDisabledDate = date => {
    return date > new Date();
  };

  const renderColumnTitleWithCountSubtitle = ({ title, count = 0 }) => {
    return (
      <div className="leading-narrow-em">
        <div>{title}</div>
        <div className="text-(length:--oma-font-size-xs) text-foreground-secondary">({formatNumber(count)})</div>
      </div>
    );
  };

  const renderExpandedRow = row => {
    const searchTokens = [...tokenizeForSearch(row.query).allTokens];
    return (
      <div className="text-(length:--oma-font-size-sm)">
        <div className="mb-[5px] font-bold not-first:mt-5">{t('searchTokens')}:</div>
        <div className="m-0 list-none p-0">
          {!searchTokens.length && <i>({t('noSearchTokens')})</i>}
          {!!searchTokens.length
            && searchTokens.map(token => (
              <Tag className="Tag" key={token}>
                {token}
              </Tag>
            ))}
        </div>
      </div>
    );
  };

  const renderQuery = query => {
    return (
      <span title={query} className="line-clamp-1 [text-decoration:none]">
        {query}
      </span>
    );
  };

  const renderCountColumn = (key, columnHeaderKey) => ({
    id: key,
    header: () => renderColumnTitleWithCountSubtitle({ title: t(columnHeaderKey), count: totals?.[key] }),
    cell: ({ row }) => formatNumber(row.original[key]),
    meta: { align: 'center', width: '140px' }
  });

  const tableColumns = [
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
            <TableExportIcon />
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

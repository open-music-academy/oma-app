import type StatisticsService from '../../services/statistics-service.ts';
import { firstBy as by } from 'thenby';
import { TAB } from './constants.ts';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import { useTranslation } from 'react-i18next';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Tag } from '../tag.tsx';
import { Select } from '../select.tsx';
import { Spin } from '../spin.tsx';
import SortingSelector from '../sorting-selector.tsx';
import { usePaging } from '../../ui/paging-hooks.ts';
import { SORTING_DIRECTION } from '../../domain/constants.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import StatisticsApiClient from '../../api-clients/statistics-api-client.ts';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.ts';
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { type SortingValues, createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.ts';
import { createTextFilter, useFiltering, useFilteringConfiguration } from '../../ui/filtering-hooks.ts';
import { useNumberFormat } from '../locale-context.tsx';
import { tableWithPaginationClassName } from '../utility-classes.ts';

type TagUsage = Awaited<ReturnType<StatisticsService['getTagsWithUsageCounts']>>[number];

type CountKey = 'totalCount' | 'documentCount' | 'mediaLibraryItemCount';

type Totals = Record<CountKey, number>;

type TagDetailsEntry = {
  isLoading: boolean;
  hasError: boolean;
  tagDetails: Awaited<ReturnType<StatisticsService['getTagUsageDetails']>> | null;
};

const TAG_CATEGORY_FILTER = {
  documentsAndMedia: 'documentsAndMedia',
  documentsOnly: 'documentsOnly',
  mediaOnly: 'mediaOnly'
};

const textFilter = createTextFilter(
  'text',
  (item, filterValue) => {
    return item.tag.toLowerCase().includes(filterValue);
  },
  { prepareFilterValue: filterValue => filterValue.toLowerCase(), skipFilterIf: filterValue => !filterValue }
);
const tagCategoryFilter = createTextFilter(
  'tagCategory',
  (item, filterValue) => {
    return (
      (filterValue === TAG_CATEGORY_FILTER.documentsOnly && item.documentCount)
      || (filterValue === TAG_CATEGORY_FILTER.mediaOnly && item.mediaLibraryItemCount)
    );
  },
  {
    defaultValue: TAG_CATEGORY_FILTER.documentsAndMedia,
    skipFilterIf: filterValue => !filterValue || filterValue === TAG_CATEGORY_FILTER.documentsAndMedia
  }
);

const filteringParams = {
  filters: [textFilter, tagCategoryFilter]
};

const tagSorter = createSorter('tag', 'tag', 'sortedByTag', direction =>
  by((item: TagUsage) => item.tag, { direction, ignoreCase: true })
);
const lengthSorter = createSorter('length', 'length', 'sortedByLength', direction =>
  by((item: TagUsage) => item.tag.length, { direction })
);
const totalCountSorter = createSorter('totalCount', 'totalCount', 'sortedByTotalCount', direction =>
  by((item: TagUsage) => item.totalCount, { direction })
);
const documentCountSorter = createSorter('documentCount', 'documentCount', 'sortedByDocumentCount', direction =>
  by((item: TagUsage) => item.documentCount, { direction })
);
const mediaLibraryItemCountSorter = createSorter(
  'mediaLibraryItemCount',
  'mediaLibraryItemCount',
  'sortedByMediaLibraryItemCount',
  direction => by((item: TagUsage) => item.mediaLibraryItemCount, { direction })
);

const sortingParams: { sorters: ReturnType<typeof createSorter<TagUsage>>[]; defaultSorting: SortingValues } = {
  sorters: [tagSorter, lengthSorter, totalCountSorter, documentCountSorter, mediaLibraryItemCountSorter],
  defaultSorting: [['totalCount', SORTING_DIRECTION.desc]]
};

function StatisticsTagsTab() {
  const formatNumber = useNumberFormat();
  const { t } = useTranslation('statisticsTagsTab');
  const statisticsApiClient = useSessionAwareApiClient(StatisticsApiClient);
  const [isFetchingItems, setIsFetchingItems] = useDebouncedFetchingState(true);

  const initialQuery = useInitialQuery(query => (query.tab === TAB.tags ? query : {}));

  const { filteringConfiguration } = useFilteringConfiguration(filteringParams.filters);

  const { sortingConfiguration, sortingSelectorOptions } = useSortingConfiguration(
    sortingParams.sorters,
    sortingParams.defaultSorting,
    t
  );

  const { filtering, getTextFilterValue, handleTextFilterChange, filterItems } = useFiltering(
    initialQuery,
    filteringConfiguration
  );
  const { sorting, handleSortingSelectorChange, sortItems } = useSorting(initialQuery, sortingConfiguration);
  const { paging, handlePageChange, adjustPagingToItems } = usePaging(initialQuery);

  const [totals, setTotals] = useState<Totals | null>(null);
  const [allItems, setAllItems] = useState<TagUsage[]>([]);
  const [tagDetailsMap, setTagDetailsMap] = useState<Record<string, TagDetailsEntry>>({});
  const [displayedItems, setDisplayedItems] = useState<TagUsage[]>([]);

  const fetchItems = useCallback(async () => {
    try {
      setIsFetchingItems(true);
      const apiClientResponse = await statisticsApiClient.getTags();
      setAllItems(apiClientResponse.tags);
    } finally {
      setIsFetchingItems(false);
    }
  }, [setIsFetchingItems, statisticsApiClient]);

  const fetchTagDetails = useCallback(
    async (tag: string) => {
      setTagDetailsMap(oldValue => ({
        ...oldValue,
        [tag]: { isLoading: true, hasError: false, tagDetails: null }
      }));
      try {
        const apiClientResponse = await statisticsApiClient.getTagDetails({ tag });
        setTagDetailsMap(oldValue => ({
          ...oldValue,
          [tag]: { isLoading: false, hasError: false, tagDetails: apiClientResponse.tagDetails }
        }));
      } catch {
        setTagDetailsMap(oldValue => ({
          ...oldValue,
          [tag]: { isLoading: false, hasError: true, tagDetails: null }
        }));
      }
    },
    [statisticsApiClient]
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
      routes.getStatisticsUrl(TAB.tags, {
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
      totalCount: 0,
      documentCount: 0,
      mediaLibraryItemCount: 0
    };

    for (const item of newDisplayedItems) {
      newTotals.totalCount += item.totalCount;
      newTotals.documentCount += item.documentCount;
      newTotals.mediaLibraryItemCount += item.mediaLibraryItemCount;
    }

    setTotals(newTotals);
    setDisplayedItems(newDisplayedItems);
    adjustPagingToItems(newDisplayedItems);
  }, [isFetchingItems, allItems, filterItems, sortItems, adjustPagingToItems]);

  const tagCategoryFilterOptions = useMemo(() => {
    return Object.values(TAG_CATEGORY_FILTER).map(value => ({ value, label: t(`tagCategoryFilter_${value}`) }));
  }, [t]);

  const renderExpandedRow = ({ tag }: TagUsage) => {
    const entry = tagDetailsMap[tag];
    if (!entry) {
      setTimeout(() => fetchTagDetails(tag), 0);
    }

    if (!entry || entry.isLoading) {
      return (
        <div className="grid justify-center px-0 py-[100px]">
          <Spin />
        </div>
      );
    }

    if (entry.hasError) {
      return (
        <div className="grid justify-center px-0 py-[15px] font-bold text-destructive">
          {t('tagDetailsErrorMessage')}
        </div>
      );
    }

    return (
      <div className="text-(length:--oma-font-size-sm)">
        {!!entry.tagDetails!.documents.length && (
          <Fragment>
            <div className="mb-[5px] font-bold not-first:mt-5">{t('documents')}:</div>
            <ul className="m-0 list-none p-0">
              {entry.tagDetails!.documents.map(doc => (
                <li key={doc._id}>
                  <a href={routes.getDocUrl({ id: doc._id, slug: doc.slug })}>{doc.title}</a>
                </li>
              ))}
            </ul>
          </Fragment>
        )}
        {!!entry.tagDetails!.mediaLibraryItems.length && (
          <Fragment>
            <div className="mb-[5px] font-bold not-first:mt-5">{t('mediaLibraryItems')}:</div>
            <ul className="m-0 list-none p-0">
              {entry.tagDetails!.mediaLibraryItems.map(item => (
                <li key={item._id}>
                  <a href={routes.getMediaLibraryItemUrl(item._id)}>{item.name}</a>
                </li>
              ))}
            </ul>
          </Fragment>
        )}
        {!!entry.tagDetails!.companionTags.length && (
          <Fragment>
            <div className="mb-[5px] font-bold not-first:mt-5">{t('companionTags')}:</div>
            <div className="leading-[200%]">
              {entry.tagDetails!.companionTags.map(ctag => (
                <span key={ctag.tag} className="whitespace-nowrap not-last:mr-[15px]">
                  <Tag>{ctag.tag}</Tag>
                  <span className="text-(length:--oma-font-size-xs)">({ctag.count})</span>
                </span>
              ))}
            </div>
          </Fragment>
        )}
      </div>
    );
  };

  const renderColumnTitleWithCountSubtitle = ({ title, count = 0 }: { title: string; count?: number }) => {
    return (
      <div className="leading-narrow-em">
        <div>{title}</div>
        <div className="text-(length:--oma-font-size-xs) text-foreground-secondary">({formatNumber(count)})</div>
      </div>
    );
  };

  const renderCountColumn = (
    key: CountKey,
    columnHeaderKey: string,
    totalKey: CountKey
  ): DataTableColumn<TagUsage> => ({
    id: key,
    accessorKey: key,
    header: () => renderColumnTitleWithCountSubtitle({ title: t(columnHeaderKey), count: totals?.[totalKey] }),
    meta: { align: 'center', width: '140px' }
  });

  const tableColumns: DataTableColumn<TagUsage>[] = [
    { id: 'tag', accessorKey: 'tag', header: t('tag') },
    renderCountColumn('totalCount', 'frequencyHeaderTotal', 'totalCount'),
    {
      id: 'bySource',
      header: t('frequencyHeaderBySource'),
      meta: { minScreen: 'sm' },
      columns: [
        renderCountColumn('documentCount', 'frequencyHeaderDocuments', 'documentCount'),
        renderCountColumn('mediaLibraryItemCount', 'frequencyHeaderMediaLibraryItems', 'mediaLibraryItemCount')
      ]
    }
  ];

  return (
    <div className="StatisticsTagsTab">
      <div className="mb-[40px] grid grid-cols-[2fr_1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(3,auto)]">
        <FilterInput
          disabled={isFetchingItems}
          value={getTextFilterValue('text')}
          placeholder={t('textFilterPlaceholder')}
          className="w-full"
          onChange={event => handleTextFilterChange('text', event.target.value)}
        />
        <Select
          disabled={isFetchingItems}
          options={tagCategoryFilterOptions}
          value={getTextFilterValue('tagCategory')}
          className="min-w-[220px]"
          onChange={newValue => handleTextFilterChange('tagCategory', newValue as string)}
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
      <DataTable
        getRowId={item => item.tag}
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

export default StatisticsTagsTab;

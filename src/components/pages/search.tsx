import type { ChangeEvent } from 'react';
import type { ClientRequest, SearchResult } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import SearchBar from '../search-bar.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import TagSelector from '../tag-selector.tsx';
import FilterInput from '../filter-input.tsx';
import TagsExpander from '../tags-expander.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import { useRequest } from '../request-context.ts';
import SortingSelector, { type Sorting } from '../sorting-selector.tsx';
import { useDateFormat } from '../locale-context.tsx';
import CloseIcon from '../icons/general/close-icon.tsx';
import ResourceTypeCell from '../resource-type-cell.tsx';
import ResourceInfoCell from '../resource-info-cell.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Collapse } from '../collapse.tsx';
import { Empty } from '../empty.tsx';
import { Tag } from '../tag.tsx';
import { Radio, type RadioChangeEvent } from '../radio.tsx';
import React, { useEffect, useMemo, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import SearchApiClient from '../../api-clients/search-api-client.ts';
import { ensureIsExcluded, ensureIsIncluded } from '../../utils/array-utils.ts';
import { SEARCH_RESOURCE_TYPE, SORTING_DIRECTION, type ValueOf } from '../../domain/constants.ts';
import { pageTitleClassName, tableWithPaginationClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

const SORTING_VALUE = {
  relevance: 'relevance',
  title: 'title',
  createdOn: 'createdOn',
  updatedOn: 'updatedOn',
  averageRatingValue: 'averageRatingValue'
} as const;

type SearchResourceType = ValueOf<typeof SEARCH_RESOURCE_TYPE>;
type Row = SearchResult & { key: string };

// Whether a parameter of the URL is one of the known values
const isOneOf = <T extends string>(values: Record<string, T>, value: string | undefined): value is T =>
  Object.values<string | undefined>(values).includes(value);

const getSanitizedQueryFromRequest = (request: ClientRequest) => {
  const query = request.query;
  const pageNumber = Number(query.page);
  const pageSizeNumber = Number(query.pageSize);

  return {
    query: query.query!.trim(),
    tags: (query.tags?.trim() || '').split(',').filter(tag => tag),
    type: isOneOf(SEARCH_RESOURCE_TYPE, query.type) ? query.type : SEARCH_RESOURCE_TYPE.document,
    text: query.text?.trim() || '',
    sorting: isOneOf(SORTING_VALUE, query.sorting) ? query.sorting : SORTING_VALUE.relevance,
    direction: isOneOf(SORTING_DIRECTION, query.direction) ? query.direction : SORTING_DIRECTION.desc,
    page: !isNaN(pageNumber) ? pageNumber : 1,
    pageSize: !isNaN(pageSizeNumber) ? pageSizeNumber : 10
  };
};

function Search() {
  const request = useRequest();
  const { t } = useTranslation('search');
  const { formatDate } = useDateFormat();
  const searchApiClient = useSessionAwareApiClient(SearchApiClient);

  const [allTags, setAllTags] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(true);
  const [displayedRows, setDisplayedRows] = useState<Row[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [unselectedTags, setUnselectedTags] = useState<string[]>([]);

  const requestQuery = getSanitizedQueryFromRequest(request);

  const [textFilter, setTextFilter] = useState(requestQuery.text);
  const [searchText, setSearchText] = useState(requestQuery.query);
  const [selectedTags, setSelectedTags] = useState(requestQuery.tags);
  const [searchResourceType, setSearchResourceType] = useState<SearchResourceType>(requestQuery.type);
  const [sorting, setSorting] = useState<Sorting>({ value: requestQuery.sorting, direction: requestQuery.direction });
  const [pagination, setPagination] = useState({ page: requestQuery.page, pageSize: requestQuery.pageSize });

  const sortingOptions = [
    { label: t('common:relevance'), appliedLabel: t('common:sortedByRelevance'), value: SORTING_VALUE.relevance },
    {
      label: t('common:averageRatingValue'),
      appliedLabel: t('common:sortedByAverageRatingValue'),
      value: SORTING_VALUE.averageRatingValue
    },
    { label: t('common:title'), appliedLabel: t('common:sortedByTitle'), value: SORTING_VALUE.title },
    { label: t('common:creationDate'), appliedLabel: t('common:sortedByCreatedOn'), value: SORTING_VALUE.createdOn },
    { label: t('common:updateDate'), appliedLabel: t('common:sortedByUpdatedOn'), value: SORTING_VALUE.updatedOn }
  ];

  const sorters = useMemo(
    (): Record<string, (rowsToSort: Row[]) => Row[]> => ({
      relevance: rowsToSort =>
        rowsToSort.sort(
          by((row: Row) => row.relevance, sorting.direction).thenBy(row => row.updatedOn, SORTING_DIRECTION.desc)
        ),
      averageRatingValue: rowsToSort =>
        rowsToSort.sort(
          by((row: Row) => (row.rating ? row.rating.averageRatingValue : -1), sorting.direction).thenBy(
            row => (row.rating ? row.rating.ratingsCount : 0),
            SORTING_DIRECTION.desc
          )
        ),
      title: rowsToSort =>
        rowsToSort.sort(by((row: Row) => row.title, { direction: sorting.direction, ignoreCase: true })),
      createdOn: rowsToSort => rowsToSort.sort(by((row: Row) => row.createdOn, sorting.direction)),
      updatedOn: rowsToSort => rowsToSort.sort(by((row: Row) => row.updatedOn, sorting.direction))
    }),
    [sorting.direction]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [pagination]);

  useEffect(() => {
    const queryParams = {
      query: searchText,
      tags: selectedTags,
      type: searchResourceType,
      text: textFilter,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sorting: sorting.value,
      direction: sorting.direction
    };

    history.replaceState(null, '', routes.getSearchUrl(queryParams));
  }, [searchText, selectedTags, searchResourceType, textFilter, sorting, pagination]);

  useEffect(() => {
    (async () => {
      setIsSearching(true);
      try {
        const results = await searchApiClient.search(searchText.trim());
        setSearchResults(results);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsSearching(false);
      }
    })();
  }, [searchText, searchApiClient, t]);

  useEffect(() => {
    const documentTags = searchResults
      .map(doc => doc.tags)
      .flat()
      .map(tag => tag.toLowerCase());
    setAllTags([...new Set(documentTags)]);
  }, [searchResults]);

  useEffect(() => {
    setUnselectedTags(allTags.filter(tag => !selectedTags.includes(tag)));
  }, [allTags, selectedTags]);

  useEffect(() => {
    const newRows = searchResults.map(result => ({
      key: result._id,
      ...result
    }));

    const sorter = sorters[sorting.value];

    const doesRowMatchResourceType = (row: Row) => {
      return searchResourceType === SEARCH_RESOURCE_TYPE.any || row.searchResourceType === searchResourceType;
    };

    const doesRowMatchTextFilter = (row: Row) => {
      const sanitizedTextFilter = textFilter.trim().toLowerCase();
      return (
        !sanitizedTextFilter
        || row.title.toLowerCase().includes(sanitizedTextFilter)
        || row.shortDescription.toLowerCase().includes(sanitizedTextFilter)
      );
    };

    const doesRowMatchSelectedTags = (row: Row) => {
      return selectedTags.every(selectedTag => row.tags.some(tag => tag.toLowerCase() === selectedTag));
    };

    const filteredRows = newRows
      .filter(doesRowMatchResourceType)
      .filter(doesRowMatchTextFilter)
      .filter(doesRowMatchSelectedTags);

    const sortedRows = sorter ? sorter(filteredRows) : filteredRows;

    setDisplayedRows(sortedRows);
  }, [searchResults, selectedTags, searchResourceType, textFilter, sorting, sorters]);

  const handleTextFilterChange = (event: ChangeEvent<HTMLInputElement>) => setTextFilter(event.target.value);
  const handleSelectTag = (tag: string) => setSelectedTags(ensureIsIncluded(selectedTags, tag));
  const handleDeselectTag = (tag: string) => setSelectedTags(ensureIsExcluded(selectedTags, tag));
  const handleDeselectTagsClick = () => setSelectedTags([]);
  const handleSortingChange = ({ value, direction }: Sorting) => setSorting({ value, direction });
  const handlePageChange = (page: number, pageSize: number) => setPagination({ page, pageSize });
  const handleSearcheResourceTypeChange = (event: RadioChangeEvent) =>
    setSearchResourceType(event.target.value as SearchResourceType);

  const renderType = (row: Row) => <ResourceTypeCell searchResourceType={row.searchResourceType} />;

  const renderTitle = (row: Row) => {
    const subtext = [
      `${t('created')}: ${formatDate(row.createdOn)}`,
      `${t('lastUpdate')}: ${formatDate(row.updatedOn)}`
    ].join(' | ');

    const url =
      row.searchResourceType === SEARCH_RESOURCE_TYPE.document
        ? routes.getDocUrl({ id: row._id, slug: row.slug })
        : routes.getMediaLibraryItemUrl(row._id);

    return (
      <ResourceInfoCell
        title={row.title}
        verified={row.verified}
        documentRating={row.rating}
        shortDescription={row.shortDescription}
        subtext={subtext}
        url={url}
      />
    );
  };

  const renderCellTags = (row: Row) => <TagsExpander tags={row.tags} />;

  const renderSelectedTags = () =>
    selectedTags.map(tag => (
      <Tag key={tag} closable closeIcon={<CloseIcon />} variant="pill-selected" onClose={() => handleDeselectTag(tag)}>
        {tag}
      </Tag>
    ));

  const renderEmptyState = () => (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={isSearching ? t('emptyStateSearchingText') : t('emptyStateNoDataText')}
    />
  );

  const columns: DataTableColumn<Row>[] = [
    { id: 'type', header: t('common:type'), cell: ({ row }) => renderType(row.original), meta: { width: '60px' } },
    { id: 'title', header: t('common:title'), cell: ({ row }) => renderTitle(row.original) },
    {
      id: 'tags',
      header: t('common:tags'),
      cell: ({ row }) => renderCellTags(row.original),
      meta: { minScreen: 'md', width: '35%' }
    }
  ];

  return (
    <PageTemplate>
      <div className="SearchPage">
        <h1 className={pageTitleClassName}>{t('common:search')}</h1>

        <div className="grid grid-cols-[2fr_1fr] gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[1fr_1fr]">
          <div className="grid grid-flow-col grid-cols-[auto_1fr] items-center gap-[15px]">
            <span>{t('searchLabel')}:</span>
            <SearchBar initialValue={searchText} onSearch={setSearchText} placeholder="" />
          </div>
          <SortingSelector size="large" sorting={sorting} options={sortingOptions} onChange={handleSortingChange} />
        </div>

        <div className="mt-[40px] mb-[30px] grid">
          <Collapse
            defaultActiveKey="filters"
            items={[
              {
                key: 'filters',
                label: t('filtersLabel'),
                children: (
                  <div className="px-0 py-2.5">
                    <div className="mb-content grid grid-cols-[auto_1fr] [align-items:start] gap-[calc(2*var(--oma-control-spacing-wide))] phone:grid-cols-[100%] phone:grid-rows-[auto_auto]">
                      <RadioGroup
                        value={searchResourceType}
                        disabled={isSearching}
                        onChange={handleSearcheResourceTypeChange}
                      >
                        <RadioButton value={SEARCH_RESOURCE_TYPE.document}>
                          {t('common:searchResourceType_document')}
                        </RadioButton>
                        <RadioButton value={SEARCH_RESOURCE_TYPE.audio}>{t('common:resourceType_audio')}</RadioButton>
                        <RadioButton value={SEARCH_RESOURCE_TYPE.video}>{t('common:resourceType_video')}</RadioButton>
                        <RadioButton value={SEARCH_RESOURCE_TYPE.image}>{t('common:resourceType_image')}</RadioButton>
                        <RadioButton value={SEARCH_RESOURCE_TYPE.pdf}>{t('common:resourceType_pdf')}</RadioButton>
                        <RadioButton value={SEARCH_RESOURCE_TYPE.any}>{t('common:resourceType_any')}</RadioButton>
                      </RadioGroup>
                      <FilterInput
                        className="min-w-[200px]"
                        value={textFilter}
                        onChange={handleTextFilterChange}
                        placeholder={t('textFilterPlaceholder')}
                      />
                    </div>
                    <div className="flex flex-wrap items-baseline">
                      {renderSelectedTags()}
                      <TagSelector tags={unselectedTags} onSelect={handleSelectTag} />
                      {selectedTags.length > 1 && (
                        <a
                          className="pl-2.5 text-(length:--oma-font-size-sm) select-none"
                          onClick={handleDeselectTagsClick}
                        >
                          <CloseIcon />
                          {t('common:removeAll')}
                        </a>
                      )}
                    </div>
                  </div>
                )
              }
            ]}
          />
        </div>

        <DataTable
          key={searchText}
          columns={columns}
          getRowId={row => row.key}
          loading={isSearching}
          data={displayedRows}
          emptyText={renderEmptyState()}
          className={tableWithPaginationClassName}
          pagination={{
            page: pagination.page,
            pageSize: pagination.pageSize,
            onChange: handlePageChange,
            showTotal: count => t('totalItems', { count })
          }}
        />
      </div>
    </PageTemplate>
  );
}

export default Search;

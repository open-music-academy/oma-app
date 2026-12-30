import dayjs, { type ConfigType } from 'dayjs';
import { useCallback, useState } from 'react';
import { type ArrayOrIterator, processAsIteratorIfAvailable } from '../utils/array-utils.ts';

type Query = Record<string, string | undefined>;

// The values of all filters of a table by the name of the filter: text filters have strings, date filters have dates
// biome-ignore lint/suspicious/noExplicitAny: only the filter itself knows the type of its value
type FilteringValues = Record<string, any>;

type Filter = {
  name: string;
  queryToValues(query: Query): FilteringValues;
  valuesToQuery(filteringValues: FilteringValues): Record<string, string>;
  filterItems<T>(itemsIterator: ArrayOrIterator<T>, filteringValues: FilteringValues): ArrayOrIterator<T>;
};

// `V` is what the filter function gets: the entered text, or what `prepareFilterValue` makes of it
type TextFilterOptions<V> = {
  defaultValue?: string | null;
  prepareFilterValue?: (filterValue: string) => V;
  skipFilterIf?: (filterValue: V) => boolean;
};

type FilterNamePair = [filterName1: string, filterName2: string];

type FilteringConfiguration = ReturnType<typeof createFilteringConfiguration>;

// The filters of a table all get the items of that table
// biome-ignore lint/suspicious/noExplicitAny: see above
type FilterFunction<V> = (item: any, filterValue: V) => unknown;

export const createTextFilter = <V = string>(
  name: string,
  filterFunc: FilterFunction<V> | null = null,
  {
    defaultValue = '',
    prepareFilterValue = filterValue => filterValue as V,
    skipFilterIf = filterValue => !filterValue
  }: TextFilterOptions<V> = {
    defaultValue: '',
    prepareFilterValue: filterValue => filterValue as V,
    skipFilterIf: filterValue => !filterValue
  }
): Filter => ({
  name,
  queryToValues: query => ({ [name]: (query[name] || '').trim() || defaultValue }),
  valuesToQuery: filteringValues => ({ [name]: filteringValues[name] || '' }),
  filterItems: (itemsIterator, filteringValues) => {
    if (!filterFunc) {
      return itemsIterator;
    }

    const trimmedValue = (filteringValues[name] || '').trim();
    const filterValue = prepareFilterValue(trimmedValue);
    return skipFilterIf(filterValue) ? itemsIterator : itemsIterator.filter(item => filterFunc(item, filterValue));
  }
});

export const createDateFilter = (name: string, filterFunc: FilterFunction<Date> | null = null): Filter => ({
  name,
  queryToValues: query => {
    const valueInMilliseconds = parseInt((query[name] || '').trim(), 10);
    const value = !isNaN(valueInMilliseconds) ? new Date(valueInMilliseconds) : null;
    return { [name]: value };
  },
  valuesToQuery: filteringValues => {
    const value = String(filteringValues[name]?.getTime() ?? '');
    return { [name]: value };
  },
  filterItems: (itemsIterator, filteringValues) => {
    if (!filterFunc) {
      return itemsIterator;
    }

    const filterValue = filteringValues[name];
    return filterValue ? itemsIterator.filter(item => filterFunc(item, filterValue)) : itemsIterator;
  }
});

const createFilteringConfiguration = (filters: Filter[]) => ({
  filters,
  filtersByName: Object.fromEntries(filters.map(filter => [filter.name, filter])),
  queryToValues: (query: Query) => {
    return filters.reduce<FilteringValues>((accu, filter) => ({ ...accu, ...filter.queryToValues(query) }), {});
  },
  valuesToQuery: (filteringValues: FilteringValues) => {
    return filters.reduce<Record<string, string>>(
      (accu, filter) => ({ ...accu, ...filter.valuesToQuery(filteringValues) }),
      {}
    );
  }
});

export function useFilteringConfiguration(filters: Filter[]) {
  const [filteringConfiguration] = useState(() => createFilteringConfiguration(filters));
  return { filteringConfiguration };
}

const createFiltering = (filteringConfiguration: FilteringConfiguration, values: FilteringValues) => ({
  values,
  query: filteringConfiguration.valuesToQuery(values)
});

export function useFiltering(initialQuery: Query, filteringConfiguration: FilteringConfiguration) {
  const [filtering, setFiltering] = useState(() =>
    createFiltering(filteringConfiguration, filteringConfiguration.queryToValues(initialQuery))
  );

  const getTextFilterValue = useCallback(
    (filterName: string): string => {
      return filtering.values[filterName];
    },
    [filtering]
  );

  const getDateFilterValuesAsMilliseconds = useCallback(
    <A extends string, B extends string>([filterName1, filterName2]: [filterName1: A, filterName2: B]) => {
      return {
        [filterName1]: filtering.values[filterName1]?.getTime() ?? null,
        [filterName2]: filtering.values[filterName2]?.getTime() ?? null
      } as Record<A | B, number | null>;
    },
    [filtering]
  );

  const getDateRangeFilterValues = useCallback(
    ([filterName1, filterName2]: FilterNamePair): [Date | null, Date | null] => {
      return [filtering.values[filterName1] ?? null, filtering.values[filterName2] ?? null];
    },
    [filtering]
  );

  const handleTextFilterChange = useCallback(
    (filterName: string, value: string) => {
      setFiltering(oldFiltering =>
        createFiltering(filteringConfiguration, { ...oldFiltering.values, [filterName]: value })
      );
    },
    [filteringConfiguration]
  );

  const handleDateRangeFilterChange = useCallback(
    ([filterName1, filterName2]: FilterNamePair, value: [ConfigType, ConfigType] | null | undefined) => {
      setFiltering(oldFiltering =>
        createFiltering(filteringConfiguration, {
          ...oldFiltering.values,
          [filterName1]: value?.[0] ? dayjs(value[0]).startOf('date').toDate() : null,
          [filterName2]: value?.[1] ? dayjs(value[1]).endOf('date').toDate() : null
        })
      );
    },
    [filteringConfiguration]
  );

  const filterItems = useCallback(
    <T>(items: T[]): T[] => {
      return processAsIteratorIfAvailable<T, T>(items, itemsIterator =>
        filteringConfiguration.filters.reduce<ArrayOrIterator<T>>(
          (accu, filter) => filter.filterItems(accu, filtering.values),
          itemsIterator
        )
      );
    },
    [filtering, filteringConfiguration]
  );

  return {
    filtering,
    getTextFilterValue,
    getDateFilterValuesAsMilliseconds,
    getDateRangeFilterValues,
    handleTextFilterChange,
    handleDateRangeFilterChange,
    filterItems
  };
}

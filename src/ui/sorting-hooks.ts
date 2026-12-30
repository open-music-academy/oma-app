import type { TFunction } from 'i18next';
import { firstBy } from 'thenby';
import escapeStringRegexp from 'escape-string-regexp';
import { useCallback, useMemo, useState } from 'react';
import { SORTING_DIRECTION, type ValueOf } from '../domain/constants.ts';

const SEPARATOR = '~';

export type SortingDirection = ValueOf<typeof SORTING_DIRECTION>;

// The names of the sorters to apply, one after the other, with their directions
export type SortingValues = [name: string, direction: SortingDirection][];

type Query = Record<string, string | undefined>;

type ValueDirectionPair = { value: string; direction: SortingDirection };

type Sorter<T> = {
  name: string;
  labelResourceKey: string;
  appliedLabelResourceKey: string;
  comparer: (direction: SortingDirection) => (a: T, b: T) => number;
};

// The sorters of a table all sort the items of that table
// biome-ignore lint/suspicious/noExplicitAny: see above
type AnySorter = Sorter<any>;

type SortingConfiguration = ReturnType<typeof createSortingConfiguration>;

export const createSorter = <T>(
  name: string,
  labelResourceKey: string,
  appliedLabelResourceKey: string,
  comparer: Sorter<T>['comparer']
): Sorter<T> => ({
  name,
  labelResourceKey,
  appliedLabelResourceKey,
  comparer
});

export const createQueryParser = (
  sorters: Pick<AnySorter, 'name'>[]
): ((queryValue: string | null | undefined) => SortingValues | null) => {
  if (!sorters.length) {
    return () => null;
  }

  const separator = escapeStringRegexp(SEPARATOR);
  const name = sorters.map(sorter => escapeStringRegexp(sorter.name)).join('|');
  const direction = Object.values(SORTING_DIRECTION)
    .map(value => escapeStringRegexp(value))
    .join('|');
  const regExp = new RegExp(`(?<name>${name})${separator}(?<direction>${direction})`, 'g');
  return queryValue => {
    if (!queryValue) {
      return null;
    }

    const pairs: SortingValues = [];
    for (const match of queryValue.matchAll(regExp)) {
      pairs.push([match.groups!.name, match.groups!.direction as SortingDirection]);
    }

    return pairs.length ? pairs : null;
  };
};

const createSortingConfiguration = (sorters: AnySorter[], defaultSorting: SortingValues, allowMultiple: boolean) => {
  const tryParseQuery = createQueryParser(sorters);
  const sortersByName = Object.fromEntries(sorters.map(sorter => [sorter.name, sorter]));
  return {
    sorters,
    sortersByName,
    allowMultiple,
    defaultSorting,
    queryToValues: (query: Query) => tryParseQuery(query.sorting) ?? defaultSorting,
    valuesToQuery: (sortingValues: SortingValues) => ({
      sorting: sortingValues.flatMap(values => values).join(SEPARATOR)
    })
  };
};

export function useSortingConfiguration(
  sorters: AnySorter[],
  defaultSorting: SortingValues,
  t: TFunction,
  allowMultiple = false
) {
  const [sortingConfiguration] = useState(() => createSortingConfiguration(sorters, defaultSorting, allowMultiple));

  const sortingSelectorOptions = useMemo(() => {
    return sortingConfiguration.sorters.map(sorter => ({
      label: t(sorter.labelResourceKey),
      appliedLabel: t(sorter.appliedLabelResourceKey),
      value: sorter.name
    }));
  }, [sortingConfiguration, t]);

  const multiSortingSelectorDefaultSorting = useMemo(() => {
    return {
      value: sortingConfiguration.defaultSorting[0][0],
      direction: sortingConfiguration.defaultSorting[0][1]
    };
  }, [sortingConfiguration]);

  return { sortingConfiguration, sortingSelectorOptions, multiSortingSelectorDefaultSorting };
}

const createSorting = (sortingConfiguration: SortingConfiguration, values: SortingValues) => {
  if (!values.length) {
    throw new Error('Sorting values is empty');
  }

  if (values.length > 1 && !sortingConfiguration.allowMultiple) {
    throw new Error('Multiple sorting values are not allowed');
  }

  return {
    values,
    query: sortingConfiguration.valuesToQuery(values),
    sortingSelectorSorting: {
      value: values[0][0],
      direction: values[0][1]
    },
    multiSortingSelectorSorting: values.map(vals => ({
      value: vals[0],
      direction: vals[1]
    })),
    sortingConfiguration
  };
};

export function useSorting(initialQuery: Query, sortingConfiguration: SortingConfiguration) {
  const [sorting, setSorting] = useState(() => {
    const initialValues = sortingConfiguration.queryToValues(initialQuery);
    return createSorting(sortingConfiguration, initialValues);
  });

  const setSortingValues = useCallback(
    (newValuesOrFunc: SortingValues | ((oldValues: SortingValues) => SortingValues)) => {
      setSorting(oldSorting => {
        const newValues = typeof newValuesOrFunc === 'function' ? newValuesOrFunc(oldSorting.values) : newValuesOrFunc;
        return createSorting(sortingConfiguration, newValues);
      });
    },
    [sortingConfiguration]
  );

  const handleSortingSelectorChange = useCallback(
    (valueDirectionPair: ValueDirectionPair) => {
      setSorting(createSorting(sortingConfiguration, [[valueDirectionPair.value, valueDirectionPair.direction]]));
    },
    [sortingConfiguration]
  );

  const handleMultiSortingSelectorChange = useCallback(
    (valueDirectionPairs: ValueDirectionPair[]) => {
      setSorting(
        createSorting(
          sortingConfiguration,
          valueDirectionPairs.map(valueDirectionPair => [valueDirectionPair.value, valueDirectionPair.direction])
        )
      );
    },
    [sortingConfiguration]
  );

  const sortItems = useCallback(
    <T>(items: T[]) => {
      const aggregatedComparer = sorting.values.reduce<ReturnType<typeof firstBy<T>> | null>(
        (accu, [name, direction]) => {
          const comparer = sortingConfiguration.sortersByName[name].comparer;
          return accu ? accu.thenBy(comparer(direction)) : firstBy(comparer(direction));
        },
        null
      );
      return [...items].sort(aggregatedComparer!);
    },
    [sorting, sortingConfiguration]
  );

  return { sorting, setSortingValues, handleSortingSelectorChange, handleMultiSortingSelectorChange, sortItems };
}

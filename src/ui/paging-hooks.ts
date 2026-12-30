import { useCallback, useState } from 'react';

type PagingValues = { page: number; pageSize: number };

const queryToValues = (query: Record<string, string | undefined>): PagingValues => {
  const pageNumber = Number(query.page);
  const pageSizeNumber = Number(query.pageSize);
  return {
    page: typeof pageNumber === 'number' && !isNaN(pageNumber) && pageNumber > 0 ? pageNumber : 1,
    pageSize: typeof pageSizeNumber === 'number' && !isNaN(pageSizeNumber) && pageSizeNumber > 0 ? pageSizeNumber : 10
  };
};

const valuesToQuery = (values: PagingValues) => ({
  page: String(values.page),
  pageSize: String(values.pageSize)
});

const adjustValuesToItems = (values: PagingValues, items: unknown[]) => ({
  page: Math.max(1, Math.min(values.page, Math.ceil(items.length / values.pageSize))),
  pageSize: values.pageSize
});

const createPaging = (values: PagingValues) => ({
  values,
  query: valuesToQuery(values)
});

export function usePaging(initialQuery: Record<string, string | undefined>) {
  const [paging, setPaging] = useState(() => createPaging(queryToValues(initialQuery)));

  const handlePageChange = useCallback((page: number, pageSize: number) => {
    setPaging(createPaging({ page, pageSize }));
  }, []);

  const adjustPagingToItems = useCallback((items: unknown[]) => {
    setPaging(oldPaging => createPaging(adjustValuesToItems(oldPaging.values, items)));
  }, []);

  return { paging, handlePageChange, adjustPagingToItems };
}

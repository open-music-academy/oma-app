import { useCallback, useState } from 'react';

const queryToValues = query => {
  const pageNumber = Number(query.page);
  const pageSizeNumber = Number(query.pageSize);
  return {
    page: typeof pageNumber === 'number' && !isNaN(pageNumber) && pageNumber > 0 ? pageNumber : 1,
    pageSize: typeof pageSizeNumber === 'number' && !isNaN(pageSizeNumber) && pageSizeNumber > 0 ? pageSizeNumber : 10
  };
};

const valuesToQuery = values => ({
  page: String(values.page),
  pageSize: String(values.pageSize)
});

const adjustValuesToItems = (values, items) => ({
  page: Math.max(1, Math.min(values.page, Math.ceil(items.length / values.pageSize))),
  pageSize: values.pageSize
});

const createPaging = values => ({
  values,
  query: valuesToQuery(values)
});

export function usePaging(initialQuery) {
  const [paging, setPaging] = useState(() => createPaging(queryToValues(initialQuery)));

  const handlePageChange = useCallback((page, pageSize) => {
    setPaging(createPaging({ page, pageSize }));
  }, []);

  const adjustPagingToItems = useCallback(items => {
    setPaging(oldPaging => createPaging(adjustValuesToItems(oldPaging.values, items)));
  }, []);

  return { paging, handlePageChange, adjustPagingToItems };
}

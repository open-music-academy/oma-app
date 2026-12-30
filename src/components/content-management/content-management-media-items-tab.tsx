import type { ClientMediaLibraryItem, ClientMediaTrashItem } from '../../ui/client-types.ts';
import type { ComponentProps } from 'react';
import type { SortingValues } from '../../ui/sorting-hooks.ts';
import type MediaLibraryService from '../../services/media-library-service.ts';
import { firstBy as by } from 'thenby';
import memoizee from 'memoizee';
import { TAB } from './constants.ts';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import FilterInput from '../filter-input.tsx';
import { useUser } from '../user-context.tsx';
import TagsExpander from '../tags-expander.tsx';
import { useTranslation } from 'react-i18next';
import EditIcon from '../icons/general/edit-icon.tsx';
import { usePaging } from '../../ui/paging-hooks.ts';
import SortingSelector from '../sorting-selector.tsx';
import { useDateFormat } from '../locale-context.tsx';
import ResourceTypeIcon from '../resource-type-icon.tsx';
import MediaUsageSelect from '../media-usage-select.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import { IconInfoCircle, IconRestore } from '../icons/icons.tsx';
import { DateRangeField } from '../date-range-field.tsx';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { toast } from 'sonner';
import { Button } from '../ui/button.tsx';
import PreviewIcon from '../icons/general/preview-icon.tsx';
import { SORTING_DIRECTION } from '../../domain/constants.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { usageFilterValueToRegExp } from '../../utils/media-usage-utils.ts';
import MediaLibraryItemUsageModal from './media-library-item-usage-modal.tsx';
import permissions, { hasUserPermission } from '../../domain/permissions.ts';
import MediaTrashApiClient from '../../api-clients/media-trash-api-client.ts';
import LicenseSelect, { ALL_RIGHTS_RESERVED_KEY } from '../license-select.tsx';
import { useDebouncedFetchingState, useInitialQuery } from '../../ui/hooks.ts';
import { ensureAreExcluded, ensureIsExcluded } from '../../utils/array-utils.ts';
import MediaLibraryApiClient from '../../api-clients/media-library-api-client.ts';
import ActionButton, { ActionButtonGroup, ACTION_BUTTON_INTENT } from '../action-button.tsx';
import { createSorter, useSorting, useSortingConfiguration } from '../../ui/sorting-hooks.ts';
import {
  createDateFilter,
  createTextFilter,
  useFiltering,
  useFilteringConfiguration
} from '../../ui/filtering-hooks.ts';
import {
  confirmMediaFileHardDelete,
  confirmMediaFileRestore,
  confirmMediaFileSoftDelete
} from '../confirmation-dialogs.tsx';
import MediaLibaryItemsModal, {
  MEDIA_LIBRARY_ITEMS_MODAL_MODE
} from '../resource-selector/media-library/media-library-items-modal.tsx';
import { tableWithPaginationClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

const usageFilterValueToRegExpMemoized = memoizee(usageFilterValueToRegExp, { max: 1 });

// The service maps these items itself, with only the names of the users
type MediaItem = Pick<
  Awaited<ReturnType<MediaLibraryService['getAllMediaLibraryItemsWithUsage']>>[number],
  'key' | 'usage'
> & {
  mediaLibraryItem: ClientMediaLibraryItem;
  mediaTrashItem: (ClientMediaTrashItem & { expiresOn: string }) | null;
};

type ItemsModalState = Pick<
  ComponentProps<typeof MediaLibaryItemsModal>,
  'mode' | 'isOpen' | 'mediaLibraryItem' | 'mediaTrashItem'
>;

// Common filters:
const textFilter = createTextFilter(
  'text',
  (item: MediaItem, filterValue) => {
    return (
      item.mediaLibraryItem.name.toLowerCase().includes(filterValue)
      || item.mediaLibraryItem.tags.some((tag: string) => tag.toLowerCase().includes(filterValue))
      || item.mediaLibraryItem.licenses.some((license: string) => license.toLowerCase().includes(filterValue))
      || item.mediaLibraryItem.createdBy.displayName.toLowerCase().includes(filterValue)
      || item.mediaLibraryItem.updatedBy.displayName.toLowerCase().includes(filterValue)
      || (item.mediaTrashItem && item.mediaTrashItem.createdBy.displayName.toLowerCase().includes(filterValue))
    );
  },
  { prepareFilterValue: filterValue => filterValue.toLowerCase(), skipFilterIf: filterValue => !filterValue }
);
const licenseFilter = createTextFilter(
  'license',
  (item: MediaItem, filterValue) => {
    return filterValue === ALL_RIGHTS_RESERVED_KEY
      ? item.mediaLibraryItem.allRightsReserved
      : item.mediaLibraryItem.licenses.includes(filterValue);
  },
  { defaultValue: null, skipFilterIf: filterValue => !filterValue }
);
const usageFilter = createTextFilter('usage', (item: MediaItem, filterValue: RegExp) => filterValue.test(item.usage), {
  prepareFilterValue: filterValue => usageFilterValueToRegExpMemoized(filterValue)
});
const createdFromFilter = createDateFilter(
  'createdFrom',
  (item: MediaItem, filterValue) => new Date(item.mediaLibraryItem.createdOn) >= filterValue
);
const createdUntilFilter = createDateFilter(
  'createdUntil',
  (item: MediaItem, filterValue) => new Date(item.mediaLibraryItem.createdOn) <= filterValue
);

// Library only filters:
const updatedFromFilter = createDateFilter(
  'updatedFrom',
  (item: MediaItem, filterValue) => new Date(item.mediaLibraryItem.updatedOn) >= filterValue
);
const updatedUntilFilter = createDateFilter(
  'updatedUntil',
  (item: MediaItem, filterValue) => new Date(item.mediaLibraryItem.updatedOn) <= filterValue
);

// Trash only filters:
const deletedFromFilter = createDateFilter(
  'deletedFrom',
  (item: MediaItem, filterValue) => new Date(item.mediaTrashItem!.createdOn) >= filterValue
);
const deletedUntilFilter = createDateFilter(
  'deletedUntil',
  (item: MediaItem, filterValue) => new Date(item.mediaTrashItem!.createdOn) <= filterValue
);
const expiresFromFilter = createDateFilter(
  'expiresFrom',
  (item: MediaItem, filterValue) =>
    new Date((item.mediaLibraryItem as unknown as { expiresOn: string }).expiresOn) >= filterValue
);
const expiresUntilFilter = createDateFilter(
  'expiresUntil',
  (item: MediaItem, filterValue) =>
    new Date((item.mediaLibraryItem as unknown as { expiresOn: string }).expiresOn) <= filterValue
);

const mediaLibraryFilteringParams = {
  filters: [
    createdFromFilter,
    createdUntilFilter,
    updatedFromFilter,
    updatedUntilFilter,
    licenseFilter,
    textFilter,
    usageFilter
  ]
};

const mediaTrashFilteringParams = {
  filters: [
    createdFromFilter,
    createdUntilFilter,
    deletedFromFilter,
    deletedUntilFilter,
    expiresFromFilter,
    expiresUntilFilter,
    licenseFilter,
    textFilter,
    usageFilter
  ]
};

// Common sorters:
const nameSorter = createSorter('name', 'common:name', 'common:sortedByName', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.name, { direction, ignoreCase: true })
);
const createdOnSorter = createSorter('createdOn', 'common:creationDate', 'common:sortedByCreatedOn', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.createdOn, { direction })
);
const creatorSorter = createSorter('creator', 'common:creator', 'common:sortedByCreator', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.createdBy.displayName, { direction, ignoreCase: true })
);
const sizeSorter = createSorter('size', 'common:size', 'common:sortedBySize', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.size, { direction })
);
const typeSorter = createSorter('type', 'common:type', 'common:sortedByType', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.resourceType, { direction })
);

// Library only sorters:
const updatedOnSorter = createSorter('updatedOn', 'common:updateDate', 'common:sortedByUpdatedOn', direction =>
  by((item: MediaItem) => item.mediaLibraryItem.updatedOn, { direction })
);

// Trash only sorters:
const deletedOnSorter = createSorter('deletedOn', 'common:deletionDate', 'common:sortedByDeletedOn', direction =>
  by((item: MediaItem) => item.mediaTrashItem!.createdOn, { direction })
);
const expiresOnSorter = createSorter('expiresOn', 'common:expirationDate', 'common:sortedByExpiresOn', direction =>
  by((item: MediaItem) => item.mediaTrashItem!.expiresOn, { direction })
);

const mediaLibrarySortingParams: {
  sorters: ReturnType<typeof createSorter<MediaItem>>[];
  defaultSorting: SortingValues;
} = {
  sorters: [nameSorter, createdOnSorter, updatedOnSorter, creatorSorter, sizeSorter, typeSorter],
  defaultSorting: [['updatedOn', SORTING_DIRECTION.desc]]
};

const mediaTrashSortingParams: {
  sorters: ReturnType<typeof createSorter<MediaItem>>[];
  defaultSorting: SortingValues;
} = {
  sorters: [nameSorter, createdOnSorter, deletedOnSorter, expiresOnSorter, creatorSorter, sizeSorter, typeSorter],
  defaultSorting: [['deletedOn', SORTING_DIRECTION.desc]]
};

function getMediaLibraryItemsModalDefaultState(): ItemsModalState {
  return {
    mode: MEDIA_LIBRARY_ITEMS_MODAL_MODE.none,
    mediaLibraryItem: null,
    mediaTrashItem: null,
    isOpen: false
  };
}

function getMediaLibraryItemUsageModalDefaultState(): { mediaLibraryItemName: string | null; isOpen: boolean } {
  return {
    mediaLibraryItemName: null,
    isOpen: false
  };
}

type ContentManagementMediaItemsTabProps = {
  tab: typeof TAB.mediaLibrary | typeof TAB.mediaTrash;
};

function ContentManagementMediaItemsTab({ tab }: ContentManagementMediaItemsTabProps) {
  const user = useUser();
  const [allItems, setAllItems] = useState<MediaItem[]>([]);
  const { formatDate } = useDateFormat();
  const [displayedItems, setDisplayedItems] = useState<MediaItem[]>([]);
  const [selectedItemKeys, setSelectedItemKeys] = useState<string[]>([]);
  const { t } = useTranslation('contentManagementMediaItemsTab');
  const mediaTrashApiClient = useSessionAwareApiClient(MediaTrashApiClient);
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);
  const [isFetchingItems, setIsFetchingItems] = useDebouncedFetchingState(true);
  const [mediaLibraryItemsModalState, setMediaLibraryItemsModalState] = useState(
    getMediaLibraryItemsModalDefaultState()
  );
  const [mediaLibraryItemUsageModalState, setMediaLibraryItemUsageModalState] = useState(
    getMediaLibraryItemUsageModalDefaultState()
  );

  const isTrashTab = tab === TAB.mediaTrash;
  const isLibraryTab = tab === TAB.mediaLibrary;

  const initialQuery = useInitialQuery(query => (query.tab === tab ? query : {}));

  const filteringParams = isTrashTab ? mediaTrashFilteringParams : mediaLibraryFilteringParams;
  const { filteringConfiguration } = useFilteringConfiguration(filteringParams.filters);

  const sortingParams = isTrashTab ? mediaTrashSortingParams : mediaLibrarySortingParams;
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

  const fetchItems = useCallback(async () => {
    try {
      setIsFetchingItems(true);
      const apiClientResponse = await mediaLibraryApiClient.getContentManagementMediaLibraryItems({
        fromTrash: isTrashTab
      });
      setAllItems(apiClientResponse.items);
    } finally {
      setIsFetchingItems(false);
    }
  }, [setIsFetchingItems, mediaLibraryApiClient, isTrashTab]);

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
      routes.getContentManagementUrl(tab, {
        ...filtering.query,
        ...sorting.query,
        ...paging.query
      })
    );
  }, [tab, filtering, sorting, paging]);

  useEffect(() => {
    setSelectedItemKeys([]);
  }, [displayedItems, filtering, sorting, paging]);

  useEffect(() => {
    if (isFetchingItems) {
      return;
    }

    const newDisplayedItems = sortItems(filterItems(allItems));

    setSelectedItemKeys([]);
    setDisplayedItems(newDisplayedItems);
    adjustPagingToItems(newDisplayedItems);
  }, [isFetchingItems, allItems, filterItems, sortItems, adjustPagingToItems]);

  const handleSelectedRowKeysChange = (newSelectedKeys: string[]) => {
    setSelectedItemKeys(newSelectedKeys);
  };

  const handleViewItemUsageClick = (item: MediaItem) => {
    setMediaLibraryItemUsageModalState({
      mediaLibraryItemName: item.mediaLibraryItem.name,
      isOpen: true
    });
  };

  const handlePreviewItemClick = (item: MediaItem) => {
    setMediaLibraryItemsModalState({
      mode: isTrashTab ? MEDIA_LIBRARY_ITEMS_MODAL_MODE.trashPreview : MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview,
      mediaLibraryItem: item.mediaLibraryItem,
      mediaTrashItem: item.mediaTrashItem,
      isOpen: true
    });
  };

  const handleEditMediaLibraryItemClick = (item: MediaItem) => {
    setMediaLibraryItemsModalState({
      mode: MEDIA_LIBRARY_ITEMS_MODAL_MODE.update,
      mediaLibraryItem: item.mediaLibraryItem,
      mediaTrashItem: null,
      isOpen: true
    });
  };

  const handleDeleteMediaLibraryItemClick = (item: MediaItem) => {
    confirmMediaFileSoftDelete(t, item.mediaLibraryItem.name, async () => {
      try {
        await mediaLibraryApiClient.deleteMediaLibraryItem({ mediaLibraryItemId: item.mediaLibraryItem._id });
        setAllItems(oldItems => ensureIsExcluded(oldItems, item));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleDeleteMediaTrashItemClick = (item: MediaItem) => {
    confirmMediaFileHardDelete(t, item.mediaLibraryItem.name, async () => {
      try {
        await mediaTrashApiClient.deleteMediaTrashItem({ mediaTrashItemId: item.mediaTrashItem!._id });
        setAllItems(oldItems => ensureIsExcluded(oldItems, item));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleRestoreMediaTrashItemClick = (item: MediaItem) => {
    confirmMediaFileRestore(t, item.mediaLibraryItem.name, async () => {
      try {
        await mediaTrashApiClient.restoreMediaTrashItem({ mediaTrashItemId: item.mediaTrashItem!._id });
        setAllItems(oldItems => ensureIsExcluded(oldItems, item));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleDeleteSelectedMediaLibraryItemsClick = () => {
    const items = allItems.filter(item => selectedItemKeys.includes(item.key));
    const itemNames = items.map(item => item.mediaLibraryItem.name);
    confirmMediaFileSoftDelete(t, itemNames, async () => {
      try {
        for (const item of items) {
          await mediaLibraryApiClient.deleteMediaLibraryItem({ mediaLibraryItemId: item.mediaLibraryItem._id });
        }
        setAllItems(oldItems => ensureAreExcluded(oldItems, items));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleDeleteSelectedMediaTrashItemsClick = () => {
    const items = allItems.filter(item => selectedItemKeys.includes(item.key));
    const itemNames = items.map(item => item.mediaLibraryItem.name);
    confirmMediaFileHardDelete(t, itemNames, async () => {
      try {
        for (const item of items) {
          await mediaTrashApiClient.deleteMediaTrashItem({ mediaTrashItemId: item.mediaTrashItem!._id });
        }
        setAllItems(oldItems => ensureAreExcluded(oldItems, items));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleRestoreSelectedMediaTrashItemsClick = () => {
    const items = allItems.filter(item => selectedItemKeys.includes(item.key));
    const itemNames = items.map(item => item.mediaLibraryItem.name);
    confirmMediaFileRestore(t, itemNames, async () => {
      try {
        for (const item of items) {
          await mediaTrashApiClient.restoreMediaTrashItem({ mediaTrashItemId: item.mediaTrashItem!._id });
        }
        setAllItems(oldItems => ensureAreExcluded(oldItems, items));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    });
  };

  const handleCreateMediaLibraryItemsClick = () => {
    setMediaLibraryItemsModalState({
      mode: MEDIA_LIBRARY_ITEMS_MODAL_MODE.create,
      mediaLibraryItem: null,
      mediaTrashItem: null,
      isOpen: true
    });
  };

  const handleMediaLibraryItemsModalCreated = () => {
    fetchItems();
  };

  const handleMediaLibraryItemsModalUpdated = () => {
    setMediaLibraryItemsModalState(getMediaLibraryItemsModalDefaultState());
    fetchItems();
  };

  const handleMediaLibraryItemsModalClose = () => {
    setMediaLibraryItemsModalState(getMediaLibraryItemsModalDefaultState());
  };

  const handleMediaLibraryItemUsageModalClose = () => {
    setMediaLibraryItemUsageModalState(getMediaLibraryItemUsageModalDefaultState());
  };

  const determineDisabledDate = (date: Date) => {
    return date > new Date();
  };

  const renderItem = (item: MediaItem) => {
    return (
      <div>
        <div className="grid grid-flow-col grid-cols-[auto_1fr] grid-rows-[auto] gap-2.5">
          <div>
            <ResourceTypeIcon searchResourceType={item.mediaLibraryItem.resourceType} />
          </div>
          <div className="line-clamp-1" title={item.mediaLibraryItem.name}>
            {item.mediaLibraryItem.name}
          </div>
        </div>
        {!!isLibraryTab && (
          <div className="text-[0.9em] text-foreground-secondary phone:hidden">
            <span>{`${t('common:createdOnDateBy', { date: formatDate(item.mediaLibraryItem.createdOn, 'L') })} `}</span>
            <a href={routes.getUserProfileUrl(item.mediaLibraryItem.createdBy._id)}>
              {item.mediaLibraryItem.createdBy.displayName}
            </a>
            <span>&nbsp;|&nbsp;</span>
            <span>{`${t('common:updatedOnDateBy', { date: formatDate(item.mediaLibraryItem.updatedOn, 'L') })} `}</span>
            <a href={routes.getUserProfileUrl(item.mediaLibraryItem.updatedBy._id)}>
              {item.mediaLibraryItem.updatedBy.displayName}
            </a>
          </div>
        )}
        {!!isTrashTab && (
          <div className="text-[0.9em] text-foreground-secondary phone:hidden">
            <span>{`${t('common:deletedOnDateBy', { date: formatDate(item.mediaTrashItem!.createdOn, 'L') })} `}</span>
            <a href={routes.getUserProfileUrl(item.mediaTrashItem!.createdBy._id)}>
              {item.mediaTrashItem!.createdBy.displayName}
            </a>
            <span>&nbsp;|&nbsp;</span>
            <span>{`${t('common:expiresOnDate', { date: formatDate(item.mediaTrashItem!.expiresOn, 'L') })} `}</span>
          </div>
        )}
        <div className="phone:hidden">
          <TagsExpander tags={item.mediaLibraryItem.tags} initialTagCount={5} small />
        </div>
      </div>
    );
  };

  const renderUsage = (item: MediaItem) => <div>{item.usage}</div>;

  const renderActions = (item: MediaItem) => {
    return (
      <div>
        <ActionButtonGroup>
          <ActionButton
            title={t('common:usageOverview')}
            icon={<IconInfoCircle />}
            intent={ACTION_BUTTON_INTENT.info}
            onClick={() => handleViewItemUsageClick(item)}
          />
          <ActionButton
            title={t('common:preview')}
            icon={<PreviewIcon />}
            intent={ACTION_BUTTON_INTENT.default}
            onClick={() => handlePreviewItemClick(item)}
          />
          {!!isLibraryTab && (
            <ActionButton
              title={t('common:edit')}
              icon={<EditIcon />}
              intent={ACTION_BUTTON_INTENT.default}
              onClick={() => handleEditMediaLibraryItemClick(item)}
            />
          )}
          {!!isLibraryTab && hasUserPermission(user, permissions.DELETE_PUBLIC_CONTENT) && (
            <ActionButton
              title={t('common:delete')}
              icon={<DeleteIcon />}
              intent={ACTION_BUTTON_INTENT.error}
              onClick={() => handleDeleteMediaLibraryItemClick(item)}
            />
          )}
          {!!isTrashTab && hasUserPermission(user, permissions.MANAGE_DELETED_PUBLIC_CONTENT) && (
            <Fragment>
              <ActionButton
                title={t('common:restore')}
                icon={<IconRestore />}
                intent={ACTION_BUTTON_INTENT.success}
                onClick={() => handleRestoreMediaTrashItemClick(item)}
              />
              <ActionButton
                title={t('common:delete')}
                icon={<DeleteIcon />}
                intent={ACTION_BUTTON_INTENT.error}
                onClick={() => handleDeleteMediaTrashItemClick(item)}
              />
            </Fragment>
          )}
        </ActionButtonGroup>
      </div>
    );
  };

  const columns: DataTableColumn<MediaItem>[] = [
    { id: 'item', header: t('itemColumnHeader'), cell: ({ row }) => renderItem(row.original) },
    {
      id: 'usage',
      header: t('common:usage'),
      cell: ({ row }) => renderUsage(row.original),
      meta: { minScreen: 'md', width: '96px' }
    },
    {
      id: 'actions',
      header: t('common:actions'),
      cell: ({ row }) => renderActions(row.original),
      meta: { width: '148px' }
    }
  ];

  const filterClassName = isTrashTab
    ? 'grid grid-cols-[repeat(3,1fr)] grid-rows-[repeat(2,auto)] gap-[20px_40px] [grid-template-areas:"text_license_usage"_"creationDate_deletionDate_expirationDate"] tablet:grid-cols-[repeat(2,1fr)] tablet:grid-rows-[repeat(3,auto)] tablet:[grid-template-areas:"text_creationDate"_"license_deletionDate"_"usage_expirationDate"] phone:grid-cols-[1fr] phone:grid-rows-[repeat(6,auto)] phone:gap-[20px_0] phone:[grid-template-areas:"text"_"creationDate"_"deletionDate"_"expirationDate"_"license"_"usage"]'
    : 'grid grid-cols-[repeat(3,1fr)] grid-rows-[repeat(2,auto)] gap-[20px_40px] [grid-template-areas:"text_text_license"_"creationDate_updateDate_usage"] tablet:grid-cols-[repeat(2,1fr)] tablet:grid-rows-[repeat(3,auto)] tablet:[grid-template-areas:"text_text"_"creationDate_license"_"updateDate_usage"] phone:grid-cols-[1fr] phone:grid-rows-[repeat(5,auto)] phone:gap-[20px_0] phone:[grid-template-areas:"text"_"creationDate"_"updateDate"_"license"_"usage"]';

  return (
    <div className="ContentManagementMediaItemsTab">
      <div className={filterClassName}>
        {!!filteringConfiguration.filtersByName.text && (
          <div className="[grid-area:text]">
            <div>{t('textFilterLabel')}</div>
            <FilterInput
              disabled={isFetchingItems}
              value={getTextFilterValue('text')}
              placeholder={t('textFilterPlaceholder')}
              className="w-full"
              onChange={event => handleTextFilterChange('text', event.target.value)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.license && (
          <div className="[grid-area:license]">
            <div>{t('common:license')}</div>
            <LicenseSelect
              allowClear
              includeAllRightsReserved
              disabled={isFetchingItems}
              value={getTextFilterValue('license')}
              placeholder={t('licenseFilterPlaceholder')}
              className="w-full"
              onChange={newValue => handleTextFilterChange('license', newValue as string)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.usage && (
          <div className="[grid-area:usage]">
            <div>{t('common:usage')}</div>
            <MediaUsageSelect
              disabled={isFetchingItems}
              value={getTextFilterValue('usage')}
              onChange={newValue => handleTextFilterChange('usage', newValue)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.createdFrom && !!filteringConfiguration.filtersByName.createdUntil && (
          <div className="ContentManagementMediaItemsTab-filter--creationDate [grid-area:creationDate]">
            <div>{t('common:creationDate')}</div>
            <DateRangeField
              allowClear
              disabled={isFetchingItems}
              disabledDate={determineDisabledDate}
              className="w-full"
              placeholder={[t('common:fromDate'), t('common:untilDate')]}
              value={getDateRangeFilterValues(['createdFrom', 'createdUntil'])}
              onChange={newValues => handleDateRangeFilterChange(['createdFrom', 'createdUntil'], newValues)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.updatedFrom && !!filteringConfiguration.filtersByName.updatedUntil && (
          <div className="[grid-area:updateDate]">
            <div>{t('common:updateDate')}</div>
            <DateRangeField
              allowClear
              disabled={isFetchingItems}
              disabledDate={determineDisabledDate}
              className="w-full"
              placeholder={[t('common:fromDate'), t('common:untilDate')]}
              value={getDateRangeFilterValues(['updatedFrom', 'updatedUntil'])}
              onChange={newValues => handleDateRangeFilterChange(['updatedFrom', 'updatedUntil'], newValues)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.deletedFrom && !!filteringConfiguration.filtersByName.deletedUntil && (
          <div className="[grid-area:deletionDate]">
            <div>{t('common:deletionDate')}</div>
            <DateRangeField
              allowClear
              disabled={isFetchingItems}
              disabledDate={determineDisabledDate}
              className="w-full"
              placeholder={[t('common:fromDate'), t('common:untilDate')]}
              value={getDateRangeFilterValues(['deletedFrom', 'deletedUntil'])}
              onChange={newValues => handleDateRangeFilterChange(['deletedFrom', 'deletedUntil'], newValues)}
            />
          </div>
        )}
        {!!filteringConfiguration.filtersByName.expiresFrom && !!filteringConfiguration.filtersByName.expiresUntil && (
          <div className="[grid-area:expirationDate]">
            <div>{t('common:expirationDate')}</div>
            <DateRangeField
              allowClear
              disabled={isFetchingItems}
              disabledDate={determineDisabledDate}
              className="w-full"
              placeholder={[t('common:fromDate'), t('common:untilDate')]}
              value={getDateRangeFilterValues(['expiresFrom', 'expiresUntil'])}
              onChange={newValues => handleDateRangeFilterChange(['expiresFrom', 'expiresUntil'], newValues)}
            />
          </div>
        )}
      </div>
      <div className="mx-0 my-5 grid [justify-content:end]">
        <SortingSelector
          size="large"
          sorting={sorting.sortingSelectorSorting}
          options={sortingSelectorOptions}
          onChange={handleSortingSelectorChange}
        />
      </div>
      <div className="mx-0 my-5 grid grid-flow-col grid-cols-[repeat(2,auto)] grid-rows-[auto] gap-control-wide phone:grid-flow-row phone:grid-cols-[auto] phone:grid-rows-[repeat(2,auto)] phone:justify-stretch">
        <div className="grid grid-flow-col grid-cols-[repeat(2,auto)] grid-rows-[auto] [justify-content:start] gap-control-wide phone:grid-flow-row phone:grid-cols-[auto] phone:grid-rows-[repeat(2,auto)] phone:justify-stretch">
          {!!isLibraryTab && hasUserPermission(user, permissions.DELETE_PUBLIC_CONTENT) && (
            <Button
              variant="destructive-solid"
              disabled={isFetchingItems || !selectedItemKeys.length}
              onClick={handleDeleteSelectedMediaLibraryItemsClick}
            >
              <DeleteIcon />
              {t('softDeleteItems')}
            </Button>
          )}
          {!!isTrashTab && hasUserPermission(user, permissions.MANAGE_DELETED_PUBLIC_CONTENT) && (
            <Button
              variant="destructive-solid"
              disabled={isFetchingItems || !selectedItemKeys.length}
              onClick={handleDeleteSelectedMediaTrashItemsClick}
            >
              <DeleteIcon />
              {t('hardDeleteItems')}
            </Button>
          )}
          {!!isTrashTab && hasUserPermission(user, permissions.MANAGE_DELETED_PUBLIC_CONTENT) && (
            <Button
              disabled={isFetchingItems || !selectedItemKeys.length}
              onClick={handleRestoreSelectedMediaTrashItemsClick}
            >
              <IconRestore />
              {t('restoreItems')}
            </Button>
          )}
        </div>
        <div className="grid [justify-content:end] phone:justify-stretch">
          {!!isLibraryTab && (
            <Button disabled={isFetchingItems} onClick={handleCreateMediaLibraryItemsClick}>
              {t('common:create')}
            </Button>
          )}
        </div>
      </div>
      <DataTable
        columns={columns}
        getRowId={item => item.key}
        rowSelection={{ selectedRowIds: selectedItemKeys, onChange: handleSelectedRowKeysChange }}
        loading={isFetchingItems}
        data={displayedItems}
        pagination={{ page: paging.values.page, pageSize: paging.values.pageSize, onChange: handlePageChange }}
        className={`ContentManagementMediaItemsTab-table ${tableWithPaginationClassName}`}
      />
      <MediaLibaryItemsModal
        {...mediaLibraryItemsModalState}
        onCreated={handleMediaLibraryItemsModalCreated}
        onUpdated={handleMediaLibraryItemsModalUpdated}
        onClose={handleMediaLibraryItemsModalClose}
      />
      <MediaLibraryItemUsageModal
        {...mediaLibraryItemUsageModalState}
        onClose={handleMediaLibraryItemUsageModalClose}
      />
    </div>
  );
}

export default ContentManagementMediaItemsTab;

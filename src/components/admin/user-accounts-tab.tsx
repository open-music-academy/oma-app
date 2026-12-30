import type { AdminAreaExternalAccount, AdminAreaUser, StoragePlan } from '../../ui/client-types.ts';
import type { TFunction } from 'i18next';
import type { Role } from '../../domain/constants.ts';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import UsedStorage from '../used-storage.tsx';
import { useUser } from '../user-context.tsx';
import FilterInput from '../filter-input.tsx';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import UserRoleInfo from '../user-role-info.tsx';
import { ROLE } from '../../domain/constants.ts';
import EditIcon from '../icons/general/edit-icon.tsx';
import { useDateFormat } from '../locale-context.tsx';
import CloseIcon from '../icons/general/close-icon.tsx';
import StoragePlanSelect from './storage-plan-select.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import { ensureIsExcluded } from '../../utils/array-utils.ts';
import SettingsIcon from '../icons/main-menu/settings-icon.tsx';
import UserApiClient from '../../api-clients/user-api-client.ts';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { confirmAllOwnedRoomsDelete } from '../confirmation-dialogs.tsx';
import React, { Fragment, useCallback, useEffect, useId, useState } from 'react';
import StoragePlanApiClient from '../../api-clients/storage-plan-api-client.ts';
import UserAccountLockedStateEditor from './user-account-locked-state-editor.tsx';
import { DataTable, type DataTableColumn, type DataTableColumnMeta } from '../data-table.tsx';
import { Tabs } from '../tabs.tsx';
import { Tag } from '../tag.tsx';
import { Modal } from '../modal.tsx';
import { Select } from '../select.tsx';
import { Radio, type RadioChangeEvent } from '../radio.tsx';
import { toast } from 'sonner';
import { Dropdown } from '../dropdown.tsx';

import { Tooltip } from '../tooltip.tsx';

import { Button } from '../ui/button.tsx';
import { modalClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

const TABLE = {
  activeAccounts: 'active-accounts',
  closedAccounts: 'closed-accounts',
  externalAccounts: 'external-accounts',
  unconfirmedAccounts: 'unconfirmed-accounts',
  accountsWithStorage: 'accounts-with-storage'
};

const BATCH_ACTION_TYPE = {
  assignRole: 'assign-role',
  assignStoragePlan: 'assign-storage-plan'
};

const roleWeights = new Map(Object.values(ROLE).map((role, index) => [role, index]));

const getRoleWeight = (role: Role) => roleWeights.get(role) ?? Number.MAX_VALUE;

const getRoleOptions = (t: TFunction) => {
  return Object.values(ROLE).map(role => ({
    label: <div className="grid grid-flow-row text-(length:--oma-font-size-sm)">{t(`common:role_${role}`)}</div>,
    value: role
  }));
};

const getBatchRoleOptions = (t: TFunction) =>
  Object.values(ROLE).map(role => ({ label: t(`common:role_${role}`), value: role }));

const DEFAULT_BATCH_ROLE = ROLE.user;
const DEFAULT_BATCH_ACTION_TYPE = BATCH_ACTION_TYPE.assignRole;

type AccountTableItem = AdminAreaUser & { key: string; storagePlan: StoragePlan | null };

type ExternalAccountTableItem = AdminAreaExternalAccount & { key: string; connectedUser: AccountTableItem | null };

type TableItem = AccountTableItem | ExternalAccountTableItem;

function createTableItemSubsets(
  users: AdminAreaUser[],
  externalAccounts: AdminAreaExternalAccount[],
  storagePlans: StoragePlan[]
) {
  const accountTableItemsById = new Map<string, AccountTableItem>();
  const storagePlansById = new Map(storagePlans.map(plan => [plan._id, plan]));

  const activeAccountsTableItems: AccountTableItem[] = [];
  const closedAccountsTableItems: AccountTableItem[] = [];
  const unconfirmedAccountsTableItems: AccountTableItem[] = [];
  const externalAccountsTableItems: ExternalAccountTableItem[] = [];
  const accountsWithStorageTableItems: AccountTableItem[] = [];

  for (const user of users) {
    const accountTableItem = {
      ...user,
      key: user._id,
      storagePlan: storagePlansById.get(user.storage.planId!) || null
    };

    if (user.accountClosedOn) {
      closedAccountsTableItems.push(accountTableItem);
    } else if (user.expiresOn) {
      unconfirmedAccountsTableItems.push(accountTableItem);
    } else {
      activeAccountsTableItems.push(accountTableItem);
    }

    if (user.storage.planId || user.storage.usedBytes || user.storage.reminders.length) {
      accountsWithStorageTableItems.push(accountTableItem);
    }

    accountTableItemsById.set(user._id, accountTableItem);
  }

  for (const externalAccount of externalAccounts) {
    const accountTableItem = {
      ...externalAccount,
      key: externalAccount._id,
      connectedUser: accountTableItemsById.get(externalAccount.userId!) || null
    };

    externalAccountsTableItems.push(accountTableItem);
  }

  return {
    accountTableItemsById,
    activeAccountsTableItems,
    closedAccountsTableItems,
    unconfirmedAccountsTableItems,
    externalAccountsTableItems,
    accountsWithStorageTableItems
  };
}

// The search looks at the columns of both kinds of tables
type SearchableTableItem = Partial<
  Pick<AccountTableItem, 'displayName' | 'email'> &
    Pick<ExternalAccountTableItem, 'providerKey' | 'externalUserId' | 'connectedUser'>
>;

const filterTableItems = <Item extends TableItem>(items: Item[], filterText: string) => {
  return filterText
    ? items.filter(tableItem => {
        const item: SearchableTableItem = tableItem;
        const text = filterText.toLowerCase();
        return (
          item.displayName?.toLowerCase().includes(text)
          || item.email?.toLowerCase().includes(text)
          || item.providerKey?.toLowerCase().includes(text)
          || item.externalUserId?.toLowerCase().includes(text)
          || item.connectedUser?.displayName.toLowerCase().includes(text)
        );
      })
    : items;
};

type MinScreen = DataTableColumnMeta['minScreen'];

function UserAccountsTab() {
  const executingUser = useUser();
  const { formatDate } = useDateFormat();
  const [users, setUsers] = useState<AdminAreaUser[]>([]);
  const { t } = useTranslation('userAccountsTab');
  const [isSaving, setIsSaving] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [storagePlans, setStoragePlans] = useState<StoragePlan[]>([]);
  const [usersById, setUsersById] = useState(new Map<string, AdminAreaUser>());
  const [isBatchSaving, setIsBatchSaving] = useState(false);
  const [externalAccounts, setExternalAccounts] = useState<AdminAreaExternalAccount[]>([]);
  const userApiClient = useSessionAwareApiClient(UserApiClient);
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const [selectedAccountKeys, setSelectedAccountKeys] = useState<string[]>([]);
  const [currentTable, setCurrentTable] = useState(TABLE.activeAccounts);
  const [accountTableItemsById, setAccountTableItemsById] = useState<Map<string, AccountTableItem>>(new Map());
  const storagePlanApiClient = useSessionAwareApiClient(StoragePlanApiClient);
  const [currentBatchStoragePlan, setCurrentBatchStoragePlan] = useState<string | null>(null);
  const [closedAccountsTableItems, setClosedAccountsTableItems] = useState<AccountTableItem[]>([]);
  const [activeAccountsTableItems, setActiveAccountsTableItems] = useState<AccountTableItem[]>([]);
  const [currentBatchRole, setCurrentBatchRole] = useState<Role>(DEFAULT_BATCH_ROLE);
  const batchRoleHeaderId = useId();
  const [externalAccountsTableItems, setExternalAccountsTableItems] = useState<ExternalAccountTableItem[]>([]);
  const [unconfirmedAccountsTableItems, setPendingAccountsTableItems] = useState<AccountTableItem[]>([]);
  const [isBatchProcessingModalOpen, setIsBatchProcessingModalOpen] = useState(false);
  const [accountsWithStorageTableItems, setAccountsWithStorageTableItems] = useState<AccountTableItem[]>([]);
  const [currentBatchActionType, setCurrentBatchActionType] = useState(DEFAULT_BATCH_ACTION_TYPE);

  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [usersResponse, externalAccountsResponse, storagePlansResponse] = await Promise.all([
        userApiClient.getUsers(),
        userApiClient.getExternalAccounts(),
        storagePlanApiClient.getAllStoragePlans(false)
      ]);
      setUsers(usersResponse.users);
      setExternalAccounts(externalAccountsResponse.externalAccounts);
      setStoragePlans(storagePlansResponse);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsLoading(false);
    }
  }, [userApiClient, storagePlanApiClient, t]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    const tableItemSubsets = createTableItemSubsets(users, externalAccounts, storagePlans);

    setUsersById(new Map(users.map(user => [user._id, user])));
    setAccountTableItemsById(tableItemSubsets.accountTableItemsById);
    setActiveAccountsTableItems(filterTableItems(tableItemSubsets.activeAccountsTableItems, filterText));
    setClosedAccountsTableItems(filterTableItems(tableItemSubsets.closedAccountsTableItems, filterText));
    setExternalAccountsTableItems(filterTableItems(tableItemSubsets.externalAccountsTableItems, filterText));
    setSelectedAccountKeys(oldKeys => oldKeys.filter(key => tableItemSubsets.accountTableItemsById.has(key)));
    setPendingAccountsTableItems(filterTableItems(tableItemSubsets.unconfirmedAccountsTableItems, filterText));
    setAccountsWithStorageTableItems(filterTableItems(tableItemSubsets.accountsWithStorageTableItems, filterText));
  }, [users, externalAccounts, storagePlans, filterText]);

  const changeUserRole = async (userId: string, newRole: Role, isBatch: boolean) => {
    setIsSaving(true);
    setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? { ...user, role: newRole } : user)));

    let errorThrown = null;
    try {
      await userApiClient.saveUserRole({ userId, role: newRole });
      if (!isBatch) {
        toast.success(t('common:changesSavedSuccessfully'));
      }
    } catch (error) {
      errorThrown = error;
    } finally {
      setIsSaving(false);
    }

    if (errorThrown) {
      if (isBatch) {
        throw errorThrown;
      } else {
        handleApiError({ error: errorThrown, logger, t });
        refreshData();
      }
    }
  };

  const changeStoragePlan = async (userId: string, newStoragePlanId: string | null, isBatch = false) => {
    setIsSaving(true);
    setUsers(oldUsers =>
      oldUsers.map(user =>
        user._id === userId ? { ...user, storage: { ...user.storage, plan: newStoragePlanId } } : user
      )
    );

    let errorThrown = null;
    try {
      const updatedStorage = await userApiClient.saveUserStoragePlan({
        userId,
        storagePlanId: newStoragePlanId || null
      });
      setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? { ...user, storage: updatedStorage } : user)));
      if (!isBatch) {
        toast.success(t('common:changesSavedSuccessfully'));
      }
    } catch (error) {
      errorThrown = error;
    } finally {
      setIsSaving(false);
    }

    if (errorThrown) {
      if (isBatch) {
        throw errorThrown;
      } else {
        handleApiError({ error: errorThrown, logger, t });
        refreshData();
      }
    }
  };

  const handleUserRoleChange = (userId: string, newRole: Role) => {
    return changeUserRole(userId, newRole, false);
  };

  const handleUserAccountLockedOnChange = async (userId: string, newAccountLockedOn: string | null) => {
    setIsSaving(true);
    setUsers(oldUsers =>
      oldUsers.map(user => (user._id === userId ? { ...user, accountLockedOn: newAccountLockedOn } : user))
    );

    try {
      const updatedUser = await userApiClient.saveUserAccountLockedOnState({
        userId,
        accountLockedOn: newAccountLockedOn
      });
      setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? updatedUser : user)));
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
      refreshData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveExternalAccountClick = async (externalAccountId: string) => {
    setIsSaving(true);
    setExternalAccounts(oldAccounts => oldAccounts.filter(account => account._id !== externalAccountId));

    try {
      await userApiClient.deleteExternalAccount({ externalAccountId });
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
      refreshData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleStoragePlanChange = (userId: string, newStoragePlanId: string) => {
    return changeStoragePlan(userId, newStoragePlanId);
  };

  const handleAddReminderClick = async (userId: string) => {
    setIsSaving(true);
    setUsers(oldUsers =>
      oldUsers.map(user => {
        return user._id === userId
          ? {
              ...user,
              storage: {
                ...user.storage,
                reminders: [
                  ...user.storage.reminders,
                  {
                    timestamp: new Date().toISOString(),
                    createdBy: executingUser!._id
                  }
                ]
              }
            }
          : user;
      })
    );

    try {
      const updatedStorage = await userApiClient.addUserStorageReminder({ userId });
      setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? { ...user, storage: updatedStorage } : user)));
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
      refreshData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveRemindersClick = async (userId: string) => {
    setIsSaving(true);
    setUsers(oldUsers =>
      oldUsers.map(user => {
        return user._id === userId
          ? {
              ...user,
              storage: {
                ...user.storage,
                reminders: []
              }
            }
          : user;
      })
    );

    try {
      const updatedStorage = await userApiClient.deleteAllUserStorageReminders({ userId });
      setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? { ...user, storage: updatedStorage } : user)));
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
      refreshData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAllOwnedRoomsClick = (userId: string) => {
    const displayName = usersById.get(userId)?.displayName || null;
    confirmAllOwnedRoomsDelete(t, displayName!, async () => {
      setIsSaving(true);
      setUsers(oldUsers =>
        oldUsers.map(user => {
          return user._id === userId
            ? {
                ...user,
                storage: {
                  ...user.storage,
                  usedBytes: 0,
                  reminders: []
                }
              }
            : user;
        })
      );

      try {
        await roomApiClient.deleteAllRoomsOwnedByUser({ userId });
        const updatedStorage = await userApiClient.deleteAllUserStorageReminders({ userId });
        setUsers(oldUsers => oldUsers.map(user => (user._id === userId ? { ...user, storage: updatedStorage } : user)));
        toast.success(t('common:changesSavedSuccessfully'));
      } catch (error) {
        handleApiError({ error, logger, t });
        refreshData();
      } finally {
        setIsSaving(false);
      }
    });
  };

  const handleProcessAllSelectedItems = () => {
    setCurrentBatchActionType(DEFAULT_BATCH_ACTION_TYPE);
    setCurrentBatchRole(DEFAULT_BATCH_ROLE);
    setCurrentBatchStoragePlan(null);
    setIsBatchProcessingModalOpen(true);
  };

  const handleCurrentBatchActionTypeChange = (event: RadioChangeEvent) => {
    const newBatchAction = event.target.value as string;
    setCurrentBatchActionType(newBatchAction);
    if (newBatchAction === BATCH_ACTION_TYPE.assignRole) {
      setCurrentBatchStoragePlan(null);
    } else {
      setCurrentBatchRole(DEFAULT_BATCH_ROLE);
    }
  };

  const handleBatchProcessingModalCancel = () => {
    setIsBatchProcessingModalOpen(false);
  };

  const handleBatchProcessingModalOk = async () => {
    let actionExecutor: (userId: string) => unknown;
    switch (currentBatchActionType) {
      case BATCH_ACTION_TYPE.assignRole:
        actionExecutor = (userId: string) => {
          if (userId !== executingUser!._id) {
            changeUserRole(userId, currentBatchRole, true);
          }
        };
        break;
      case BATCH_ACTION_TYPE.assignStoragePlan:
        actionExecutor = (userId: string) => changeStoragePlan(userId, currentBatchStoragePlan, true);
        break;
      default:
        throw new Error(`Invalid batch action type ${currentBatchActionType}`);
    }

    try {
      setIsBatchSaving(true);
      for (const userId of selectedAccountKeys) {
        await actionExecutor(userId);
      }
      toast.success(t('common:changesSavedSuccessfully'));
      setIsBatchProcessingModalOpen(false);
    } catch (error) {
      handleApiError({ error, logger, t });
      refreshData();
    } finally {
      setIsBatchSaving(false);
    }
  };

  const renderDisplayName = (item: AccountTableItem) => {
    return <a href={routes.getUserProfileUrl(item.key)}>{item.displayName}</a>;
  };

  const renderConnectedUser = (connectedUser: AccountTableItem | null) => {
    return connectedUser ? renderDisplayName(connectedUser) : '';
  };

  const renderEmail = (email: string | null) => {
    return <a href={`mailto:${encodeURI(email!)}`}>{email}</a>;
  };

  const renderRole = (item: AccountTableItem) => {
    return (
      <Select
        style={{ width: '100%' }}
        value={item.role}
        options={getRoleOptions(t)}
        disabled={item._id === executingUser!._id}
        onChange={newRole => handleUserRoleChange(item._id, newRole as Role)}
      />
    );
  };

  const renderAccountLockedOn = (item: AccountTableItem) => {
    const userId = item.key;

    return (
      <UserAccountLockedStateEditor
        userAccountLockedOn={item.accountLockedOn}
        onAccountLockedOnChange={newAccountLockedOn => handleUserAccountLockedOnChange(userId, newAccountLockedOn)}
      />
    );
  };

  const renderStorage = (item: AccountTableItem) => {
    const userId = item.key;

    return (
      <StoragePlanSelect
        storagePlans={storagePlans}
        value={item.storage.planId}
        onChange={newPlanId => handleStoragePlanChange(userId, newPlanId!)}
      />
    );
  };

  const renderStorageSpace = (item: AccountTableItem) => {
    return <UsedStorage usedBytes={item.storage.usedBytes} maxBytes={item.storagePlan?.maxBytes || 0} />;
  };

  const renderReminders = (item: AccountTableItem) => {
    if (!item.storage.reminders.length) {
      return null;
    }

    return (
      <ol className="m-0 p-0 text-(length:--oma-font-size-sm) [list-style:none]">
        {item.storage.reminders.map(reminder => (
          <li key={reminder.timestamp}>
            {formatDate(reminder.timestamp)} ({usersById.get(reminder.createdBy)?.displayName || t('common:unknown')})
          </li>
        ))}
      </ol>
    );
  };

  const renderExternalAccountsTableActions = (item: ExternalAccountTableItem) => {
    const externalAccountId = item.key;

    return (
      <div className="flex items-center justify-center">
        <DeleteButton onClick={() => handleRemoveExternalAccountClick(externalAccountId)} />
      </div>
    );
  };

  const renderAccountsWithStorageTableActions = (item: AccountTableItem) => {
    const userId = item.key;
    const menuItems = [
      {
        key: 'addReminder',
        label: <div onClick={() => handleAddReminderClick(userId)}>{t('addReminder')}</div>
      }
    ];

    if (item.storage.reminders.length) {
      menuItems.push({
        key: 'removeReminders',
        label: <div onClick={() => handleRemoveRemindersClick(userId)}>{t('removeReminders')}</div>
      });
    }

    menuItems.push({
      key: 'deleteRooms',
      label: (
        <Tooltip title={t('deleteRoomsTooltip')}>
          <div className="text-destructive" onClick={() => handleDeleteAllOwnedRoomsClick(userId)}>
            {t('deleteRooms')}
          </div>
        </Tooltip>
      )
    });

    return (
      <div className="flex items-center justify-center">
        <Dropdown items={menuItems} placement="bottomRight">
          <Button variant="link" size="icon">
            <SettingsIcon />
          </Button>
        </Dropdown>
      </div>
    );
  };

  const renderAccountClosedOn = (accountClosedOn: string | null) => {
    return <span>{formatDate(accountClosedOn)}</span>;
  };

  const renderRoleHeader = () => {
    return (
      <span className="inline-grid grid-flow-col gap-[0.5em]">
        <span>{t('role')}</span>
        <UserRoleInfo />
      </span>
    );
  };

  const displayNameColumn: DataTableColumn<AccountTableItem> = {
    id: 'displayName',
    header: () => t('common:displayName'),
    accessorFn: x => x.displayName,
    sortFn: 'text',
    cell: ({ row }) => renderDisplayName(row.original)
  };

  const emailColumn: DataTableColumn<AccountTableItem> = {
    id: 'email',
    header: () => t('common:email'),
    accessorFn: x => x.email,
    sortFn: 'text',
    cell: ({ row }) => renderEmail(row.original.email)
  };

  const storageColumn = (minScreen: MinScreen): DataTableColumn<AccountTableItem> => ({
    id: 'storage',
    header: () => t('common:storage'),
    accessorFn: x => x.storagePlan?.name || '',
    sortFn: 'text',
    cell: ({ row }) => renderStorage(row.original),
    meta: { minScreen }
  });

  const dateColumn = <Item extends { [K in Key]?: string | Date | null }, Key extends string>(
    key: Key,
    headerKey: string,
    minScreen: MinScreen
  ): DataTableColumn<Item> => ({
    id: key,
    header: () => t(headerKey),
    accessorFn: x => x[key] || '',
    sortFn: 'basic',
    cell: ({ row }) => formatDate(row.original[key]),
    meta: { minScreen }
  });

  const activeAccountsTableColumns: DataTableColumn<AccountTableItem>[] = [
    displayNameColumn,
    emailColumn,
    dateColumn('lastLoggedInOn', 'lastLogin', 'lg'),
    {
      id: 'accountLockedOn',
      header: () => t('accountLocked'),
      accessorFn: x => x.accountLockedOn || '',
      sortFn: 'basic',
      cell: ({ row }) => renderAccountLockedOn(row.original),
      meta: { minScreen: 'md' }
    },
    {
      id: 'role',
      header: renderRoleHeader,
      accessorFn: x => getRoleWeight(x.role),
      sortFn: 'basic',
      cell: ({ row }) => renderRole(row.original),
      meta: { width: 140 }
    },
    storageColumn('lg')
  ];

  const unconfirmedAccountsTableColumns: DataTableColumn<AccountTableItem>[] = [
    displayNameColumn,
    emailColumn,
    dateColumn('expiresOn', 'expiryDate', 'lg')
  ];

  const externalAccountsTableColumns: DataTableColumn<ExternalAccountTableItem>[] = [
    {
      id: 'providerKey',
      header: () => t('providerKey'),
      accessorFn: x => x.providerKey,
      sortFn: 'text'
    },
    {
      id: 'externalUserId',
      header: () => t('externalUserId'),
      accessorFn: x => x.externalUserId,
      sortFn: 'text'
    },
    {
      id: 'connectedUser',
      header: () => t('connectedUser'),
      accessorFn: x => x.connectedUser?.displayName || '',
      sortFn: 'text',
      cell: ({ row }) => renderConnectedUser(row.original.connectedUser)
    },
    dateColumn('expiresOn', 'expiryDate', 'lg'),
    dateColumn('lastLoggedInOn', 'lastLogin', 'lg'),
    {
      id: 'actions',
      header: () => t('common:actions'),
      cell: ({ row }) => renderExternalAccountsTableActions(row.original),
      meta: { minScreen: 'lg' }
    }
  ];

  const accountsWithStorageTableColumns: DataTableColumn<AccountTableItem>[] = [
    displayNameColumn,
    emailColumn,
    storageColumn('md'),
    {
      id: 'storageSpace',
      header: () => t('storageSpace'),
      accessorFn: x => {
        if (!x.storage.usedBytes) {
          return 0;
        }

        if (!x.storagePlan?.maxBytes) {
          return 1 + x.storage.usedBytes;
        }

        return x.storage.usedBytes / x.storagePlan.maxBytes;
      },
      sortFn: 'basic',
      cell: ({ row }) => renderStorageSpace(row.original),
      meta: { minScreen: 'md' }
    },
    {
      id: 'reminders',
      header: () => t('reminders'),
      accessorFn: x => x.storage.reminders.length,
      sortFn: 'basic',
      cell: ({ row }) => renderReminders(row.original),
      meta: { minScreen: 'lg' }
    },
    {
      id: 'actions',
      header: () => t('common:actions'),
      cell: ({ row }) => renderAccountsWithStorageTableActions(row.original),
      meta: { minScreen: 'lg' }
    }
  ];

  const closedAccountsTableColumns: DataTableColumn<AccountTableItem>[] = [
    displayNameColumn,
    emailColumn,
    {
      id: 'accountClosedOn',
      header: () => t('accountClosedOn'),
      accessorFn: x => x.accountClosedOn,
      sortFn: 'basic',
      cell: ({ row }) => renderAccountClosedOn(row.original.accountClosedOn)
    }
  ];

  const renderTable = <Item extends TableItem>(
    dataSource: Item[],
    columns: DataTableColumn<Item>[],
    allowSelection: boolean
  ) => {
    const rowSelection = allowSelection
      ? { selectedRowIds: selectedAccountKeys, onChange: setSelectedAccountKeys, preserveSelected: true }
      : undefined;

    return (
      <div className="pt-[30px]">
        <DataTable
          getRowId={item => item.key}
          rowSelection={rowSelection}
          data={dataSource}
          columns={columns}
          pagination="local"
          loading={isLoading || isSaving}
          loadingDelay={500}
        />
      </div>
    );
  };

  const views = [
    {
      key: TABLE.activeAccounts,
      label: t('activeAccounts'),
      tabContent: renderTable(activeAccountsTableItems, activeAccountsTableColumns, true)
    },
    {
      key: TABLE.accountsWithStorage,
      label: t('accountsWithStorage'),
      tabContent: renderTable(accountsWithStorageTableItems, accountsWithStorageTableColumns, true)
    },
    {
      key: TABLE.unconfirmedAccounts,
      label: t('unconfirmedAccounts'),
      tabContent: renderTable(unconfirmedAccountsTableItems, unconfirmedAccountsTableColumns, false)
    },
    {
      key: TABLE.closedAccounts,
      label: t('closedAccounts'),
      tabContent: renderTable(closedAccountsTableItems, closedAccountsTableColumns, false)
    },
    {
      key: TABLE.externalAccounts,
      label: t('externalAccounts'),
      tabContent: renderTable(externalAccountsTableItems, externalAccountsTableColumns, false)
    }
  ];

  const options = views.map(view => ({ value: view.key, label: view.label }));
  const tabs = views.map(view => ({ key: view.key, children: view.tabContent }));

  return (
    <div className="UserAccountsTab">
      {!!selectedAccountKeys.length && (
        <div className="flex flex-wrap items-baseline pb-[calc(2*var(--oma-content-padding))]">
          {selectedAccountKeys.map(key => (
            <Tag
              key={key}
              closable
              closeIcon={<CloseIcon />}
              variant="pill-selected"
              onClose={() => setSelectedAccountKeys(ensureIsExcluded(selectedAccountKeys, key))}
            >
              {accountTableItemsById.get(key)!.displayName}
            </Tag>
          ))}
          {!!selectedAccountKeys.length && (
            <a
              className="inline-grid grid-flow-col gap-1 pl-3 text-(length:--oma-font-size-sm) select-none"
              onClick={() => handleProcessAllSelectedItems()}
            >
              <EditIcon />
              <span>{t('processAll')}</span>
            </a>
          )}
          {selectedAccountKeys.length > 1 && (
            <a
              className="inline-grid grid-flow-col gap-1 pl-3 text-(length:--oma-font-size-sm) select-none"
              onClick={() => setSelectedAccountKeys([])}
            >
              <CloseIcon />
              <span>{t('common:removeAll')}</span>
            </a>
          )}
        </div>
      )}
      <div className="grid grid-cols-[auto_1fr] grid-rows-[auto] justify-items-end gap-control-wide">
        <RadioGroup
          className="col-1 row-1 block not-desktop:hidden"
          options={options}
          value={currentTable}
          onChange={event => setCurrentTable(event.target.value as string)}
          optionType="button"
          buttonStyle="solid"
        />
        <Select
          className="col-1 row-1 hidden min-w-[200px] not-desktop:block"
          options={options}
          value={currentTable}
          onChange={value => setCurrentTable(value as string)}
        />
        <FilterInput
          value={filterText}
          className="col-2 row-1 max-w-[320px]"
          onChange={event => setFilterText(event.target.value)}
        />
      </div>
      <Tabs activeKey={currentTable} items={tabs} renderTabBar={() => null} />
      <Modal
        className={modalClassName}
        okText={t('processAll')}
        open={isBatchProcessingModalOpen}
        title={t('batchProcessingModalTitle')}
        okButtonProps={{ loading: isBatchSaving }}
        onOk={handleBatchProcessingModalOk}
        onCancel={handleBatchProcessingModalCancel}
      >
        <div className="mx-0 my-page">
          <div className="mb-2.5">
            {t('batchProcessingModalHeader', { selectedItemCount: selectedAccountKeys.length })}
          </div>
          <RadioGroup
            className="UserAccountsTab-batchProcessingModalActionTypeRadioGroup"
            value={currentBatchActionType}
            onChange={handleCurrentBatchActionTypeChange}
          >
            <RadioButton value={BATCH_ACTION_TYPE.assignRole}>{t('batchActionType_assignRole')}</RadioButton>
            <RadioButton value={BATCH_ACTION_TYPE.assignStoragePlan}>
              {t('batchActionType_assignStoragePlan')}
            </RadioButton>
          </RadioGroup>
          {currentBatchActionType === BATCH_ACTION_TYPE.assignRole && (
            <Fragment>
              <div id={batchRoleHeaderId} className="mt-5">
                {t('batchProcessingModalRoleSelectHeader', { selectedItemCount: selectedAccountKeys.length })}
              </div>
              <div className="UserAccountsTab-batchProcessingModalSelect UserAccountsTab-batchProcessingModalSelect--roles mt-2.5">
                <Select
                  aria-labelledby={batchRoleHeaderId}
                  className="w-full"
                  options={getBatchRoleOptions(t)}
                  value={currentBatchRole}
                  onChange={role => setCurrentBatchRole(role as Role)}
                />
              </div>
            </Fragment>
          )}
          {currentBatchActionType === BATCH_ACTION_TYPE.assignStoragePlan && (
            <Fragment>
              <div className="mt-5">
                {t('batchProcessingModalStoragePlanSelectHeader', { selectedItemCount: selectedAccountKeys.length })}
              </div>
              <div className="mt-2.5">
                <StoragePlanSelect
                  storagePlans={storagePlans}
                  value={currentBatchStoragePlan}
                  onChange={setCurrentBatchStoragePlan}
                />
              </div>
            </Fragment>
          )}
        </div>
      </Modal>
    </div>
  );
}

export default UserAccountsTab;

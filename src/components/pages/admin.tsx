import { Tabs } from '../tabs.tsx';
import React, { useState } from 'react';
import Restricted from '../restricted.ts';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import UserRoleInfo from '../user-role-info.tsx';
import { IconTool } from '../icons/icons.tsx';
import { useRequest } from '../request-context.ts';
import { useBeforeunload } from 'react-beforeunload';
import permissions from '../../domain/permissions.ts';
import UsersIcon from '../icons/main-menu/users-icon.tsx';
import PrivateIcon from '../icons/general/private-icon.tsx';
import UserAccountsTab from '../admin/user-accounts-tab.tsx';
import StoragePlansTab from '../admin/storage-plans-tab.tsx';
import AdminSettingsTab from '../admin/admin-settings-tab.tsx';
import IconSettings from '../icons/main-menu/settings-icon.tsx';
import { confirmDiscardUnsavedChanges } from '../confirmation-dialogs.tsx';
import TechnicalMaintenanceTab from '../admin/technical-maintenance-tab.tsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const TABS = {
  settings: 'settings',
  userAccounts: 'user-accounts',
  storagePlans: 'storage-plans',
  technicalMaintenance: 'technical-maintenance'
};

const determineTab = (query: string | undefined): string =>
  Object.values(TABS).find(val => val === query) || Object.keys(TABS)[0];

function Admin() {
  const request = useRequest();
  const { t } = useTranslation('admin');
  const [isCurrentTabDirty, setIsCurrentTabDirty] = useState(false);
  const [currentTab, setCurrentTab] = useState(determineTab(request.query.tab));

  useBeforeunload(event => {
    if (isCurrentTabDirty) {
      event.preventDefault();
    }
  });

  const changeTab = (tab: string) => {
    setCurrentTab(tab);
    setIsCurrentTabDirty(false);
    history.replaceState(null, '', routes.getAdminUrl({ tab }));
  };

  const handleTabChange = (newKey: string) => {
    if (isCurrentTabDirty) {
      confirmDiscardUnsavedChanges(t, () => changeTab(newKey));
    } else {
      changeTab(newKey);
    }
  };

  const items = [
    {
      key: TABS.settings,
      icon: <IconSettings />,
      label: t('common:settings'),
      children: (
        <div className="pt-[30px]">
          <AdminSettingsTab onDirtyStateChange={setIsCurrentTabDirty} />
        </div>
      )
    },
    {
      key: TABS.userAccounts,
      icon: <UsersIcon />,
      label: t('userAccountsTabTitle'),
      children: (
        <div className="pt-[30px]">
          <UserAccountsTab />
        </div>
      )
    },
    {
      key: TABS.storagePlans,
      icon: <PrivateIcon />,
      label: t('storagePlansTabTitle'),
      children: (
        <div className="pt-[30px]">
          <StoragePlansTab />
        </div>
      )
    },
    {
      key: TABS.technicalMaintenance,
      icon: <IconTool />,
      label: t('technicalMaintenanceTabTitle'),
      children: (
        <div className="pt-[30px]">
          <TechnicalMaintenanceTab />
        </div>
      )
    }
  ];

  return (
    <PageTemplate>
      <div className="AdminPage">
        <h1 className={pageTitleWithSubtitleClassName}>{t('pageNames:admin')}</h1>
        <div className={pageSubtitleClassName}>
          <div>{t('pageSubtitle')}</div>
          <UserRoleInfo />
        </div>
        <Restricted to={[permissions.MANAGE_USERS, permissions.MANAGE_SETUP, permissions.BATCH_PROCESS_DATA]}>
          <Tabs
            className="pt-[50px]"
            type="line"
            size="middle"
            activeKey={currentTab}
            onChange={handleTabChange}
            destroyInactiveTabPane
            items={items}
          />
        </Restricted>
      </div>
    </PageTemplate>
  );
}

export default Admin;

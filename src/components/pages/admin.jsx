import { Tabs } from '../tabs.tsx';
import React, { useState } from 'react';
import Restricted from '../restricted.js';
import routes from '../../utils/routes.js';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import UserRoleInfo from '../user-role-info.jsx';
import { IconTool } from '../icons/icons.tsx';
import { useRequest } from '../request-context.js';
import { useBeforeunload } from 'react-beforeunload';
import permissions from '../../domain/permissions.js';
import UsersIcon from '../icons/main-menu/users-icon.jsx';
import PrivateIcon from '../icons/general/private-icon.jsx';
import UserAccountsTab from '../admin/user-accounts-tab.jsx';
import StoragePlansTab from '../admin/storage-plans-tab.jsx';
import AdminSettingsTab from '../admin/admin-settings-tab.jsx';
import IconSettings from '../icons/main-menu/settings-icon.jsx';
import { confirmDiscardUnsavedChanges } from '../confirmation-dialogs.jsx';
import TechnicalMaintenanceTab from '../admin/technical-maintenance-tab.jsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const TABS = {
  settings: 'settings',
  userAccounts: 'user-accounts',
  storagePlans: 'storage-plans',
  technicalMaintenance: 'technical-maintenance'
};

const determineTab = query => Object.values(TABS).find(val => val === query) || Object.keys(TABS)[0];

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

  const changeTab = tab => {
    setCurrentTab(tab);
    setIsCurrentTabDirty(false);
    history.replaceState(null, '', routes.getAdminUrl({ tab }));
  };

  const handleTabChange = newKey => {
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
        <div className="Tabs-tabPane">
          <AdminSettingsTab onDirtyStateChange={setIsCurrentTabDirty} />
        </div>
      )
    },
    {
      key: TABS.userAccounts,
      icon: <UsersIcon />,
      label: t('userAccountsTabTitle'),
      children: (
        <div className="Tabs-tabPane">
          <UserAccountsTab />
        </div>
      )
    },
    {
      key: TABS.storagePlans,
      icon: <PrivateIcon />,
      label: t('storagePlansTabTitle'),
      children: (
        <div className="Tabs-tabPane">
          <StoragePlansTab />
        </div>
      )
    },
    {
      key: TABS.technicalMaintenance,
      icon: <IconTool aria-label="tool" />,
      label: t('technicalMaintenanceTabTitle'),
      children: (
        <div className="Tabs-tabPane">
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
            className="Tabs"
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

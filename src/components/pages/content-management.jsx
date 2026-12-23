import { Tabs } from '../tabs.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import UserRoleInfo from '../user-role-info.jsx';
import React, { useMemo, useState } from 'react';
import { useRequest } from '../request-context.js';
import IconFile from '../icons/general/file-icon.jsx';
import { TAB } from '../content-management/constants.js';
import DeleteIcon from '../icons/general/delete-icon.jsx';
import { IconCategory2, IconBuildingBank } from '../icons/icons.tsx';
import ContentManagementDocumentsTab from '../content-management/content-management-documents-tab.jsx';
import ContentManagementMediaItemsTab from '../content-management/content-management-media-items-tab.jsx';
import ContentManagementDocumentCategoriesTab from '../content-management/content-management-document-categories-tab.jsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const determineTab = query => Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

function ContentManagement() {
  const request = useRequest();
  const { t } = useTranslation('contentManagement');
  const [currentTab, setCurrentTab] = useState(determineTab(request.query.tab));

  const tabItems = useMemo(
    () => [
      {
        key: TAB.documents,
        icon: <IconFile />,
        label: t('documentsTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <ContentManagementDocumentsTab />
          </div>
        )
      },
      {
        key: TAB.documentCategories,
        icon: <IconCategory2 />,
        label: t('documentCategoriesTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <ContentManagementDocumentCategoriesTab />
          </div>
        )
      },
      {
        key: TAB.mediaLibrary,
        icon: <IconBuildingBank />,
        label: t('mediaLibraryTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <ContentManagementMediaItemsTab tab={TAB.mediaLibrary} />
          </div>
        )
      },
      {
        key: TAB.mediaTrash,
        icon: <DeleteIcon />,
        label: t('mediaTrashTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <ContentManagementMediaItemsTab tab={TAB.mediaTrash} />
          </div>
        )
      }
    ],
    [t]
  );

  return (
    <PageTemplate>
      <div className="ContentManagementPage">
        <h1 className={pageTitleWithSubtitleClassName}>{t('pageNames:contentManagement')}</h1>
        <div className={pageSubtitleClassName}>
          <div>{t('pageSubtitle')}</div>
          <UserRoleInfo />
        </div>
        <Tabs
          type="line"
          size="middle"
          className="Tabs"
          items={tabItems}
          activeKey={currentTab}
          destroyInactiveTabPane
          onChange={setCurrentTab}
        />
      </div>
    </PageTemplate>
  );
}

export default ContentManagement;

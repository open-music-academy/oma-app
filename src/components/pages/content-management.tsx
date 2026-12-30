import { Tabs } from '../tabs.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import UserRoleInfo from '../user-role-info.tsx';
import React, { useMemo, useState } from 'react';
import { useRequest } from '../request-context.ts';
import IconFile from '../icons/general/file-icon.tsx';
import { TAB } from '../content-management/constants.ts';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { IconCategory2, IconBuildingBank } from '../icons/icons.tsx';
import ContentManagementDocumentsTab from '../content-management/content-management-documents-tab.tsx';
import ContentManagementMediaItemsTab from '../content-management/content-management-media-items-tab.tsx';
import ContentManagementDocumentCategoriesTab from '../content-management/content-management-document-categories-tab.tsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const determineTab = (query: string | undefined): string =>
  Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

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
          <div className="pt-[30px]">
            <ContentManagementDocumentsTab />
          </div>
        )
      },
      {
        key: TAB.documentCategories,
        icon: <IconCategory2 />,
        label: t('documentCategoriesTabTitle'),
        children: (
          <div className="pt-[30px]">
            <ContentManagementDocumentCategoriesTab />
          </div>
        )
      },
      {
        key: TAB.mediaLibrary,
        icon: <IconBuildingBank />,
        label: t('mediaLibraryTabTitle'),
        children: (
          <div className="pt-[30px]">
            <ContentManagementMediaItemsTab tab={TAB.mediaLibrary} />
          </div>
        )
      },
      {
        key: TAB.mediaTrash,
        icon: <DeleteIcon />,
        label: t('mediaTrashTabTitle'),
        children: (
          <div className="pt-[30px]">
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
          className="pt-[50px]"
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

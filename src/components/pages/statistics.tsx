import { Tabs } from '../tabs.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import UserRoleInfo from '../user-role-info.tsx';
import React, { useMemo, useState } from 'react';
import { TAB } from '../statistics/constants.ts';
import { useRequest } from '../request-context.ts';
import StatisticsTagsTab from '../statistics/statistics-tags-tab.tsx';
import { IconClick, IconTag, IconUserEdit, IconSearch } from '../icons/icons.tsx';
import StatisticsSearchRequestsTab from '../statistics/statistics-search-requests-tab.tsx';
import StatisticsDocumentRequestsTab from '../statistics/statistics-document-requests-tab.tsx';
import StatisticsUserContributionsTab from '../statistics/statistics-user-contributions-tab.tsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const determineTab = (query: string | undefined): string =>
  Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

function Statistics() {
  const request = useRequest();
  const { t } = useTranslation('statistics');
  const [currentTab, setCurrentTab] = useState(determineTab(request.query.tab));

  const tabItems = useMemo(
    () => [
      {
        key: TAB.tags,
        icon: <IconTag />,
        label: t('tagsTabTitle'),
        children: (
          <div className="pt-[30px]">
            <StatisticsTagsTab />
          </div>
        )
      },
      {
        key: TAB.documentRequests,
        icon: <IconClick />,
        label: t('documentRequestsTabTitle'),
        children: (
          <div className="pt-[30px]">
            <StatisticsDocumentRequestsTab />
          </div>
        )
      },
      {
        key: TAB.searchRequests,
        icon: <IconSearch />,
        label: t('searchRequestsTabTitle'),
        children: (
          <div className="pt-[30px]">
            <StatisticsSearchRequestsTab />
          </div>
        )
      },
      {
        key: TAB.userContributions,
        icon: <IconUserEdit />,
        label: t('userContributionsTabTitle'),
        children: (
          <div className="pt-[30px]">
            <StatisticsUserContributionsTab />
          </div>
        )
      }
    ],
    [t]
  );

  return (
    <PageTemplate>
      <div className="StatisticsPage">
        <h1 className={pageTitleWithSubtitleClassName}>{t('pageNames:statistics')}</h1>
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

export default Statistics;

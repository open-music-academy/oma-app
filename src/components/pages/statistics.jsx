import { Tabs } from '../tabs.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import UserRoleInfo from '../user-role-info.jsx';
import React, { useMemo, useState } from 'react';
import { TAB } from '../statistics/constants.js';
import { useRequest } from '../request-context.js';
import StatisticsTagsTab from '../statistics/statistics-tags-tab.jsx';
import { ClickIcon, TagIcon, UserContributionsIcon, SearchIcon } from '../icons/icons.tsx';
import StatisticsSearchRequestsTab from '../statistics/statistics-search-requests-tab.jsx';
import StatisticsDocumentRequestsTab from '../statistics/statistics-document-requests-tab.jsx';
import StatisticsUserContributionsTab from '../statistics/statistics-user-contributions-tab.jsx';
import { pageSubtitleClassName, pageTitleWithSubtitleClassName } from '../utility-classes.ts';

const determineTab = query => Object.values(TAB).find(val => val === query) || Object.keys(TAB)[0];

function Statistics() {
  const request = useRequest();
  const { t } = useTranslation('statistics');
  const [currentTab, setCurrentTab] = useState(determineTab(request.query.tab));

  const tabItems = useMemo(
    () => [
      {
        key: TAB.tags,
        icon: <TagIcon />,
        label: t('tagsTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <StatisticsTagsTab />
          </div>
        )
      },
      {
        key: TAB.documentRequests,
        icon: <ClickIcon />,
        label: t('documentRequestsTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <StatisticsDocumentRequestsTab />
          </div>
        )
      },
      {
        key: TAB.searchRequests,
        icon: <SearchIcon aria-label="search" />,
        label: t('searchRequestsTabTitle'),
        children: (
          <div className="Tabs-tabPane">
            <StatisticsSearchRequestsTab />
          </div>
        )
      },
      {
        key: TAB.userContributions,
        icon: <UserContributionsIcon />,
        label: t('userContributionsTabTitle'),
        children: (
          <div className="Tabs-tabPane">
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

export default Statistics;

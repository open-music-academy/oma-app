import { Tabs } from 'antd';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import UserRoleInfo from '../user-role-info.jsx';
import React, { useMemo, useState } from 'react';
import { TAB } from '../statistics/constants.js';
import { useRequest } from '../request-context.js';
import { SearchOutlined } from '@ant-design/icons';
import StatisticsTagsTab from '../statistics/statistics-tags-tab.jsx';
import { ClickIcon, TagIcon, UserContributionsIcon } from '../icons/icons.jsx';
import StatisticsSearchRequestsTab from '../statistics/statistics-search-requests-tab.jsx';
import StatisticsDocumentRequestsTab from '../statistics/statistics-document-requests-tab.jsx';
import StatisticsUserContributionsTab from '../statistics/statistics-user-contributions-tab.jsx';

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
        icon: <SearchOutlined />,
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
        <h1 className="u-page-title-with-subtitle">{t('pageNames:statistics')}</h1>
        <div className="u-page-subtitle">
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

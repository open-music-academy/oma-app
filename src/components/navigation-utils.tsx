import type { TFunction } from 'i18next';
import type { CurrentUser, SettingsDocument } from '../ui/client-types.ts';
import React from 'react';
import { Badge } from './badge.tsx';
import routes from '../utils/routes.ts';
import HelpIcon from './icons/main-menu/help-icon.tsx';
import UsersIcon from './icons/main-menu/users-icon.tsx';
import IconSettings from './icons/main-menu/settings-icon.tsx';
import DashboardIcon from './icons/main-menu/dashboard-icon.tsx';
import AdministrationIcon from './icons/main-menu/administration-icon.tsx';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import RecentContributionsIcon from './icons/main-menu/recent-contributions-icon.tsx';
import { IconZoomScan, IconCategory2, IconReportSearch, IconBell } from './icons/icons.tsx';

export const getCommonNavigationMenuItems = ({
  t,
  user,
  notificationsCount,
  helpPage,
  documentCategoriesPage
}: {
  t: TFunction;
  user: CurrentUser | null;
  notificationsCount: number;
  helpPage?: SettingsDocument;
  documentCategoriesPage?: SettingsDocument;
}) => {
  return [
    {
      key: 'dashboard',
      label: t('pageNames:dashboard'),
      icon: (
        <div>
          <DashboardIcon />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getDashboardUrl();
      },
      showWhen: !!user
    },
    {
      key: 'notifications',
      label: t('common:notifications'),
      icon: (
        <div>
          <IconBell />
        </div>
      ),
      badge: (
        <div>
          <Badge size="small" count={notificationsCount} />
        </div>
      ),
      onClick: () => {
        window.location.href = routes.getDashboardUrl({ tab: 'notifications' });
      },
      showWhen: !!user
    },
    {
      key: 'profile',
      label: t('pageNames:userProfile'),
      icon: (
        <div>
          <UsersIcon />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getUserProfileUrl(user!._id);
      },
      showWhen: !!user
    },
    {
      key: 'settings',
      label: t('common:settings'),
      icon: (
        <div>
          <IconSettings />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getDashboardUrl({ tab: 'settings' });
      },
      showWhen: !!user
    },
    {
      key: 'recentContributions',
      label: t('pageNames:recentContributions'),
      icon: (
        <div>
          <RecentContributionsIcon />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getRecentContributionsUrl();
      },
      showWhen: !!user
    },
    {
      key: 'documentCategories',
      label: documentCategoriesPage?.linkTitle,
      icon: (
        <div>
          <IconCategory2 />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = documentCategoriesPage
          ? routes.getDocUrl({ id: documentCategoriesPage.documentId! })
          : '';
      },
      showWhen: !!documentCategoriesPage?.documentId
    },
    {
      key: 'contentManagement',
      label: t('pageNames:contentManagement'),
      icon: (
        <div>
          <IconZoomScan />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getContentManagementUrl();
      },
      showWhen: hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT)
    },
    {
      key: 'statistics',
      label: t('pageNames:statistics'),
      icon: (
        <div>
          <IconReportSearch />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getStatisticsUrl();
      },
      showWhen: hasUserPermission(user, permissions.VIEW_STATISTICS)
    },
    {
      key: 'admin',
      label: t('pageNames:admin'),
      icon: (
        <div>
          <AdministrationIcon />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = routes.getAdminUrl();
      },
      showWhen: hasUserPermission(user, permissions.MANAGE_SETUP)
    },
    {
      key: 'help',
      label: helpPage?.linkTitle,
      icon: (
        <div>
          <HelpIcon />
        </div>
      ),
      badge: null,
      onClick: () => {
        window.location.href = helpPage ? routes.getDocUrl({ id: helpPage.documentId! }) : '';
      },
      showWhen: !!helpPage?.documentId
    }
  ];
};

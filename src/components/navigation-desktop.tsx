import type { UiLanguage } from '../resources/ui-language.ts';
import classNames from 'classnames';
import routes from '../utils/routes.ts';
import urlUtils from '../utils/url-utils.ts';
import SearchBar from './search-bar.tsx';
import { useUser } from './user-context.tsx';
import { useTranslation } from 'react-i18next';
import { useChangeUiLanguage, useLocale } from './locale-context.tsx';
import React, { useEffect, useState } from 'react';
import { useService } from './container-context.ts';
import { useSettings } from './settings-context.ts';
import { Avatar } from './avatar.tsx';
import { Badge } from './badge.tsx';
import { Dropdown } from './dropdown.tsx';
import { Tooltip } from './tooltip.tsx';
import LogoutIcon from './icons/main-menu/logout-icon.tsx';
import { useNotificationsCount } from './notification-context.tsx';
import { getCommonNavigationMenuItems } from './navigation-utils.tsx';
import { useGetCurrentUrl, useScrollTopOffset } from '../ui/hooks.ts';
import LanguageDataProvider from '../localization/language-data-provider.ts';
import { IconBell, IconChevronDown, IconSearch, IconChevronUp } from './icons/icons.tsx';

function NavigationDesktop() {
  const user = useUser();
  const settings = useSettings();
  const topOffset = useScrollTopOffset();
  const getCurrentUrl = useGetCurrentUrl();
  const { t } = useTranslation('navigationDesktop');
  const changeUiLanguage = useChangeUiLanguage();
  const { supportedUiLanguages, uiLanguage } = useLocale();
  const languageDataProvider = useService(LanguageDataProvider);

  const helpPage = settings?.helpPage?.[uiLanguage];
  const documentCategoriesPage = settings?.documentCategoriesPage?.[uiLanguage];

  const notificationsCount = useNotificationsCount();
  const [isMainMenuOpen, setIsMainMenuOpen] = useState(false);
  const [isSearchBarActive, setIsSearchBarActive] = useState(false);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [previousTopOffset, setPreviousTopOffset] = useState(topOffset);
  const [selectedLanguageCode, setSelectedLanguageCode] = useState(uiLanguage);

  useEffect(() => {
    if (previousTopOffset === topOffset) {
      return;
    }

    setPreviousTopOffset(topOffset);

    if (isLanguageMenuOpen) {
      setIsLanguageMenuOpen(false);
    }

    if (isMainMenuOpen) {
      setIsMainMenuOpen(false);
    }
  }, [isLanguageMenuOpen, isMainMenuOpen, topOffset, previousTopOffset]);

  const handleLanguageMenuClick = async (key: string) => {
    setIsLanguageMenuOpen(false);
    if (await changeUiLanguage(key as UiLanguage)) {
      setSelectedLanguageCode(key);
    }
  };

  const handleLanguageMenuOpenChange = (value: boolean) => {
    setIsLanguageMenuOpen(value);
  };

  const handleMainMenuOpenChange = (value: boolean) => {
    setIsMainMenuOpen(value);
  };

  const handleLogInClick = () => {
    window.location.href = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
  };

  const handleLogOutClick = () => {
    window.location.href = routes.getLogoutUrl();
  };

  const handleSearchClick = () => {
    setIsSearchBarActive(true);
  };

  const handleSearchBarBlur = () => {
    setIsSearchBarActive(false);
  };

  const handleSearch = (searchText: string) => {
    window.location.href = routes.getSearchUrl({ query: searchText });
  };

  const renderNotificationsIndicator = () => (
    <div className="pr-2.5">
      <Tooltip title={t('common:notificationsTooltip', { count: notificationsCount })}>
        <a href={routes.getDashboardUrl({ tab: 'notifications' })}>
          <Badge dot offset={[-2, 2]} count={notificationsCount}>
            <IconBell aria-label="Notifications" />
          </Badge>
        </a>
      </Tooltip>
    </div>
  );

  const renderLanguageMenu = () => {
    const items = supportedUiLanguages.map(languageCode => {
      const languageData = languageDataProvider.getLanguageData(languageCode, languageCode);

      return {
        key: languageCode,
        label: `${languageCode.toUpperCase()} - ${languageData.name}`
      };
    });

    return (
      <Dropdown
        placement="bottomRight"
        items={items}
        onSelect={handleLanguageMenuClick}
        open={isLanguageMenuOpen}
        onOpenChange={handleLanguageMenuOpenChange}
      >
        <div className="grid cursor-pointer grid-flow-col items-center gap-2.5">
          {selectedLanguageCode.toUpperCase()}
          <div className="pr-2.5 text-(length:--oma-font-size-sm) text-foreground-secondary">
            {isLanguageMenuOpen ? <IconChevronUp /> : <IconChevronDown />}
          </div>
        </div>
      </Dropdown>
    );
  };

  const renderMainMenu = () => {
    const gravatarUrl = urlUtils.getGravatarUrl(user!.email, 80);

    const actionableMenuItems = [
      ...getCommonNavigationMenuItems({ t, user, notificationsCount, helpPage, documentCategoriesPage }).filter(
        item => item.showWhen
      ),
      {
        key: 'logout',
        label: t('common:logOut'),
        icon: <LogoutIcon />,
        badge: null,
        onClick: handleLogOutClick
      }
    ];

    const handleMainMenuClick = (key: string) => {
      actionableMenuItems.find(item => item.key === key)!.onClick();
      setIsMainMenuOpen(false);
    };

    const menuItems = actionableMenuItems.map(({ key, label, icon, badge }) => ({
      key,
      icon,
      label: (
        <div className="NavigationDesktop-menuLabel grid grid-flow-col items-baseline gap-control-wide">
          <div>{label}</div>
          {badge}
        </div>
      )
    }));

    return (
      <Dropdown
        placement="bottomRight"
        items={menuItems}
        onSelect={handleMainMenuClick}
        open={isMainMenuOpen}
        onOpenChange={handleMainMenuOpenChange}
      >
        <div className="grid cursor-pointer grid-flow-col items-center gap-2.5">
          <Avatar
            size="large"
            shape="circle"
            src={gravatarUrl}
            alt={user!.displayName}
            className="border border-border-light"
          />
          <div>{user!.displayName}</div>
          <div className="pr-2.5 text-(length:--oma-font-size-sm) text-foreground-secondary">
            {isMainMenuOpen ? <IconChevronUp /> : <IconChevronDown />}
          </div>
        </div>
      </Dropdown>
    );
  };

  const renderAnonymousUserComponent = () => (
    <a className="no-underline" onClick={handleLogInClick}>
      {t('common:logIn')}
    </a>
  );

  return (
    <div className="NavigationDesktop grid grid-cols-[1fr_auto] items-center justify-items-end gap-5">
      <div
        className={classNames(
          'NavigationDesktop-searchBar relative [transition:width_0.4s_ease]',
          isSearchBarActive ? 'w-[80%]' : 'w-[35px] hovered:w-[80%]'
        )}
        onClick={handleSearchClick}
      >
        {/* A known bug, kept as it was: there is no size "medium", so the field gets no size */}
        <SearchBar onSearch={handleSearch} size={'medium' as 'middle'} onBlur={handleSearchBarBlur} />
        <div
          className={classNames(
            'absolute inset-0 w-[35px] items-center justify-center rounded-md bg-white pr-[5px] text-foreground hovered:w-0',
            isSearchBarActive ? 'hidden' : 'flex'
          )}
        >
          <IconSearch />
        </div>
      </div>
      <div className="grid grid-flow-col items-center gap-5">
        {!!user && renderNotificationsIndicator()}
        {renderLanguageMenu()}
        {user ? renderMainMenu() : renderAnonymousUserComponent()}
      </div>
    </div>
  );
}

export default NavigationDesktop;

import classNames from 'classnames';
import routes from '../utils/routes.js';
import SearchBar from './search-bar.jsx';
import React, { useState } from 'react';
import { useUser } from './user-context.jsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from './locale-context.jsx';
import { Collapse } from './collapse.tsx';
import { Drawer } from './drawer.tsx';
import { Button } from './ui/button.tsx';
import { useGetCurrentUrl } from '../ui/hooks.js';
import { useSettings } from './settings-context.js';
import { useService } from './container-context.js';
import MenuIcon from './icons/main-menu/menu-icon.jsx';
import LanguageIcon from './icons/main-menu/language-icon.jsx';
import { useNotificationsCount } from './notification-context.jsx';
import { getCommonNavigationMenuItems } from './navigation-utils.jsx';
import { IconX, IconChevronDown, IconChevronUp } from './icons/icons.tsx';
import LanguageDataProvider from '../localization/language-data-provider.js';

function NavigationMobile() {
  const user = useUser();
  const settings = useSettings();
  const getCurrentUrl = useGetCurrentUrl();
  const notificationsCount = useNotificationsCount();
  const { t, i18n } = useTranslation('navigationMobile');
  const { supportedUiLanguages, uiLanguage } = useLocale();
  const languageDataProvider = useService(LanguageDataProvider);

  const helpPage = settings?.helpPage?.[uiLanguage];
  const documentCategoriesPage = settings?.documentCategoriesPage?.[uiLanguage];

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLanguageMenuExpanded, setIsLanguageMenuExpanded] = useState(false);
  const [selectedLanguageCode, setSelectedLanguageCode] = useState(uiLanguage);

  const handleMenuClick = () => {
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  const handleLogInClick = () => {
    window.location = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
  };

  const handleLogOutClick = () => {
    window.location = routes.getLogoutUrl();
  };

  const handleLanguageCollapseChange = activeKeys => {
    setIsLanguageMenuExpanded(!!activeKeys.length);
  };

  const handleLanguageChange = languageCode => {
    i18n.changeLanguage(languageCode);
    setSelectedLanguageCode(languageCode);
  };

  const handleSearch = searchText => {
    window.location = routes.getSearchUrl({ query: searchText });
  };

  const renderDrawerTitle = () => {
    return (
      <div className="flex justify-between">
        <b>{user?.displayName || t('common:hello')}</b>
        <Button variant="ghost" onClick={handleDrawerClose} size="icon">
          <IconX aria-label="close" />
        </Button>
      </div>
    );
  };

  const renderLanguageItem = () => {
    const languagesData = supportedUiLanguages.map(l => languageDataProvider.getLanguageData(l, l));
    const renderExpandIcon = () =>
      isLanguageMenuExpanded ? <IconChevronUp aria-label="up" /> : <IconChevronDown aria-label="down" />;

    return (
      <Collapse
        ghost
        expandIconPosition="end"
        expandIcon={renderExpandIcon}
        onChange={handleLanguageCollapseChange}
        className="NavigationMobile-drawerLanguageItem w-full [&_[data-slot=collapse-header]]:p-0!"
        items={[
          {
            key: 'language-panel',
            label: (
              <div className="NavigationMobile-drawerContentItem grid w-full grid-flow-col place-content-start items-center gap-content px-0 py-2.5">
                <LanguageIcon />
                {t('common:language')}
              </div>
            ),
            children: (
              <div className="grid grid-flow-row place-items-start gap-2.5 pl-content">
                {languagesData.map(languageData => (
                  <div
                    key={languageData.code}
                    className={classNames(
                      'w-full p-2.5',
                      languageData.code === selectedLanguageCode && 'rounded-md bg-background-light'
                    )}
                    onClick={() => handleLanguageChange(languageData.code)}
                  >
                    {languageData.name}
                  </div>
                ))}
              </div>
            )
          }
        ]}
      />
    );
  };

  const renderDrawerItems = () => {
    const items = getCommonNavigationMenuItems({ t, user, notificationsCount, helpPage, documentCategoriesPage })
      .filter(item => item.showWhen)
      .map(({ key, label, icon, badge, onClick }) => {
        return (
          <div
            key={key}
            onClick={onClick}
            className="NavigationMobile-drawerContentItem [&_[data-slot=badge-count]]:text-(length:--oma-font-size-xs)! grid w-full grid-flow-col place-content-start items-center gap-content px-0 py-2.5"
          >
            {icon}
            {label}
            {badge}
          </div>
        );
      });

    return (
      <div className="mb-[15px] grid grid-flow-row place-items-start gap-2.5">
        {items}
        {renderLanguageItem()}
      </div>
    );
  };

  const renderDrawerFooter = () => {
    if (!user) {
      return (
        <Button size="lg" onClick={handleLogInClick}>
          {t('common:logIn')}
        </Button>
      );
    }

    return (
      <Button variant="outline" size="lg" onClick={handleLogOutClick}>
        {t('common:logOut')}
      </Button>
    );
  };

  return (
    <div className="NavigationMobile grid items-center justify-items-end">
      <Button variant="link" onClick={handleMenuClick} size="icon">
        <MenuIcon />
      </Button>
      <Drawer
        placement="right"
        closable={false}
        open={isDrawerOpen}
        title={renderDrawerTitle()}
        onClose={handleDrawerClose}
      >
        <div className="flex h-full flex-col justify-between">
          <div>
            <div className="mb-10">
              <SearchBar onSearch={handleSearch} autoFocus />
            </div>
            {renderDrawerItems()}
          </div>
          {renderDrawerFooter()}
        </div>
      </Drawer>
    </div>
  );
}

export default NavigationMobile;

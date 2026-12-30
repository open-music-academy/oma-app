import type { Ref } from 'react';
import type { AlertType } from './alert.tsx';
import type { ReactNode } from 'react';
import md5 from 'md5';
import classNames from 'classnames';
import HeaderLogo from './header-logo.tsx';
import useDimensionsNs from 'react-cool-dimensions';
import React, { useEffect, useMemo, useState } from 'react';
import Markdown from './markdown.tsx';
import { useScrollTopOffset } from '../ui/hooks.ts';
import CustomAlert from './custom-alert.tsx';
import ClientConfig from '../bootstrap/client-config.ts';
import { useSettings } from './settings-context.ts';
import { useService } from './container-context.ts';
import NavigationMobile from './navigation-mobile.tsx';
import NavigationDesktop from './navigation-desktop.tsx';
import { getCookie, setLongLastingCookie } from '../common/cookie.ts';

const useDimensions = (useDimensionsNs as unknown as { default?: typeof useDimensionsNs }).default || useDimensionsNs;

const generateCookieHash = (textInAllLanguages: unknown) => {
  return textInAllLanguages ? md5(JSON.stringify(textInAllLanguages)) : '';
};

type PageHeaderProps = {
  focusContent?: ReactNode | null;
  headerRef?: Ref<HTMLDivElement>;
};

function PageHeader({ focusContent = null, headerRef = null }: PageHeaderProps) {
  const settings = useSettings();
  const topOffset = useScrollTopOffset();
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const { announcementCookieNamePrefix } = useService(ClientConfig);
  const { observe, height } = useDimensions({ useBorderBoxSize: true });

  const isSticky = !!topOffset || !!focusContent;
  const cookieHash = useMemo(() => generateCookieHash(JSON.stringify(settings.announcement)), [settings.announcement]);
  const announcementCookieName = `${announcementCookieNamePrefix}_${cookieHash}`;

  useEffect(() => {
    const announcementCookie = getCookie(announcementCookieName);
    if (!announcementCookie && settings.announcement?.text) {
      setShowAnnouncement(true);
    }
  }, [announcementCookieName, settings.announcement]);

  const handleAnnouncementClose = () => {
    setLongLastingCookie(announcementCookieName, 'true');
    setShowAnnouncement(false);
  };

  return (
    <header className="PageHeader" style={{ paddingBottom: `${isSticky ? height : 0}px` }}>
      <div
        ref={observe}
        className={classNames(
          'PageHeader-container z-(--oma-z-sticky-content) bg-white',
          isSticky
            && 'is-sticky fixed top-0 right-0 left-0 rounded-none [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)] [transition:all_300ms_ease]'
        )}
      >
        <div ref={headerRef} className="p-page phone:p-[calc(var(--oma-page-padding)/2)]">
          {!!focusContent && <div>{focusContent}</div>}
          {!focusContent && (
            <div className="grid grid-cols-[auto_1fr] items-center justify-items-start bg-white">
              <div className="PageHeader-logo">
                <HeaderLogo />
              </div>
              <div className="PageHeader-navigation--desktop w-full phone:hidden">
                <NavigationDesktop />
              </div>
              <div className="PageHeader-navigation--mobile hidden w-full phone:block">
                <NavigationMobile />
              </div>
            </div>
          )}
          {!focusContent && !!showAnnouncement && (
            <CustomAlert
              closable
              banner
              type={settings.announcement!.type as AlertType}
              message={<Markdown>{settings.announcement!.text}</Markdown>}
              className="mt-page"
              onClose={handleAnnouncementClose}
            />
          )}
        </div>
      </div>
    </header>
  );
}

export default PageHeader;

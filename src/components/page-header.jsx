import md5 from 'md5';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import HeaderLogo from './header-logo.jsx';
import useDimensionsNs from 'react-cool-dimensions';
import React, { useEffect, useMemo, useState } from 'react';
import Markdown from './markdown.jsx';
import { useScrollTopOffset } from '../ui/hooks.js';
import CustomAlert from './custom-alert.jsx';
import ClientConfig from '../bootstrap/client-config.js';
import { useSettings } from './settings-context.js';
import { useService } from './container-context.js';
import NavigationMobile from './navigation-mobile.jsx';
import NavigationDesktop from './navigation-desktop.jsx';
import { getCookie, setLongLastingCookie } from '../common/cookie.js';

const useDimensions = useDimensionsNs.default || useDimensionsNs;

const generateCookieHash = textInAllLanguages => {
  return textInAllLanguages ? md5(JSON.stringify(textInAllLanguages)) : '';
};

function PageHeader({ focusContent = null, headerRef = null }) {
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
              type={settings.announcement.type}
              message={<Markdown>{settings.announcement.text}</Markdown>}
              className="mt-page!"
              onClose={handleAnnouncementClose}
            />
          )}
        </div>
      </div>
    </header>
  );
}

PageHeader.propTypes = {
  focusContent: PropTypes.node,
  headerRef: PropTypes.object
};

export default PageHeader;

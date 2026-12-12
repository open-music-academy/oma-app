import md5 from 'md5';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import HeaderLogo from './header-logo.js';
import useDimensionsNs from 'react-cool-dimensions';
import React, { useEffect, useMemo, useState } from 'react';
import Markdown from '../../../src/components/markdown.js';
import { useScrollTopOffset } from '../../../src/ui/hooks.js';
import CustomAlert from '../../../src/components/custom-alert.js';
import ClientConfig from '../../../src/bootstrap/client-config.js';
import { useSettings } from '../../../src/components/settings-context.js';
import { useService } from '../../../src/components/container-context.js';
import NavigationMobile from '../../../src/components/navigation-mobile.js';
import NavigationDesktop from '../../../src/components/navigation-desktop.js';
import { getCookie, setLongLastingCookie } from '../../../src/common/cookie.js';

const useDimensions = useDimensionsNs.default || useDimensionsNs;

const generateCookieHash = textInAllLanguages => {
  return textInAllLanguages ? md5(JSON.stringify(textInAllLanguages)) : '';
};

function PageHeader({ focusContent, headerRef }) {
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
      <div ref={observe} className={classNames('PageHeader-container', { 'is-sticky': isSticky })}>
        <div ref={headerRef} className="DefaultPageHeader-contentWrapper">
          {!!focusContent && (
            <div>{focusContent}</div>
          )}
          {!focusContent && (
            <div className="PageHeader-content">
              <div className="PageHeader-logo">
                <HeaderLogo />
              </div>
              <div className="PageHeader-navigation PageHeader-navigation--desktop">
                <NavigationDesktop />
              </div>
              <div className="PageHeader-navigation PageHeader-navigation--mobile">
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
              className="PageHeader-announcement"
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

PageHeader.defaultProps = {
  focusContent: null,
  headerRef: null
};

export default PageHeader;

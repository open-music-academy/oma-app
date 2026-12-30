import type { Settings } from '../ui/client-types.ts';
import md5 from 'md5';
import { Modal } from './modal.tsx';
import { Button } from './ui/button.tsx';
import Markdown from './markdown.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from './locale-context.tsx';
import { useService } from './container-context.ts';
import { useSettings } from './settings-context.ts';
import ClientConfig from '../bootstrap/client-config.ts';
import React, { useEffect, useState, useMemo } from 'react';
import CookieAlertIcon from './icons/general/cookie-alert-icon.tsx';
import { getCookie, setLongLastingCookie } from '../common/cookie.ts';
import { modalClassName, modalBodyClassName } from './utility-classes.ts';

const generateCookieHash = (consentTextInAllLanguages: Settings['consentText']) => {
  return consentTextInAllLanguages ? md5(JSON.stringify(consentTextInAllLanguages)) : '';
};

export default function ConsentDialog() {
  const { t } = useTranslation('consentDialog');
  const { consentCookieNamePrefix } = useService(ClientConfig);

  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const [isOpen, setIsOpen] = useState(false);

  const actualCookieName = `${consentCookieNamePrefix}_${useMemo(() => generateCookieHash(settings.consentText), [settings.consentText])}`;

  useEffect(() => {
    const consentCookie = getCookie(actualCookieName);
    if (!consentCookie && settings.consentText) {
      setIsOpen(true);
    }
  }, [actualCookieName, settings.consentText]);

  const handleAcceptClick = () => {
    setLongLastingCookie(actualCookieName, 'true');
    setIsOpen(false);
  };

  return (
    <Modal
      centered
      open={isOpen}
      closable={false}
      className={modalClassName}
      title={
        <div>
          <CookieAlertIcon />
          &nbsp;&nbsp;{t('title')}
        </div>
      }
      footer={<Button onClick={handleAcceptClick}>{t('acceptButton')}</Button>}
    >
      <div className={modalBodyClassName}>
        <Markdown>{settings.consentText?.[uiLanguage] || ''}</Markdown>
      </div>
    </Modal>
  );
}

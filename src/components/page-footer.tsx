import routes from '../utils/routes.ts';
import React, { Fragment } from 'react';
import { useLocale } from './locale-context.tsx';
import { useSettings } from './settings-context.ts';

function PageFooter() {
  const settings = useSettings();
  const { uiLanguage } = useLocale();

  const links = (settings?.footerLinks?.[uiLanguage] || []).filter(link => link.linkTitle && link.documentId);

  return (
    <footer className="PageFooter relative flex w-full flex-none flex-wrap items-center justify-center bg-background-medium p-page leading-[calc(2*var(--oma-font-size))] phone:p-[calc(var(--oma-page-padding)/2)]">
      {links.map((link, index) => (
        <Fragment key={index.toString()}>
          <span className="mx-control">
            <a className="no-underline" href={routes.getDocUrl({ id: link.documentId! })}>
              {link.linkTitle}
            </a>
          </span>
          <div className="px-[15px] text-foreground-secondary last-of-type:hidden"> | </div>
        </Fragment>
      ))}
    </footer>
  );
}

export default PageFooter;

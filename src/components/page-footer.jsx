import routes from '../utils/routes.js';
import React, { Fragment } from 'react';
import { useLocale } from './locale-context.jsx';
import { useSettings } from './settings-context.js';

function PageFooter() {
  const settings = useSettings();
  const { uiLanguage } = useLocale();

  const links = (settings?.footerLinks?.[uiLanguage] || []).filter(link => link.linkTitle && link.documentId);

  return (
    <footer className="PageFooter">
      {links.map((link, index) => (
        <Fragment key={index.toString()}>
          <span className="PageFooter-linkWrapper">
            <a className="PageFooter-link" href={routes.getDocUrl({ id: link.documentId })}>
              {link.linkTitle}
            </a>
          </span>
          <div className="PageFooter-linkDivider"> | </div>
        </Fragment>
      ))}
    </footer>
  );
}

export default PageFooter;

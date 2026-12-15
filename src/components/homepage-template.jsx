import PropTypes from 'prop-types';
import SiteLogo from './site-logo.jsx';
import React, { useRef } from 'react';
import PageHeader from './page-header.jsx';
import HeaderLogo from './header-logo.jsx';
import { useTranslation } from 'react-i18next';
import ScrollIndicator from './scroll-indicator.jsx';
import ConsentDialog from './consent-dialog.jsx';
import DefaultPageFooter from './default-page-footer.jsx';
import HomepageTrustFooter from './homepage/homepage-trust-footer.jsx';
import HomepageDocumentCards from './homepage/homepage-document-cards.jsx';
import HomepageOerPresentation from './homepage/homepage-oer-presentation.jsx';
import HomepageProjectPresentation from './homepage/homepage-project-presentation.jsx';

function HomepageTemplate({ children }) {
  const headerRef = useRef();
  const { t } = useTranslation('oma');

  return (
    <div className="HomepageTemplate">
      <main className="HomepageTemplate-main">
        <section className="HomepageTemplate-aboveFold">
          <div className="HomepageTemplate-pageHeader" ref={headerRef}>
            <PageHeader />
          </div>
          <div className="HomepageTemplate-aboveFoldContentWrapper">
            <div className="HomepageTemplate-aboveFoldContent">
              <div className="HomepageTemplate-logo" >
                <SiteLogo inverted />
                <div className="HomepageTemplate-subtitle">{t('homepageSubtitle')}</div>
              </div>
              <div className="HomepageTemplate-children">
                {children}
              </div>
            </div>
          </div>
          <div className="HomepageTemplate-readMoreButton">
            <ScrollIndicator headerRef={headerRef} />
          </div>
        </section>
        <section className="HomepageTemplate-underFold">
          <div className="HomepageTemplate-underFoldStripe HomepageTemplate-underFoldStripe--documents">
            <div className="HomepageTemplate-underFoldStripeContent">
              <HomepageDocumentCards />
            </div>
          </div>
          <div className="HomepageTemplate-underFoldStripe HomepageTemplate-underFoldStripe--project">
            <div className="HomepageTemplate-underFoldStripeContent">
              <HomepageProjectPresentation logo={<HeaderLogo width={300} />} />
            </div>
          </div>
          <div className="HomepageTemplate-underFoldStripe HomepageTemplate-underFoldStripe--oer">
            <div className="HomepageTemplate-underFoldStripeContent">
              <HomepageOerPresentation />
            </div>
          </div>
        </section>
        <HomepageTrustFooter />
      </main>
      <DefaultPageFooter />
      <ConsentDialog />
    </div>
  );
}

HomepageTemplate.propTypes = {
  children: PropTypes.node
};

HomepageTemplate.defaultProps = {
  children: null
};

export default HomepageTemplate;

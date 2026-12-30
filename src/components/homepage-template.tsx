import type { ReactNode } from 'react';
import SiteLogo from './site-logo.tsx';
import React, { useRef } from 'react';
import PageHeader from './page-header.tsx';
import HeaderLogo from './header-logo.tsx';
import { useTranslation } from 'react-i18next';
import ScrollIndicator from './scroll-indicator.tsx';
import ConsentDialog from './consent-dialog.tsx';
import PageFooter from './page-footer.tsx';
import HomepageTrustFooter from './homepage/homepage-trust-footer.tsx';
import HomepageDocumentCards from './homepage/homepage-document-cards.tsx';
import HomepageOerPresentation from './homepage/homepage-oer-presentation.tsx';
import HomepageProjectPresentation from './homepage/homepage-project-presentation.tsx';

type HomepageTemplateProps = {
  children?: ReactNode | null;
};

function HomepageTemplate({ children = null }: HomepageTemplateProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation('oma');

  return (
    <div className="HomepageTemplate flex w-full min-w-(--oma-min-page-width) flex-col items-center justify-center">
      <main className="w-full">
        <section className="grid min-h-[calc(100svh-5px)] w-full grid-rows-[auto_1fr]">
          <div className="col-1 row-1" ref={headerRef}>
            <PageHeader />
          </div>
          {/* The hero's three images on the primary color (two on phones); the negative margin hides a subpixel gap */}
          <div className="col-1 row-2 -mb-px flex flex-col items-center justify-center bg-primary [background-image:url(./images/homepage-hero-transition.svg),url(./images/homepage-hero-right.svg),url(./images/homepage-hero-left.svg)] [background-position:bottom_left,right_top,left_top] [background-size:100%_auto,auto_100%,auto_100%] bg-no-repeat phone:[background-image:url(./images/homepage-hero-transition.svg),url(./images/homepage-hero-right.svg)] phone:[background-position:bottom_left,right_top] phone:[background-size:100%_auto,auto_100%]">
            <div className="grid w-full max-w-narrow grid-flow-row [align-content:start] gap-content p-page phone:p-[calc(var(--oma-page-padding)/2)]">
              <div className="HomepageTemplate-logo mt-auto mb-5 flex flex-col items-center">
                <SiteLogo inverted />
                <div className="mt-2.5 text-center font-light text-(length:--oma-font-size-xl) text-white phone:text-(length:--oma-font-size-lg)">
                  {t('homepageSubtitle')}
                </div>
              </div>
              <div className="text-white">{children}</div>
            </div>
          </div>
          <div className="col-1 row-2 mb-[100px] h-20 w-20 [align-self:end] justify-self-center phone:mb-10 phone:h-10 phone:w-10 [@media_screen_and_(max-height:500px)]:hidden [@media_screen_and_(max-width:375px)]:hidden">
            <ScrollIndicator headerRef={headerRef} />
          </div>
        </section>
        <section className="z-(--oma-z-background) grid w-full grid-flow-row place-items-center">
          <div className="w-full bg-background-medium p-page">
            <div className="mx-auto my-0 w-full max-w-wide">
              <HomepageDocumentCards />
            </div>
          </div>
          <div className="w-full bg-[url(./images/homepage-documents-transition.svg)] bg-size-[100%_auto] bg-position-[top_left] bg-no-repeat p-page pb-[calc(3*var(--oma-page-padding))]">
            <div className="mx-auto my-0 w-full max-w-wide">
              <HomepageProjectPresentation logo={<HeaderLogo width={300} />} />
            </div>
          </div>
          <div className="w-full bg-[#F8FBFE] p-page py-[calc(3*var(--oma-page-padding))]">
            <div className="mx-auto my-0 w-full max-w-wide">
              <HomepageOerPresentation />
            </div>
          </div>
        </section>
        <HomepageTrustFooter />
      </main>
      <PageFooter />
      <ConsentDialog />
    </div>
  );
}

export default HomepageTemplate;

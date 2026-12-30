import type { AlertType } from './alert.tsx';
import type { ReactNode, Ref } from 'react';
import React from 'react';
import classNames from 'classnames';
import PageHeader from './page-header.tsx';
import CustomAlert from './custom-alert.tsx';
import ConsentDialog from './consent-dialog.tsx';
import PageFooter from './page-footer.tsx';

export type PageAlert = {
  message: ReactNode;
  type?: AlertType;
  closable?: boolean;
  onClose?: () => void;
  showInFullScreen?: boolean;
};

const DEFAULT_PAGE_TEMPLATE_ALERTS: PageAlert[] = [];

type PageTemplateProps = {
  alerts?: PageAlert[];
  children?: ReactNode | null;
  fullScreen?: boolean;
  focusHeader?: ReactNode | null;
  contentHeader?: ReactNode | null;
  headerRef?: Ref<HTMLDivElement>;
  contentRef?: Ref<HTMLDivElement>;
};

function PageTemplate({
  children = null,
  fullScreen = false,
  focusHeader = null,
  contentHeader = null,
  alerts = DEFAULT_PAGE_TEMPLATE_ALERTS,
  headerRef = null,
  contentRef = null
}: PageTemplateProps) {
  const contentAreaClasses = classNames(
    'relative z-(--oma-z-content) flex flex-[1_0_0%]',
    fullScreen ? 'flex-row items-center' : 'flex-col items-start'
  );
  const contentClasses = classNames(
    'mx-auto my-0 w-full min-w-(--oma-min-page-width) p-page phone:p-[calc(var(--oma-page-padding)/2)]',
    fullScreen ? 'max-w-narrow pb-[20vh]' : 'max-w-wide'
  );

  const renderAlert = (alert: PageAlert, index: number) => {
    const shouldRenderAlert = !fullScreen || alert.showInFullScreen;

    if (!shouldRenderAlert) {
      return null;
    }

    return (
      <CustomAlert
        banner
        key={index}
        type={alert.type}
        message={alert.message}
        closable={alert.closable || false}
        onClose={alert.onClose || (() => {})}
      />
    );
  };

  return (
    <div className="PageTemplate relative z-(--oma-z-base) m-0 flex min-h-screen min-w-(--oma-min-page-width) max-w-[100vw] flex-col p-0">
      <PageHeader focusContent={focusHeader} headerRef={headerRef} />
      <main className={contentAreaClasses}>
        {contentHeader}
        <div className={contentClasses} ref={contentRef}>
          {!!alerts?.length && <div className="pb-5">{alerts.map(renderAlert)}</div>}
          {children}
        </div>
      </main>
      {!focusHeader && <PageFooter />}
      <ConsentDialog />
    </div>
  );
}

export default PageTemplate;

import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import PageHeader from './page-header.jsx';
import CustomAlert from './custom-alert.jsx';
import ConsentDialog from './consent-dialog.jsx';
import PageFooter from './page-footer.jsx';

const DEFAULT_PAGE_TEMPLATE_ALERTS = [];

function PageTemplate({
  children = null,
  fullScreen = false,
  focusHeader = null,
  contentHeader = null,
  alerts = DEFAULT_PAGE_TEMPLATE_ALERTS,
  headerRef = null,
  contentRef = null
}) {
  const contentAreaClasses = classNames(
    'relative z-(--oma-z-content) flex flex-[1_0_0%]',
    fullScreen ? 'flex-row items-center' : 'flex-col items-start'
  );
  const contentClasses = classNames(
    'mx-auto my-0 w-full min-w-(--oma-min-page-width) p-page phone:p-[calc(var(--oma-page-padding)/2)]',
    fullScreen ? 'max-w-narrow pb-[20vh]' : 'max-w-wide'
  );

  const renderAlert = (alert, index) => {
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

PageTemplate.propTypes = {
  alerts: PropTypes.arrayOf(
    PropTypes.shape({
      message: PropTypes.node.isRequired,
      closable: PropTypes.bool,
      onClose: PropTypes.func
    })
  ),
  children: PropTypes.node,
  fullScreen: PropTypes.bool,
  focusHeader: PropTypes.node,
  contentHeader: PropTypes.node,
  headerRef: PropTypes.object,
  contentRef: PropTypes.object
};

export default PageTemplate;

import React from 'react';
import { Button } from '../ui/button.tsx';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import { useGetCurrentUrl } from '../../ui/hooks.ts';

function HomepageOerPresentation() {
  const getCurrentUrl = useGetCurrentUrl();
  const { t } = useTranslation('homepageOerPresentation');

  const handleSignUpClick = () => {
    window.location.href = routes.getRegisterUrl();
  };

  const logInUrl = routes.getLoginUrl({ currentUrl: getCurrentUrl() });

  return (
    <div className="HomepageOerPresentation grid grid-flow-row place-items-center gap-[50px]">
      <div className="text-center font-light text-(length:--oma-heading-1-size) leading-[160%]">{t('headline')}</div>
      <div className="max-w-narrow text-center leading-[160%]">
        <Markdown>{t('descriptionMarkdown')}</Markdown>
      </div>
      <div className="HomepageOerPresentation-button">
        <Button size="lg" onClick={handleSignUpClick}>
          {t('signUp')}
        </Button>
      </div>
      <a href={logInUrl}>{t('common:logInAlternative')}</a>
    </div>
  );
}

export default HomepageOerPresentation;

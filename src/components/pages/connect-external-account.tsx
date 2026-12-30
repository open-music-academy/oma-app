import { Button } from '../ui/button.tsx';
import SiteLogo from '../site-logo.tsx';
import React, { useState } from 'react';
import LoginForm from '../login-form.tsx';
import routes from '../../utils/routes.ts';
import CustomAlert from '../custom-alert.tsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import { useLocale } from '../locale-context.tsx';
import { useRequest } from '../request-context.ts';
import { useService } from '../container-context.ts';
import RegistrationForm from '../registration-form.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { makeCompoundWord } from '../../utils/string-utils.ts';
import UserApiClient from '../../api-clients/user-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';

const VIEW = {
  choices: 'choices',
  login: 'login',
  register: 'register'
};

function ConnectExternalAccount() {
  const request = useRequest();
  const { uiLanguage } = useLocale();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('connectExternalAccount');
  const [currentView, setCurrentView] = useState(VIEW.choices);
  const userApiClient = useSessionAwareApiClient(UserApiClient);

  const handleLoginChoiceClick = () => {
    setCurrentView(VIEW.login);
  };

  const handleRegisterChoiceClick = () => {
    setCurrentView(VIEW.register);
  };

  const handleAbortChoiceClick = async () => {
    await userApiClient.abortExternalAccountConnection();
    window.location.href = routes.getDefaultLogoutRedirectUrl();
  };

  const handleLoginSucceeded = () => {
    window.location.href = request.query.redirect || routes.getDefaultLoginRedirectUrl();
  };

  const handleBackButtonClick = () => {
    setCurrentView(VIEW.choices);
  };

  const appNameCompound = makeCompoundWord(clientConfig.appName, uiLanguage);

  return (
    <PageTemplate fullScreen>
      <div className="ConnectExternalAccountPage">
        <div className="mb-8 text-center">
          <SiteLogo />
        </div>
        {currentView === VIEW.choices && (
          <div className="mx-auto my-0 max-w-[480px]">
            <div className="mb-8 text-center">
              <h2>{t('welcomeBack')}</h2>
            </div>
            <div className="mb-8">{t('choicesDescription', { appName: appNameCompound })}</div>
            <div className="mb-8 grid grid-flow-row gap-control-wide">
              <Button size="lg" onClick={handleLoginChoiceClick} className="w-full">
                {t('choicesLogin')}
              </Button>
              <Button size="lg" onClick={handleRegisterChoiceClick} className="w-full">
                {t('choicesRegister')}
              </Button>
              <Button variant="outline" size="lg" onClick={handleAbortChoiceClick} className="w-full">
                {t('choicesAbort')}
              </Button>
            </div>
            <div className="ConnectExternalAccountPage-infoBox">
              <CustomAlert
                message={t('infoBoxTitle')}
                description={t('infoBoxDescription', { appName: appNameCompound })}
              />
            </div>
          </div>
        )}
        {currentView === VIEW.login && (
          <div className="mx-auto my-0 max-w-[360px] pb-[120px]">
            <LoginForm
              name="connect-external-account-page-login-form"
              onLoginSucceeded={handleLoginSucceeded}
              connectExternalAccount
              showInPanel
              showPasswordReset
              showLoginButtons
            />
            <div className="mt-control-wide">
              <Button variant="outline" size="lg" onClick={handleBackButtonClick} className="w-full">
                {t('common:back')}
              </Button>
            </div>
          </div>
        )}
        {currentView === VIEW.register && (
          <div className="mx-auto my-0 max-w-[360px]">
            <RegistrationForm />
            <div className="mt-control-wide">
              <Button variant="outline" size="lg" onClick={handleBackButtonClick} className="w-full">
                {t('common:back')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageTemplate>
  );
}

export default ConnectExternalAccount;

import SiteLogo from '../site-logo.jsx';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import EmailField from '../email-field.jsx';
import UserStepsForm from '../user-steps-form.jsx';
import React, { Fragment, useState } from 'react';
import { useService } from '../container-context.js';
import PasswordField from '../password-field.jsx';
import { useSetUser, useUser } from '../user-context.jsx';
import WarningIcon from '../icons/general/warning-icon.jsx';
import UserApiClient from '../../api-clients/user-api-client.js';
import { PENDING_PASSWORD_RESET_REQUEST_EXPIRATION_IN_MINUTES } from '../../domain/constants.js';

function ResetPassword() {
  const user = useUser();
  const setUser = useSetUser();
  const { t } = useTranslation('resetPassword');
  const userApiClient = useService(UserApiClient);

  const [passwordResetRequestId, setPasswordResetRequestId] = useState(null);

  const handleEnterDataStart = () => {
    setPasswordResetRequestId(null);
  };

  const handleEnterDataFinish = async ({ email, password }) => {
    const response = await userApiClient.requestPasswordReset({ email, password });
    setPasswordResetRequestId(response.passwordResetRequestId);
    return true;
  };

  const handleEnterCodeFinish = async ({ verificationCode }) => {
    const response = await userApiClient.completePasswordReset({
      passwordResetRequestId,
      verificationCode: verificationCode.trim()
    });

    if (response.user) {
      setUser(response.user);
    }
  };

  return (
    <PageTemplate fullScreen>
      <div className="ResetPasswordPage pb-[150px]">
        <div className="mb-8 text-center">
          <SiteLogo readonly />
        </div>
        <div className="mx-auto my-0 max-w-[360px]">
          <UserStepsForm
            title={t('formTitle')}
            enterDataFormDefaultValues={{ email: user?.email || '', password: '' }}
            renderEnterDataFormContent={form => (
              <Fragment>
                <EmailField form={form} name="email" readOnly={!!user?.email} validateOn="onSubmit" />
                <PasswordField form={form} name="password" label={t('newPassword')} validateOn="onSubmit" />
              </Fragment>
            )}
            enterDataFormButtonText={t('requestPasswordReset')}
            verificationMessageDisclaimer={
              <div className="mt-[25px] flex items-baseline">
                <div className="text-(length:--oma-font-size) text-warning-dark">
                  <WarningIcon />
                </div>
                <div className="text-center text-(length:--oma-font-size-sm) italic">{t('requestDisclaimer')}</div>
              </div>
            }
            codeExpirationInMinutes={PENDING_PASSWORD_RESET_REQUEST_EXPIRATION_IN_MINUTES}
            completedMessageTitle={t('completedMessageTitle')}
            completedMessageSubtitle={t('completedMessageSubTitle')}
            onEnterDataStart={handleEnterDataStart}
            onEnterDataFinish={handleEnterDataFinish}
            onEnterCodeFinish={handleEnterCodeFinish}
          />
        </div>
      </div>
    </PageTemplate>
  );
}

export default ResetPassword;

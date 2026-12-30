import type { AnyFormApi } from '@tanstack/react-form';
import type { CurrentUser } from '../ui/client-types.ts';
import type { SamlIdentityProvider } from '../ui/client-types.ts';
import classNames from 'classnames';
import routes from '../utils/routes.ts';
import Logger from '../common/logger.ts';
import { useSetUser } from './user-context.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useService } from './container-context.ts';
import { Input } from './input.tsx';
import { Button } from './ui/button.tsx';
import { Divider } from './divider.tsx';
import PasswordField from './password-field.tsx';
import { emailAddress } from './form-schemas.ts';
import { handleApiError } from '../ui/error-helper.ts';
import BlockedLoginError from './blocked-login-error.tsx';
import UserApiClient from '../api-clients/user-api-client.ts';
import { ERROR_CODES, HTTP_STATUS } from '../domain/constants.ts';
import { ensureFormValuesAfterHydration, submitForm, useAppForm } from './form.tsx';
import ExternalAccountProviderDialog from './external-account-provider-dialog.tsx';
import { noop } from '../utils/noop.ts';
import { panelClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

const DEFAULT_LOGIN_FORM_SAML_IDENTITY_PROVIDERS: SamlIdentityProvider[] = [];

type LoginData = { email: string; password: string };

type ApiError = { status?: number; code?: string };

type LoginFormProps = {
  name?: string;
  redirect?: string | null;
  formRef?: { current: AnyFormApi | null } | null;
  fixedEmail?: string | null;
  samlIdentityProviders?: SamlIdentityProvider[];
  connectExternalAccount?: boolean;
  showInPanel?: boolean;
  showLoginButtons?: boolean;
  showPasswordReset?: boolean;
  showRegistration?: boolean;
  onLoginFailed?: () => void;
  onLoginStarted?: () => void;
  onLoginSucceeded?: (user: CurrentUser, connectedExternalAccountId: string | null) => void;
  onLoginBlocked?: () => void;
};

export default function LoginForm({
  name = 'login-form',
  redirect = null,
  formRef = null,
  fixedEmail = null,
  samlIdentityProviders = DEFAULT_LOGIN_FORM_SAML_IDENTITY_PROVIDERS,
  connectExternalAccount = false,
  showInPanel = false,
  showLoginButtons = false,
  showPasswordReset = false,
  showRegistration = false,
  onLoginStarted = noop,
  onLoginSucceeded = noop,
  onLoginFailed = noop,
  onLoginBlocked = noop
}: LoginFormProps) {
  const setUser = useSetUser();
  const { t } = useTranslation('loginForm');
  const form = useAppForm({
    formId: name,
    defaultValues: { email: fixedEmail || '', password: '' },
    onSubmit: ({ value }) => handleFinish(value)
  });
  const userApiClient = useService(UserApiClient);
  const [hasLoginFailed, setHasLoginFailed] = useState(false);
  const [isUserAccountLocked, setIsUserAccountLocked] = useState(false);
  const [hasLoginFailedTooOften, setHasLoginFailedTooOften] = useState(false);
  const [isExternalAccountProviderDialogOpen, setIsExternalAccountProviderDialogOpen] = useState(false);

  if (formRef) {
    formRef.current = form;
  }

  useEffect(() => {
    ensureFormValuesAfterHydration(form, ['email', 'password']);
  }, [form]);

  const login = async ({ email, password }: LoginData) => {
    try {
      onLoginStarted();
      const { user, connectedExternalAccountId } = await userApiClient.login({
        email,
        password,
        connectExternalAccount
      });
      if (user) {
        setUser(user);
        onLoginSucceeded(user, connectedExternalAccountId);
      } else {
        setHasLoginFailed(true);
        onLoginFailed();
      }
    } catch (error) {
      if ((error as ApiError).status === HTTP_STATUS.tooManyRequests) {
        setHasLoginFailedTooOften(true);
        onLoginFailed();
        onLoginBlocked();
      } else if ((error as ApiError).code === ERROR_CODES.userAccountLocked) {
        setIsUserAccountLocked(true);
        setHasLoginFailed(true);
        onLoginFailed();
        onLoginBlocked();
      } else {
        handleApiError({ error, logger, t });
        onLoginFailed();
      }
    }
  };

  const loginUsingExternalProvider = (providerKey: string) => {
    const provider = samlIdentityProviders.find(p => p.key === providerKey);
    window.location.href = routes.getSamlAuthLoginPath(provider!.key, redirect);
  };

  const handleFinish = (values: LoginData) => {
    setHasLoginFailed(false);
    setHasLoginFailedTooOften(false);
    const { email, password } = values;
    login({ email: email.trim(), password });
  };

  const handlePressEnter = () => {
    submitForm(form);
  };

  const handleLoginButtonClick = () => {
    submitForm(form);
  };

  const handleLoginWithShibbolethButtonClick = () => {
    if (samlIdentityProviders.length === 1) {
      const providerKey = samlIdentityProviders[0].key;
      loginUsingExternalProvider(providerKey);
    } else {
      setIsExternalAccountProviderDialogOpen(true);
    }
  };

  const handleExternalAccountProviderDialogOk = (providerKey: string) => {
    setIsExternalAccountProviderDialogOpen(false);
    loginUsingExternalProvider(providerKey);
  };

  const handleExternalAccountProviderDialogCancel = () => {
    setIsExternalAccountProviderDialogOpen(false);
  };

  const emailSchema = emailAddress({
    requiredMessage: t('common:enterEmail'),
    invalidMessage: t('common:emailIsInvalid')
  });

  const hasBlockingError = hasLoginFailedTooOften || isUserAccountLocked;
  const showExternalLogin = showLoginButtons && samlIdentityProviders.length;

  return (
    <div className="LoginForm">
      <div className={classNames('LoginForm-internalLogin', { [panelClassName]: showInPanel })}>
        <form.AppForm>
          <form.Form layout="vertical" hidden={hasBlockingError}>
            <form.AppField name="email" validators={fixedEmail ? {} : { onSubmit: emailSchema }}>
              {field => (
                <field.FormItem label={t('common:emailAddress')} required={!fixedEmail} hidden={!!fixedEmail}>
                  <Input onPressEnter={handlePressEnter} />
                </field.FormItem>
              )}
            </form.AppField>
            <PasswordField
              form={form}
              name="password"
              skipLengthValidation
              validateOn="onSubmit"
              onPressEnter={handlePressEnter}
            />
          </form.Form>
        </form.AppForm>
        {!hasBlockingError && !!hasLoginFailed && (
          <div className="text-destructive leading-[initial]">{t('loginFailed')}</div>
        )}
        {!hasBlockingError && !!showPasswordReset && (
          <div className="mt-content text-right text-(length:--oma-font-size-sm)">
            <a href={routes.getResetPasswordUrl()}>{t('forgotPassword')}</a>
          </div>
        )}
        {!hasBlockingError && !!showRegistration && (
          <div className="mt-content text-right text-(length:--oma-font-size-sm)">
            <a href={routes.getRegisterUrl()}>{t('registrationLink')}</a>
          </div>
        )}
        {!hasBlockingError && !!showLoginButtons && (
          <div className="mt-(--oma-control-height-lg)">
            <Button size="lg" onClick={handleLoginButtonClick} className="w-full">
              {t('common:logIn')}
            </Button>
          </div>
        )}
        {!!hasBlockingError && (
          <BlockedLoginError type={hasLoginFailedTooOften ? 'loginFailedTooOften' : 'userAccountLocked'} />
        )}
      </div>
      {!!showExternalLogin && (
        <div className="LoginForm-externalLogin">
          <Divider>{t('common:or')}</Divider>
          <Button variant="outline" size="lg" onClick={handleLoginWithShibbolethButtonClick} className="w-full">
            {t('logInWithShibboleth')}
          </Button>
        </div>
      )}
      <ExternalAccountProviderDialog
        providers={samlIdentityProviders}
        isOpen={isExternalAccountProviderDialogOpen}
        onOk={handleExternalAccountProviderDialogOk}
        onCancel={handleExternalAccountProviderDialogCancel}
      />
    </div>
  );
}

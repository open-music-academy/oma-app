import { Checkbox } from './checkbox.tsx';
import routes from './../utils/routes.js';
import { useSetUser } from './user-context.jsx';
import { useLocale } from './locale-context.jsx';
import EmailField from './email-field.jsx';
import UserStepsForm from './user-steps-form.jsx';
import { useGetCurrentUrl } from '../ui/hooks.js';
import React, { useEffect, useRef, useState, Fragment } from 'react';
import { useService } from './container-context.js';
import { useSettings } from './settings-context.js';
import { Trans, useTranslation } from 'react-i18next';
import PasswordField from './password-field.jsx';
import DisplayNameField from './display-name-field.jsx';
import UserApiClient from './../api-clients/user-api-client.js';
import { PENDING_USER_REGISTRATION_EXPIRATION_IN_MINUTES, SAVE_USER_RESULT } from './../domain/constants.js';

const ENTER_DATA_DEFAULT_VALUES = { email: '', password: '', displayName: '', agreement: false };

function RegistrationForm() {
  const setUser = useSetUser();
  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const enterDataFormRef = useRef(null);
  const getCurrentUrl = useGetCurrentUrl();
  const userApiClient = useService(UserApiClient);
  const { t } = useTranslation('registrationForm');
  const [createdUser, setCreatedUser] = useState(null);
  const [forbiddenEmails, setForbiddenEmails] = useState([]);

  // Validated after the render that passes the new list to the field's rule (a timeout can run before it in React 19)
  useEffect(() => {
    if (forbiddenEmails.length) {
      enterDataFormRef.current?.validateField('email', 'submit');
    }
  }, [forbiddenEmails]);

  const handleEnterDataStart = () => {
    setCreatedUser(null);
    setForbiddenEmails([]);
  };

  const handleEnterDataFinish = async ({ email, password, displayName }, form) => {
    enterDataFormRef.current = form;
    const { result, user } = await userApiClient.requestRegistration({
      email: email.trim(),
      password,
      displayName: displayName.trim()
    });

    switch (result) {
      case SAVE_USER_RESULT.success:
        setCreatedUser(user);
        return true;
      case SAVE_USER_RESULT.duplicateEmail:
        setForbiddenEmails(prevState => [...prevState, email.toLowerCase()]);
        return false;
      default:
        throw new Error(`Unknown result: ${result}`);
    }
  };

  const handleEnterCodeFinish = async ({ verificationCode }) => {
    const { user } = await userApiClient.completeRegistration({
      userId: createdUser._id,
      verificationCode: verificationCode.trim()
    });
    setUser(user);
    setCreatedUser(user);
  };

  const renderEnterDataFormContent = form => {
    const termsPage = settings.termsPage?.[uiLanguage];
    const validateAgreement = ({ value }) => (value ? undefined : t('common:confirmationValidationMessage'));
    return (
      <Fragment>
        <EmailField form={form} name="email" emailsInUse={forbiddenEmails} validateOn="onSubmit" />
        <PasswordField form={form} name="password" validateOn="onSubmit" />
        <DisplayNameField form={form} name="displayName" validateOn="onSubmit" />
        <form.AppField name="agreement" validators={{ onSubmit: validateAgreement }}>
          {field => (
            <field.FormItem valuePropName="checked">
              <Checkbox className="RegistrationForm-termsAndConditionsCheckbox [line-height:initial]!">
                <Trans
                  t={t}
                  i18nKey="termsAndConditionsConfirmation"
                  components={[
                    <a
                      key="terms-link"
                      title={termsPage?.linkTitle || null}
                      href={termsPage?.documentId ? routes.getDocUrl({ id: termsPage.documentId }) : '#'}
                    />
                  ]}
                />
              </Checkbox>
            </field.FormItem>
          )}
        </form.AppField>
        <div className="text-right text-(length:--oma-font-size-sm)">
          <a href={routes.getLoginUrl({ currentUrl: getCurrentUrl(), suppressRedirect: true })}>
            {t('common:logInAlternative')}
          </a>
        </div>
      </Fragment>
    );
  };

  return (
    <div className="RegistrationForm">
      <UserStepsForm
        title={t('formTitle')}
        enterDataFormDefaultValues={ENTER_DATA_DEFAULT_VALUES}
        renderEnterDataFormContent={renderEnterDataFormContent}
        enterDataFormButtonText={t('register')}
        codeExpirationInMinutes={PENDING_USER_REGISTRATION_EXPIRATION_IN_MINUTES}
        completedMessageTitle={t('completedMessageTitle')}
        completedMessageSubtitle={t('completedMessageSubTitle')}
        onEnterDataStart={handleEnterDataStart}
        onEnterDataFinish={handleEnterDataFinish}
        onEnterCodeFinish={handleEnterCodeFinish}
      />
    </div>
  );
}

export default RegistrationForm;

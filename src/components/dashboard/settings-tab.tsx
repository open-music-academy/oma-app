import type { CurrentUser } from '../../ui/client-types.ts';
import Info from '../info.tsx';
import routes from '../../utils/routes.ts';
import urlUtils from '../../utils/url-utils.ts';
import Logger from '../../common/logger.ts';
import { useLocale } from '../locale-context.tsx';
import MarkdownInput from '../markdown-input.tsx';
import { useDialogs } from '../dialog-context.tsx';
import EmailField from '../email-field.tsx';
import { Trans, useTranslation } from 'react-i18next';
import { useSetUser, useUser } from '../user-context.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import DisplayNameField from '../display-name-field.tsx';
import { confirmCloseAccount } from '../confirmation-dialogs.tsx';
import UserApiClient from '../../api-clients/user-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import React, { useEffect, useMemo, useState } from 'react';
import NeverScrollingTextArea from '../never-scrolling-text-area.tsx';
import { FormItem, useAppForm } from '../form.tsx';
import { Avatar } from '../avatar.tsx';
import { Input } from '../input.tsx';
import { Radio } from '../radio.tsx';
import { Switch } from '../switch.tsx';
import { toast } from 'sonner';
import { Button } from '../ui/button.tsx';
import IrreversibleActionsSection from '../irreversible-actions-section.tsx';
import { IconSend, IconSendOff } from '../icons/icons.tsx';
import { EMAIL_NOTIFICATION_FREQUENCY, SAVE_USER_RESULT } from '../../domain/constants.ts';
import { maxUserShortDescriptionLength, maxUserOrganizationLength } from '../../domain/validation-constants.ts';
import { inputCountClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

const RadioGroup = Radio.Group;

const AVATAR_SIZE = 110;

type ProfileValues = {
  displayName: string;
  organization: string;
  profileOverview: string;
  shortDescription: string;
};

type NotificationValues = Pick<CurrentUser, 'emailNotificationFrequency' | 'allowContactRequestEmails'>;

function SettingsTab() {
  const user = useUser()!;
  const setUser = useSetUser();
  const dialogs = useDialogs();
  const { uiLanguage } = useLocale();

  const { t } = useTranslation('settingsTab');
  const userApiClient = useSessionAwareApiClient(UserApiClient);

  const [isUserProfileFormDirty, setIsUserProfileFormDirty] = useState(false);
  const [isNotificationSettingsFormDirty, setIsNotificationSettingsFormDirty] = useState(false);
  const [accountAccessFormState, setAccountAccessFormState] = useState<{
    isDirty: boolean;
    email: string | null;
    forbiddenEmails: string[];
  }>({
    isDirty: false,
    email: null,
    forbiddenEmails: []
  });

  const gravatarUrl = urlUtils.getGravatarUrl(user.email!, AVATAR_SIZE);
  const gravatarRegistrationUrl = `https://${uiLanguage}.gravatar.com/`;

  useEffect(() => {
    setAccountAccessFormState(prev => ({ ...prev, email: user.email, isDirty: false }));
  }, [user]);

  const emailNotificationFrequencyOptions = useMemo(() => {
    return Object.values(EMAIL_NOTIFICATION_FREQUENCY).map(value => ({
      value,
      label: t(`emailNotificationFrequency_${value}`)
    }));
  }, [t]);

  const renderAvatarDescription = () => (
    <div>
      <Trans
        t={t}
        i18nKey="avatarDescription"
        components={[
          <a key="gravatar-link" href={gravatarRegistrationUrl} target="_blank" rel="noopener noreferrer" />
        ]}
      />
    </div>
  );

  const saveAccountAccessData = async ({ email }: { email: string }) => {
    try {
      const { result, user: updatedUser } = await userApiClient.saveUserAccount({ email });

      switch (result) {
        case SAVE_USER_RESULT.success:
          setUser(updatedUser);
          setAccountAccessFormState(prevState => ({ ...prevState, isDirty: false }));
          await toast.success(t('updateSuccessMessage'));
          break;
        case SAVE_USER_RESULT.duplicateEmail:
          setAccountAccessFormState(prevState => ({
            ...prevState,
            isDirty: true,
            forbiddenEmails: [...prevState.forbiddenEmails, email.toLowerCase()]
          }));
          await toast.error(t('updateErrorMessage'));
          break;
        default:
          throw new Error(`Unknown result: ${result}`);
      }
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleUserProfileFormValuesChange = () => {
    setIsUserProfileFormDirty(true);
  };

  const handleUserProfileFormFinish = async ({
    displayName,
    organization,
    profileOverview,
    shortDescription
  }: ProfileValues) => {
    try {
      const { user: updatedUser } = await userApiClient.saveUserProfile({
        displayName,
        organization,
        profileOverview,
        shortDescription
      });
      setUser(updatedUser);
      setIsUserProfileFormDirty(false);
      toast.success(t('updateSuccessMessage'));
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleAccountAccessFormValuesChange = () => {
    setAccountAccessFormState(prevState => ({ ...prevState, isDirty: true }));
  };

  const handleAccountAccessFormFinish = ({ email }: { email: string }) => {
    dialogs.confirmWithPassword(user.email!, () => saveAccountAccessData({ email }));
  };

  const handleNotificationSettingsFormValuesChange = () => {
    setIsNotificationSettingsFormDirty(true);
  };

  const handleNotificationSettingsFormFinish = async ({
    emailNotificationFrequency,
    allowContactRequestEmails
  }: NotificationValues) => {
    try {
      const { user: updatedUser } = await userApiClient.saveUserNotificationSettings({
        emailNotificationFrequency,
        allowContactRequestEmails
      });
      setUser(updatedUser);
      setIsNotificationSettingsFormDirty(false);
      toast.success(t('updateSuccessMessage'));
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleCloseAccountClick = () => {
    try {
      confirmCloseAccount(t, async () => {
        await userApiClient.closeUserAccount();
        window.location.href = routes.getLogoutUrl();
      });
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const userProfileForm = useAppForm({
    defaultValues: {
      displayName: user.displayName,
      organization: user.organization || '',
      shortDescription: user.shortDescription || '',
      profileOverview: user.profileOverview || ''
    },
    listeners: { onChange: handleUserProfileFormValuesChange },
    onSubmit: ({ value }) => handleUserProfileFormFinish(value)
  });

  const accountAccessForm = useAppForm({
    defaultValues: { email: user.email! },
    listeners: { onChange: handleAccountAccessFormValuesChange },
    onSubmit: ({ value }) => handleAccountAccessFormFinish(value)
  });

  const notificationSettingsForm = useAppForm({
    defaultValues: {
      emailNotificationFrequency: user.emailNotificationFrequency,
      allowContactRequestEmails: user.allowContactRequestEmails
    },
    listeners: { onChange: handleNotificationSettingsFormValuesChange },
    onSubmit: ({ value }) => handleNotificationSettingsFormFinish(value)
  });

  // Validated after the render that passes the new list to the field's rule
  useEffect(() => {
    if (accountAccessFormState.forbiddenEmails.length) {
      accountAccessForm.validateField('email', 'change');
    }
  }, [accountAccessFormState.forbiddenEmails, accountAccessForm]);

  const renderInputCount = ({ count, maxLength }: { count: number; maxLength?: number }) => {
    return <div className={inputCountClassName}>{`${count} / ${maxLength}`}</div>;
  };

  return (
    <div className="AccountSettingsTab">
      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('userProfileHeadline')}
      </div>
      <section className="px-0 py-content">
        <div className="mb-5 grid grid-flow-col items-center gap-content">
          <Avatar
            className="border border-border-light"
            shape="circle"
            size={AVATAR_SIZE}
            src={gravatarUrl}
            alt={user.displayName}
          />
          <div>
            <div className="mb-2.5">{t('avatarTitle')}</div>
            <div className="text-(length:--oma-font-size-sm)">{renderAvatarDescription()}</div>
          </div>
        </div>

        <userProfileForm.AppForm>
          <userProfileForm.Form layout="vertical">
            <DisplayNameField form={userProfileForm} name="displayName" className="max-w-[50%] phone:max-w-none" />
            <userProfileForm.AppField name="organization">
              {field => (
                <field.FormItem label={t('organization')} className="max-w-[50%] phone:max-w-none">
                  <Input
                    type="text"
                    maxLength={maxUserOrganizationLength}
                    showCount={{ formatter: renderInputCount }}
                  />
                </field.FormItem>
              )}
            </userProfileForm.AppField>
            <userProfileForm.AppField name="shortDescription">
              {field => (
                <field.FormItem
                  className="max-w-[50%] phone:max-w-none"
                  label={
                    <Info tooltip={t('common:shortDescriptionInfo')} iconAfterContent>
                      {t('common:shortDescription')}
                    </Info>
                  }
                >
                  <NeverScrollingTextArea minRows={2} maxLength={maxUserShortDescriptionLength} />
                </field.FormItem>
              )}
            </userProfileForm.AppField>
            <userProfileForm.AppField name="profileOverview">
              {field => (
                <field.FormItem label={t('profileOverview')}>
                  <MarkdownInput preview minRows={5} />
                </field.FormItem>
              )}
            </userProfileForm.AppField>
            <FormItem>
              <Button type="submit" disabled={!isUserProfileFormDirty}>
                {t('common:save')}
              </Button>
            </FormItem>
          </userProfileForm.Form>
        </userProfileForm.AppForm>
      </section>

      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('accountAccessHeadline')}
      </div>
      <section className="px-0 py-content">
        <accountAccessForm.AppForm>
          <accountAccessForm.Form layout="vertical">
            <EmailField
              form={accountAccessForm}
              name="email"
              className="max-w-[50%] phone:max-w-none"
              emailsInUse={accountAccessFormState.forbiddenEmails}
            />
            <FormItem>
              <a href={routes.getResetPasswordUrl()}>{t('resetPassword')}</a>
            </FormItem>
            <FormItem>
              <Button type="submit" disabled={!accountAccessFormState.isDirty}>
                {t('common:save')}
              </Button>
            </FormItem>
          </accountAccessForm.Form>
        </accountAccessForm.AppForm>
      </section>

      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('notificationSettingsHeadline')}
      </div>
      <section className="px-0 py-content">
        <notificationSettingsForm.AppForm>
          <notificationSettingsForm.Form layout="vertical">
            <notificationSettingsForm.AppField name="emailNotificationFrequency">
              {field => (
                <field.FormItem label={t('emailNotificationFrequency')}>
                  <RadioGroup options={emailNotificationFrequencyOptions} optionType="button" />
                </field.FormItem>
              )}
            </notificationSettingsForm.AppField>
            <notificationSettingsForm.AppField name="allowContactRequestEmails">
              {field => (
                <field.FormItem label={t('allowContactRequestEmails')} valuePropName="checked">
                  <Switch checkedChildren={<IconSend />} unCheckedChildren={<IconSendOff />} />
                </field.FormItem>
              )}
            </notificationSettingsForm.AppField>
            <FormItem>
              <Button type="submit" disabled={!isNotificationSettingsFormDirty}>
                {t('common:save')}
              </Button>
            </FormItem>
          </notificationSettingsForm.Form>
        </notificationSettingsForm.AppForm>
      </section>

      <IrreversibleActionsSection
        className="mt-[15px]"
        actions={[
          {
            name: t('closeAccount'),
            description: t('closeAccountDetails'),
            button: {
              text: t('closeAccount'),
              icon: <DeleteIcon />,
              onClick: handleCloseAccountClick
            }
          }
        ]}
      />
    </div>
  );
}

export default SettingsTab;

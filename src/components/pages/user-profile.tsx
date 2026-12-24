import Spinner from '../spinner.jsx';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.js';
import { useUser } from '../user-context.jsx';
import { useTranslation } from 'react-i18next';
import DocumentCard from '../document-card.tsx';
import JsPageTemplate from '../page-template.jsx';
import JsFavoriteToggle from '../favorite-toggle.jsx';
import { useService } from '../container-context.js';
import { useDateFormat } from '../locale-context.jsx';
import UserApiClient from '../../api-clients/user-api-client.js';
import { emailAddress } from '../form-schemas.ts';
import { submitForm, useAppForm } from '../form.tsx';
import { Avatar } from '../avatar.tsx';
import { Modal } from '../modal.tsx';
import { Input } from '../input.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { CardDocument } from '../document-card.tsx';
import DocumentApiClient from '../../api-clients/document-api-client.js';
import { IconSend, IconSendOff, IconPlus } from '../icons/icons.tsx';
import { useDebouncedFetchingState, useGetCurrentUrl } from '../../ui/hooks.js';
import { AVATAR_SIZE_BIG, CONTACT_REQUEST_EXPIRATION_IN_DAYS, FAVORITE_TYPE } from '../../domain/constants.js';
import { modalBodyClassName, modalClassName, pageTitleClassName } from '../utility-classes.ts';

const DOCUMENTS_BATCH_SIZE = 8;

// JavaScript modules whose inferred prop types are too narrow (their optional props)
const PageTemplate = JsPageTemplate as unknown as ComponentType<{ contentHeader?: ReactNode; children: ReactNode }>;
const FavoriteToggle = JsFavoriteToggle as unknown as ComponentType<{
  type: string;
  id: string;
  showAsButton?: boolean;
}>;

type ProfileUser = {
  _id: string;
  displayName: string;
  organization?: string;
  profileOverview?: string;
  avatarUrl?: string;
  accountClosedOn?: string | null;
  allowContactRequestEmails?: boolean;
};

type ProfileDocument = CardDocument & { _id: string };

type UserProfileProps = {
  initialState: {
    user: ProfileUser;
    contactRequestSentOn?: string | null;
  };
};

export default function UserProfile({ initialState }: UserProfileProps) {
  const { user } = initialState;
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('userProfile');
  const userApiClient = useService(UserApiClient);
  const documentApiClient = useService(DocumentApiClient);

  const viewingUser = useUser();
  const getCurrentUrl = useGetCurrentUrl();
  const [documents, setDocuments] = useState<ProfileDocument[]>([]);
  const [fetchingDocuments, setFetchingDocuments] = useDebouncedFetchingState(true);
  const [isContactRequestModalOpen, setIsContactRequestModalOpen] = useState(false);
  const [isSendingUserContactRequest, setIsSendingUserContactRequest] = useState(false);
  const [visibleDocumentsCount, setVisibleDocumentsCount] = useState(DOCUMENTS_BATCH_SIZE);
  const [contactRequestSentOn, setContactRequestSentOn] = useState(initialState.contactRequestSentOn);

  const contactEmailAddressSchema = emailAddress({
    requiredMessage: t('common:enterEmail'),
    invalidMessage: t('common:emailIsInvalid')
  });

  const contactRequestForm = useAppForm({
    formId: 'contactRequest',
    defaultValues: { contactEmailAddress: '' },
    onSubmit: ({ value }) => handleContactRequestFormFinish(value)
  });

  useEffect(() => {
    (async () => {
      setFetchingDocuments(true);
      const documentApiClientResponse = await documentApiClient.getPublicNonArchivedDocumentsByContributingUser({
        userId: user._id,
        createdOnly: true
      });
      setFetchingDocuments(false);
      setDocuments(documentApiClientResponse.documents);
    })();
  }, [user, setFetchingDocuments, documentApiClient]);

  const handleMoreDocumentsClick = () => {
    setVisibleDocumentsCount(visibleDocumentsCount + DOCUMENTS_BATCH_SIZE);
  };

  const handleContactRequestModalOk = () => {
    submitForm(contactRequestForm);
  };

  const handleContactRequestFormFinish = async ({ contactEmailAddress }: { contactEmailAddress?: string }) => {
    setIsSendingUserContactRequest(true);

    const response = await userApiClient.postContactRequest({ toUserId: user._id, contactEmailAddress });
    setContactRequestSentOn(response.contactRequestSentOn);

    setIsContactRequestModalOpen(false);
    setIsSendingUserContactRequest(false);
  };

  const handleContactRequestModalCancel = () => {
    setIsContactRequestModalOpen(false);
    contactRequestForm.reset();
  };

  const handleContactUserClick = () => {
    if (!viewingUser) {
      window.location.href = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
    } else {
      setIsContactRequestModalOpen(true);
    }
  };

  const renderDocumentCard = (doc: ProfileDocument, index: number) => {
    if (index >= visibleDocumentsCount) {
      return null;
    }
    return <DocumentCard doc={doc} key={doc._id} />;
  };

  const getContactUserTooltip = () => {
    if (!user.allowContactRequestEmails) {
      return t('contactRequestNotAllowedTooltip', { displayName: user.displayName });
    }
    return contactRequestSentOn
      ? t('contactRequestAlreadySentTooltip', {
          date: formatDate(contactRequestSentOn),
          retryInDays: CONTACT_REQUEST_EXPIRATION_IN_DAYS
        })
      : t('sendContactRequest');
  };

  const getContactUserIcon = () => (user.allowContactRequestEmails ? <IconSend /> : <IconSendOff />);

  const notShownDocumentsCount = Math.max(documents.length - visibleDocumentsCount, 0);
  const nextBatchSize = Math.min(DOCUMENTS_BATCH_SIZE, notShownDocumentsCount);

  return (
    <Fragment>
      <PageTemplate
        contentHeader={
          <div className="absolute left-0 z-(--oma-z-background) h-[180px] w-full [background:url(./images/homepage-hero-right.svg)_right_top_no-repeat,url(./images/homepage-hero-left.svg)_left_top_no-repeat_var(--oma-primary)]" />
        }
      >
        <div className="mt-[75px]">
          <div className="grid grid-flow-row justify-items-center">
            <div className="rounded-[50%] bg-white p-2.5">
              <Avatar
                className="border border-border-light"
                shape="circle"
                size={AVATAR_SIZE_BIG}
                src={user.avatarUrl}
                alt={user.displayName}
              />
            </div>
            <div className="ml-auto grid grid-flow-col gap-control-wide">
              {!user.accountClosedOn && (
                <Tooltip title={getContactUserTooltip()}>
                  <Button
                    variant="outline"
                    disabled={!user.allowContactRequestEmails || isSendingUserContactRequest || !!contactRequestSentOn}
                    onClick={handleContactUserClick}
                    size="icon"
                  >
                    {getContactUserIcon()}
                  </Button>
                </Tooltip>
              )}
              <FavoriteToggle type={FAVORITE_TYPE.user} id={user._id} showAsButton />
            </div>
            <div className="relative">
              <div className={pageTitleClassName}>{user.displayName}</div>
            </div>
            <div className="mt-[15px] text-foreground-secondary">{user.organization}</div>
            <section className="mt-[15px] max-w-[700px]">
              <Markdown>{user.profileOverview}</Markdown>
            </section>
          </div>

          {!!user.accountClosedOn && (
            <div className="pointer-events-none flex cursor-default justify-center font-bold text-(length:--oma-font-size-xl) text-foreground-secondary italic">
              {t('common:accountClosed')}
            </div>
          )}

          {!!fetchingDocuments && <Spinner />}

          {!fetchingDocuments && !!documents.length && (
            <section className="mt-[50px]">
              <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
                {t('documentsHeadline')}
              </div>
              <div className="mt-[-25px] ml-[-25px] flex flex-row flex-wrap items-start px-0 py-content *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px] phone:mt-[-15px] phone:ml-[-15px] phone:flex-col phone:items-center">
                {documents.map(renderDocumentCard)}
              </div>
              {!!nextBatchSize && (
                <div className="px-0 pt-0 pb-content phone:pl-[20px]">
                  <Button onClick={handleMoreDocumentsClick}>
                    <IconPlus />
                    {t('moreButton', { count: nextBatchSize })}
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </PageTemplate>

      {!!viewingUser && (
        <Modal
          centered
          className={modalClassName}
          title={t('sendContactRequest')}
          open={isContactRequestModalOpen}
          okText={t('contactRequestModalOkButton')}
          cancelText={t('common:cancel')}
          okButtonProps={{ loading: isSendingUserContactRequest }}
          cancelButtonProps={{ disabled: isSendingUserContactRequest }}
          onOk={handleContactRequestModalOk}
          onCancel={handleContactRequestModalCancel}
          destroyOnClose
        >
          <div className={`${modalBodyClassName} grid grid-flow-row gap-[30px]`}>
            <Markdown>{t('contactRequestModalInfoMarkdown', { displayName: user.displayName })}</Markdown>
            <contactRequestForm.AppForm>
              <contactRequestForm.Form>
                <contactRequestForm.AppField
                  name="contactEmailAddress"
                  validators={{ onSubmit: contactEmailAddressSchema }}
                >
                  {field => (
                    <field.FormItem label={t('contactEmailAddressLabel')} labelClassName="ps-0" required>
                      <Input
                        disabled={isSendingUserContactRequest}
                        // I-028: passes the keyboard event, kept as it was
                        onPressEnter={event =>
                          handleContactRequestFormFinish(event as { contactEmailAddress?: string })
                        }
                      />
                    </field.FormItem>
                  )}
                </contactRequestForm.AppField>
              </contactRequestForm.Form>
            </contactRequestForm.AppForm>
          </div>
        </Modal>
      )}
    </Fragment>
  );
}

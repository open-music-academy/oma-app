import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import Markdown from '../markdown.jsx';
import routes from '../../utils/routes.js';
import { useUser } from '../user-context.jsx';
import { useTranslation } from 'react-i18next';
import DocumentCard from '../document-card.jsx';
import PageTemplate from '../page-template.jsx';
import FavoriteToggle from '../favorite-toggle.jsx';
import { useService } from '../container-context.js';
import { useDateFormat } from '../locale-context.jsx';
import UserApiClient from '../../api-clients/user-api-client.js';
import { publicUserShape } from '../../ui/default-prop-types.js';
import { emailAddress } from '../form-schemas.ts';
import { submitForm, useAppForm } from '../form.tsx';
import { Avatar } from '../avatar.tsx';
import { Modal } from '../modal.tsx';
import { Input } from '../input.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import DocumentApiClient from '../../api-clients/document-api-client.js';
import { ContactUserIcon, ContactUserNotAllowedIcon, PlusIcon } from '../icons/icons.tsx';
import { useDebouncedFetchingState, useGetCurrentUrl } from '../../ui/hooks.js';
import { AVATAR_SIZE_BIG, CONTACT_REQUEST_EXPIRATION_IN_DAYS, FAVORITE_TYPE } from '../../domain/constants.js';

const DOCUMENTS_BATCH_SIZE = 8;

export default function UserProfile({ initialState }) {
  const { user } = initialState;
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('userProfile');
  const userApiClient = useService(UserApiClient);
  const documentApiClient = useService(DocumentApiClient);

  const viewingUser = useUser();
  const getCurrentUrl = useGetCurrentUrl();
  const [documents, setDocuments] = useState([]);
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

  const handleContactRequestFormFinish = async ({ contactEmailAddress }) => {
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
      window.location = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
    } else {
      setIsContactRequestModalOpen(true);
    }
  };

  const renderDocumentCard = (doc, index) => {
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

  const getContactUserIcon = () =>
    user.allowContactRequestEmails ? <ContactUserIcon /> : <ContactUserNotAllowedIcon />;

  const notShownDocumentsCount = Math.max(documents.length - visibleDocumentsCount, 0);
  const nextBatchSize = Math.min(DOCUMENTS_BATCH_SIZE, notShownDocumentsCount);

  return (
    <Fragment>
      <PageTemplate contentHeader={<div className="UserProfilePage-contentHeader" />}>
        <div className="UserProfilePage">
          <div className="UserProfilePage-profile">
            <div className="UserProfilePage-profileAvatar">
              <Avatar
                className="u-avatar"
                shape="circle"
                size={AVATAR_SIZE_BIG}
                src={user.avatarUrl}
                alt={user.displayName}
              />
            </div>
            <div className="UserProfilePage-profileButtons">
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
            <div className="UserProfilePage-profileTitle">
              <div className="u-page-title">{user.displayName}</div>
            </div>
            <div className="UserProfilePage-profileOrganization">{user.organization}</div>
            <section className="UserProfilePage-profileOverview">
              <Markdown>{user.profileOverview}</Markdown>
            </section>
          </div>

          {!!user.accountClosedOn && <div className="UserProfilePage-accountClosed">{t('common:accountClosed')}</div>}

          {!!fetchingDocuments && <Spinner />}

          {!fetchingDocuments && !!documents.length && (
            <section className="UserProfilePage-section">
              <div className="UserProfilePage-sectionHeadline">{t('documentsHeadline')}</div>
              <div className="UserProfilePage-sectionCards">{documents.map(renderDocumentCard)}</div>
              {!!nextBatchSize && (
                <div className="UserProfilePage-sectionMoreButton">
                  <Button onClick={handleMoreDocumentsClick}>
                    <PlusIcon aria-label="plus" />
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
          className="u-modal"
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
          <div className="u-modal-body UserProfilePage-contactRequestModalContent">
            <Markdown>{t('contactRequestModalInfoMarkdown', { displayName: user.displayName })}</Markdown>
            <contactRequestForm.AppForm>
              <contactRequestForm.Form>
                <contactRequestForm.AppField
                  name="contactEmailAddress"
                  validators={{ onSubmit: contactEmailAddressSchema }}
                >
                  {field => (
                    <field.FormItem label={t('contactEmailAddressLabel')} labelClassName="ps-0" required>
                      <Input disabled={isSendingUserContactRequest} onPressEnter={handleContactRequestFormFinish} />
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

UserProfile.propTypes = {
  initialState: PropTypes.shape({
    user: publicUserShape.isRequired,
    contactRequestSentOn: PropTypes.string
  }).isRequired
};

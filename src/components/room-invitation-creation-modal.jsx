import Info from './info.jsx';
import PropTypes from 'prop-types';
import { Modal } from './modal.tsx';
import { submitForm, useAppForm } from './form.tsx';
import Logger from '../common/logger.js';
import { useIsMounted } from '../ui/hooks.js';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { handleApiError } from '../ui/error-helper.js';
import inputValidators from '../utils/input-validators.js';
import RoomApiClient from '../api-clients/room-api-client.js';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import NeverScrollingTextArea from './never-scrolling-text-area.jsx';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

const normalizeEmails = value => value.toLowerCase();
const extractEmails = value => value.match(/[^\s;,]+/g) || [];

function RoomInvitationCreationModal({ isOpen, onOk, onCancel, roomId }) {
  const isMounted = useIsMounted();
  const { t } = useTranslation('roomInvitationCreationModal');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [isLoading, setIsLoading] = useState(false);

  const validateEmails = ({ value }) => {
    const emails = extractEmails(value);
    if (!emails.length) {
      return t('emailsRequired');
    }
    if (emails.some(token => !inputValidators.isValidEmail(token))) {
      return t('notAllEmailsValid');
    }
    return undefined;
  };

  const handleOnEmailsChange = event => {
    const element = event.target;
    const caret = element.selectionStart;
    window.requestAnimationFrame(() => {
      element.selectionStart = caret;
      element.selectionEnd = caret;
    });
  };

  const handleFormFinish = async values => {
    try {
      setIsLoading(true);
      const emails = extractEmails(values.emails);
      const invitations = await roomApiClient.addRoomInvitations({ emails, roomId });
      onOk(invitations);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalCancel = () => {
    onCancel();
  };

  const handleModalOk = () => {
    submitForm(form);
  };

  const form = useAppForm({
    defaultValues: { emails: '' },
    onSubmit: ({ value }) => handleFormFinish(value)
  });

  useEffect(() => {
    if (isOpen) {
      form.reset();
    }
  }, [form, isOpen]);

  return (
    !!isMounted.current && (
      <Modal
        title={t('sendRoomInvitations')}
        className={modalClassName}
        onCancel={handleModalCancel}
        onOk={handleModalOk}
        open={isOpen}
        okButtonProps={{ loading: isLoading }}
        forceRender
      >
        <form.AppForm>
          <form.Form layout="vertical" className={modalBodyClassName}>
            <form.AppField name="emails" validators={{ onChange: validateEmails }}>
              {field => (
                <field.FormItem
                  label={
                    <Info tooltip={t('emailAddressesInfo')} iconAfterContent>
                      {t('emailAddresses')}
                    </Info>
                  }
                  normalize={normalizeEmails}
                >
                  <NeverScrollingTextArea onChange={handleOnEmailsChange} minRows={3} />
                </field.FormItem>
              )}
            </form.AppField>
          </form.Form>
        </form.AppForm>
      </Modal>
    )
  );
}

RoomInvitationCreationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onOk: PropTypes.func.isRequired,
  roomId: PropTypes.string.isRequired
};

export default RoomInvitationCreationModal;

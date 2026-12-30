import type { ChangeEvent } from 'react';
import type { ClientRoomInvitation } from '../ui/client-types.ts';
import Info from './info.tsx';
import { Modal } from './modal.tsx';
import { submitForm, useAppForm } from './form.tsx';
import Logger from '../common/logger.ts';
import { useIsMounted } from '../ui/hooks.ts';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { handleApiError } from '../ui/error-helper.ts';
import inputValidators from '../utils/input-validators.ts';
import RoomApiClient from '../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import NeverScrollingTextArea from './never-scrolling-text-area.tsx';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

const normalizeEmails = (value: unknown) => (value as string).toLowerCase();
const extractEmails = (value: string): string[] => value.match(/[^\s;,]+/g) || [];

type RoomInvitationCreationModalProps = {
  isOpen: boolean;
  onCancel: () => void;
  onOk: (invitations: ClientRoomInvitation[]) => void;
  roomId: string;
};

function RoomInvitationCreationModal({ isOpen, onOk, onCancel, roomId }: RoomInvitationCreationModalProps) {
  const isMounted = useIsMounted();
  const { t } = useTranslation('roomInvitationCreationModal');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [isLoading, setIsLoading] = useState(false);

  const validateEmails = ({ value }: { value: string }) => {
    const emails = extractEmails(value);
    if (!emails.length) {
      return t('emailsRequired');
    }
    if (emails.some((token: string) => !inputValidators.isValidEmail(token))) {
      return t('notAllEmailsValid');
    }
    return undefined;
  };

  const handleOnEmailsChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const element = event.target;
    const caret = element.selectionStart;
    window.requestAnimationFrame(() => {
      element.selectionStart = caret;
      element.selectionEnd = caret;
    });
  };

  const handleFormFinish = async (values: { emails: string }) => {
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

export default RoomInvitationCreationModal;

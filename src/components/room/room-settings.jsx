import PropTypes from 'prop-types';
import routes from '../../utils/routes.js';
import Logger from '../../common/logger.js';
import { submitForm, useAppForm } from '../form.tsx';
import { toast } from 'sonner';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import MarkdownInput from '../markdown-input.jsx';
import RoomMetadataForm from '../room-metadata-form.jsx';
import DeleteIcon from '../icons/general/delete-icon.jsx';
import { handleApiError } from '../../ui/error-helper.js';
import { roomShape } from '../../ui/default-prop-types.js';
import { confirmRoomDelete } from '../confirmation-dialogs.jsx';
import RoomApiClient from '../../api-clients/room-api-client.js';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import IrreversibleActionsSection from '../irreversible-actions-section.jsx';

const logger = new Logger(import.meta.url);

export default function RoomSettings({ room, onChange }) {
  const metadataFormRef = useRef(null);
  const { t } = useTranslation('roomSettings');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [isRoomContentUpdateButtonDisabled, setIsRoomContentUpdateButtonDisabled] = useState(true);
  const [isRoomMetadataUpdateButtonDisabled, setIsRoomMetadataUpdateButtonDisabled] = useState(true);

  const handleRoomDelete = async () => {
    try {
      await roomApiClient.deleteRoom({ roomId: room._id });
      window.location = routes.getDashboardUrl({ tab: 'rooms' });
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  };

  const handleDeleteRoomClick = () => {
    confirmRoomDelete(t, room.name, handleRoomDelete);
  };

  const handleUpdateRoomContentClick = () => {
    submitForm(contentForm);
  };

  const handleRoomContentFormFieldsChanged = () => {
    setIsRoomContentUpdateButtonDisabled(false);
  };

  const handleRoomContentFormSubmitted = async ({ overview }) => {
    try {
      const response = await roomApiClient.updateRoomContent({ roomId: room._id, overview });

      onChange(response.room);
      setIsRoomContentUpdateButtonDisabled(true);
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleUpdateRoomMetadataClick = () => {
    if (metadataFormRef.current) {
      submitForm(metadataFormRef.current);
    }
  };

  const handleRoomMetadataFormSubmitted = async ({ name, slug, isCollaborative, shortDescription }) => {
    try {
      const response = await roomApiClient.updateRoomMetadata({
        roomId: room._id,
        name,
        slug,
        isCollaborative,
        shortDescription
      });

      onChange(response.room);
      setIsRoomMetadataUpdateButtonDisabled(true);
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleRoomMetadataFormFieldsChanged = () => {
    setIsRoomMetadataUpdateButtonDisabled(false);
  };

  const contentForm = useAppForm({
    formId: 'room-content-form',
    defaultValues: { overview: room.overview },
    listeners: { onChange: handleRoomContentFormFieldsChanged },
    onSubmit: ({ value }) => handleRoomContentFormSubmitted(value)
  });

  return (
    <div className="RoomSettings">
      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('contentHeadline')}
      </div>
      <section className="px-0 py-content">
        <contentForm.AppForm>
          <contentForm.Form layout="vertical">
            <contentForm.AppField name="overview">
              {field => (
                <field.FormItem label={t('overview')}>
                  <MarkdownInput preview />
                </field.FormItem>
              )}
            </contentForm.AppField>
          </contentForm.Form>
        </contentForm.AppForm>
        <Button disabled={isRoomContentUpdateButtonDisabled} onClick={handleUpdateRoomContentClick}>
          {t('common:update')}
        </Button>
      </section>
      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('metadataHeadline')}
      </div>
      <section className="px-0 py-content">
        <RoomMetadataForm
          editMode
          room={room}
          formRef={metadataFormRef}
          onSubmit={handleRoomMetadataFormSubmitted}
          onFieldsChange={handleRoomMetadataFormFieldsChanged}
        />
        <Button disabled={isRoomMetadataUpdateButtonDisabled} onClick={handleUpdateRoomMetadataClick}>
          {t('common:update')}
        </Button>
      </section>
      <IrreversibleActionsSection
        className="mt-[40px]!"
        actions={[
          {
            name: t('deleteTitle'),
            description: t('deleteDescription'),
            button: {
              text: t('deleteButton'),
              icon: <DeleteIcon />,
              onClick: handleDeleteRoomClick
            }
          }
        ]}
      />
    </div>
  );
}

RoomSettings.propTypes = {
  room: roomShape.isRequired,
  onChange: PropTypes.func.isRequired
};

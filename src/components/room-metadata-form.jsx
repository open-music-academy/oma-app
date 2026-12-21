import React from 'react';
import Info from './info.jsx';
import PropTypes from 'prop-types';
import { Checkbox } from './checkbox.tsx';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { requiredText } from './form-schemas.ts';
import { useAppForm } from './form.tsx';
import inputValidators from '../utils/input-validators.js';
import { roomMetadataProps } from '../ui/default-prop-types.js';
import NeverScrollingTextArea from './never-scrolling-text-area.jsx';
import { maxRoomShortDescriptionLength } from '../domain/validation-constants.js';
import { noop } from '../utils/noop.ts';

// The room's metadata. `formRef` receives the form (made with `useAppForm`): the parent submits it with `submitForm`
// and resets it with `reset()`.
function RoomMetadataForm({ room, editMode = false, formRef, onFieldsChange = noop, onSubmit }) {
  const { t } = useTranslation('roomMetadataForm');

  const form = useAppForm({
    formId: 'room-metadata-form',
    defaultValues: {
      name: room.name,
      shortDescription: room.shortDescription,
      slug: room.slug,
      isCollaborative: room.isCollaborative
    },
    listeners: { onChange: () => onFieldsChange() },
    onSubmit: ({ value: { name, slug, isCollaborative, shortDescription } }) =>
      onSubmit({ name, slug, isCollaborative, shortDescription })
  });
  formRef.current = form;

  const nameSchema = requiredText(t('roomNameRequired'));
  const validateSlug = ({ value }) =>
    value && !inputValidators.isValidSlug(value) ? t('common:invalidSlug') : undefined;

  const columns = editMode ? 'half' : undefined;

  return (
    <form.AppForm>
      <form.Form layout="vertical">
        <form.AppField name="name" validators={{ onChange: nameSchema }}>
          {field => (
            <field.FormItem label={t('common:name')} required columns={columns}>
              <Input />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="shortDescription">
          {field => (
            <field.FormItem
              columns={columns}
              label={
                <Info tooltip={t('common:shortDescriptionInfo')} iconAfterContent>
                  {t('common:shortDescription')}
                </Info>
              }
            >
              <NeverScrollingTextArea minRows={2} maxLength={maxRoomShortDescriptionLength} />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="slug" validators={{ onChange: validateSlug }}>
          {field => (
            <field.FormItem
              columns={columns}
              label={
                <Info tooltip={t('common:slugInfo')} iconAfterContent>
                  {t('common:slug')}
                </Info>
              }
            >
              <Input />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="isCollaborative">
          {field => (
            <field.FormItem valuePropName="checked">
              <Checkbox>
                <Info tooltip={t('isCollaborativeInfo')} iconAfterContent>
                  <span className="text-foreground">{t('isCollaborativeLabel')}</span>
                </Info>
              </Checkbox>
            </field.FormItem>
          )}
        </form.AppField>
      </form.Form>
    </form.AppForm>
  );
}

const roomMetadataFormShape = {
  ...roomMetadataProps,
  _id: PropTypes.string
};

RoomMetadataForm.propTypes = {
  editMode: PropTypes.bool,
  formRef: PropTypes.shape({
    current: PropTypes.object
  }).isRequired,
  onFieldsChange: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  room: PropTypes.shape(roomMetadataFormShape).isRequired
};

export default RoomMetadataForm;

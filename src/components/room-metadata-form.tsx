import type { AnyFormApi } from '@tanstack/react-form';
import type { ClientRoom } from '../ui/client-types.ts';
import React from 'react';
import Info from './info.tsx';
import { Checkbox } from './checkbox.tsx';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { requiredText } from './form-schemas.ts';
import { useAppForm } from './form.tsx';
import inputValidators from '../utils/input-validators.ts';
import NeverScrollingTextArea from './never-scrolling-text-area.tsx';
import { maxRoomShortDescriptionLength } from '../domain/validation-constants.ts';
import { noop } from '../utils/noop.ts';

export type RoomMetadata = Pick<ClientRoom, 'name' | 'slug' | 'isCollaborative' | 'shortDescription'>;

/** What the parent may do with the form */
export type RoomMetadataFormApi = AnyFormApi;

// The room's metadata. `formRef` receives the form (made with `useAppForm`): the parent submits it with `submitForm`
// and resets it with `reset()`.
type RoomMetadataFormProps = {
  editMode?: boolean;
  formRef: { current: RoomMetadataFormApi | null };
  onFieldsChange?: () => void;
  onSubmit: (metadata: RoomMetadata) => void;
  room: RoomMetadata;
};

function RoomMetadataForm({ room, editMode = false, formRef, onFieldsChange = noop, onSubmit }: RoomMetadataFormProps) {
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
  const validateSlug = ({ value }: { value: string }) =>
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

export default RoomMetadataForm;

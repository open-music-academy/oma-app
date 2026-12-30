import Info from '../../info.tsx';
import React, { useMemo } from 'react';
import TagSelect from '../../tag-select.tsx';
import { useStore } from '@tanstack/react-form';
import type { RefObject } from 'react';
import { type AnyFormApi, useAppForm } from '../../form.tsx';
import type { MediaLibraryItemMetadata } from '../shared/types.ts';
import { Checkbox } from '../../checkbox.tsx';
import { Radio } from '../../radio.tsx';
import Logger from '../../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import LicenseSelect from '../../license-select.tsx';
import { handleApiError } from '../../../ui/error-helper.ts';
import LanguageSelect from '../../localization/language-select.tsx';
import { useSessionAwareApiClient } from '../../../ui/api-helper.ts';
import NeverScrollingTextArea from '../../never-scrolling-text-area.tsx';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.ts';
import { maxMediaLibraryItemShortDescriptionLength } from '../../../domain/validation-constants.ts';

const RadioGroup = Radio.Group;

type FieldWithForm = { form: { getFieldValue: (name: 'allRightsReserved') => boolean } };

const logger = new Logger(import.meta.url);

export type MediaLibraryMetadataFormValues = MediaLibraryItemMetadata & {
  optimizeImages: boolean;
  allRightsReservedConfirmed: boolean;
};

// The metadata of media library items. `formRef` receives the form (made with `useAppForm`): the parent submits it with
// `submitForm` and resets it with `reset()`.
type MediaLibraryMetadataFormProps = {
  formRef: RefObject<AnyFormApi | null>;
  file?: Partial<MediaLibraryItemMetadata> | null;
  useOptimizeImages?: boolean;
  disableOptimizeImages?: boolean;
  useAllRightsReserved?: boolean;
  onFinish: (values: MediaLibraryMetadataFormValues) => void;
};

function MediaLibraryMetadataForm({
  formRef,
  file = null,
  useAllRightsReserved = true,
  useOptimizeImages = true,
  disableOptimizeImages = false,
  onFinish
}: MediaLibraryMetadataFormProps) {
  const { t } = useTranslation('mediaLibraryMetadataForm');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  const initialFormValues = useMemo((): MediaLibraryMetadataFormValues => {
    return {
      shortDescription: '',
      languages: [],
      licenses: [],
      allRightsReserved: false,
      tags: [],
      ...file,
      optimizeImages: true,
      allRightsReservedConfirmed: file?.allRightsReserved || false
    };
  }, [file]);

  const form = useAppForm({
    defaultValues: initialFormValues,
    onSubmit: ({ value }) => onFinish(value)
  });
  formRef.current = form;

  const isAllRightsReservedChecked = useStore(form.store, state => state.values.allRightsReserved);

  const allRightsReservedOptions = useMemo(
    () => [
      { label: t('freeLicense'), value: false },
      { label: t('common:allRightsReserved'), value: true }
    ],
    [t]
  );

  const handleMediaLibraryTagSuggestionsNeeded = (searchText: string) => {
    return mediaLibraryApiClient.getMediaLibraryTagSuggestions(searchText).catch(error => {
      handleApiError({ error, logger, t });
      return [];
    });
  };

  // Switching between a free license and all rights reserved empties the licenses and the confirmation, untouched and
  // without errors
  const handleAllRightsReservedChange = () => {
    for (const [name, value] of [
      ['licenses', []],
      ['allRightsReservedConfirmed', false]
    ] as const) {
      form.setFieldValue(name, value as string[] & boolean, { dontUpdateMeta: true, dontValidate: true });
      form.setFieldMeta(name, meta => ({ ...meta, errorMap: {}, isTouched: false }));
    }
  };

  const validateLicenses = ({ value, fieldApi }: { value: string[]; fieldApi: FieldWithForm }) =>
    !fieldApi.form.getFieldValue('allRightsReserved') && !value?.length ? t('licensesRequired') : undefined;

  const validateAllRightsReservedConfirmed = ({ value, fieldApi }: { value: boolean; fieldApi: FieldWithForm }) =>
    fieldApi.form.getFieldValue('allRightsReserved') && !value ? t('common:confirmationValidationMessage') : undefined;

  const validateTags = ({ value }: { value: string[] }) => (value?.length ? undefined : t('tagsRequired'));

  return (
    <form.AppForm>
      <form.Form layout="vertical">
        <form.AppField name="shortDescription">
          {field => (
            <field.FormItem
              label={
                <Info tooltip={t('common:shortDescriptionInfo')} iconAfterContent>
                  {t('common:shortDescription')}
                </Info>
              }
            >
              <NeverScrollingTextArea rows={3} maxLength={maxMediaLibraryItemShortDescriptionLength} />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="languages">
          {field => (
            <field.FormItem label={t('common:languages')}>
              <LanguageSelect multi />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="allRightsReserved" listeners={{ onChange: handleAllRightsReservedChange }}>
          {field => (
            <field.FormItem hidden={!useAllRightsReserved}>
              <RadioGroup optionType="button" options={allRightsReservedOptions} />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="licenses" validators={{ onChange: validateLicenses }}>
          {field => (
            <field.FormItem
              label={t('common:licenses')}
              required={!isAllRightsReservedChecked}
              hidden={isAllRightsReservedChecked}
            >
              <LicenseSelect multi />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="allRightsReservedConfirmed" validators={{ onChange: validateAllRightsReservedConfirmed }}>
          {field => (
            <field.FormItem valuePropName="checked" hidden={!isAllRightsReservedChecked}>
              <Checkbox>{t('allRightsReservedConfirmationWarning')}</Checkbox>
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="tags" validators={{ onChange: validateTags }}>
          {field => (
            <field.FormItem
              required
              label={
                <Info tooltip={t('tagsInfo')} iconAfterContent>
                  {t('common:tags')}
                </Info>
              }
            >
              <TagSelect
                placeholder={t('common:tagsPlaceholder')}
                onSuggestionsNeeded={handleMediaLibraryTagSuggestionsNeeded}
              />
            </field.FormItem>
          )}
        </form.AppField>
        <form.AppField name="optimizeImages">
          {field => (
            <field.FormItem valuePropName="checked" hidden={!useOptimizeImages}>
              <Checkbox disabled={disableOptimizeImages}>{t('common:optimizeImages')}</Checkbox>
            </field.FormItem>
          )}
        </form.AppField>
      </form.Form>
    </form.AppForm>
  );
}

export default MediaLibraryMetadataForm;

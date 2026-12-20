import Info from '../../info.jsx';
import PropTypes from 'prop-types';
import React, { useMemo } from 'react';
import TagSelect from '../../tag-select.jsx';
import { useStore } from '@tanstack/react-form';
import { useAppForm } from '../../form.tsx';
import { Checkbox } from '../../checkbox.tsx';
import { Radio } from '../../radio.tsx';
import Logger from '../../../common/logger.js';
import { useTranslation } from 'react-i18next';
import LicenseSelect from '../../license-select.jsx';
import { handleApiError } from '../../../ui/error-helper.js';
import LanguageSelect from '../../localization/language-select.jsx';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import NeverScrollingTextArea from '../../never-scrolling-text-area.jsx';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import { maxMediaLibraryItemShortDescriptionLength } from '../../../domain/validation-constants.js';

const RadioGroup = Radio.Group;

const logger = new Logger(import.meta.url);

// The metadata of media library items. `formRef` receives the form (made with `useAppForm`): the parent submits it with
// `submitForm` and resets it with `reset()`.
function MediaLibraryMetadataForm({
  formRef,
  file = null,
  useAllRightsReserved = true,
  useOptimizeImages = true,
  disableOptimizeImages = false,
  onFinish
}) {
  const { t } = useTranslation('mediaLibraryMetadataForm');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  const initialFormValues = useMemo(() => {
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

  const handleMediaLibraryTagSuggestionsNeeded = searchText => {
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
    ]) {
      form.setFieldValue(name, value, { dontUpdateMeta: true, dontValidate: true });
      form.setFieldMeta(name, meta => ({ ...meta, errorMap: {}, isTouched: false }));
    }
  };

  const validateLicenses = ({ value, fieldApi }) =>
    !fieldApi.form.getFieldValue('allRightsReserved') && !value?.length ? t('licensesRequired') : undefined;

  const validateAllRightsReservedConfirmed = ({ value, fieldApi }) =>
    fieldApi.form.getFieldValue('allRightsReserved') && !value ? t('common:confirmationValidationMessage') : undefined;

  const validateTags = ({ value }) => (value?.length ? undefined : t('tagsRequired'));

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

MediaLibraryMetadataForm.propTypes = {
  formRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
  file: PropTypes.shape({
    shortDescription: PropTypes.string,
    languages: PropTypes.arrayOf(PropTypes.string),
    allRightsReserved: PropTypes.bool,
    licenses: PropTypes.arrayOf(PropTypes.string),
    tags: PropTypes.arrayOf(PropTypes.string)
  }),
  useOptimizeImages: PropTypes.bool,
  disableOptimizeImages: PropTypes.bool,
  useAllRightsReserved: PropTypes.bool,
  onFinish: PropTypes.func.isRequired
};

export default MediaLibraryMetadataForm;

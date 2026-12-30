import type { AlertType } from '../alert.tsx';
import type { RadioChangeEvent } from '../radio.tsx';
import type { ChangeEvent } from 'react';
import type { SettingsAnnouncement } from '../../ui/client-types.ts';
import { Radio } from '../radio.tsx';
import React, { memo } from 'react';
import Markdown from '../markdown.tsx';
import CustomAlert from '../custom-alert.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../markdown-input.tsx';
import { FormItem } from '../form.tsx';

const ANNOUNCEMENT_TYPE = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'error'
};

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

type AnnouncementSettingsProps = {
  announcement?: SettingsAnnouncement | null;
  onChange: (announcement: SettingsAnnouncement) => void;
};

function AnnouncementSettings({ announcement = null, onChange }: AnnouncementSettingsProps) {
  const { t } = useTranslation('announcementSettings');

  const text = announcement?.text || '';
  const type = announcement?.type || ANNOUNCEMENT_TYPE.info;

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange({ text: event.target.value, type });
  };

  const handleTypeChange = (event: RadioChangeEvent) => {
    onChange({ text, type: event.target.value as string });
  };

  return (
    <div>
      <FormItem columns="full" label={t('common:text')}>
        <MarkdownInput inline value={text} onChange={handleTextChange} />
      </FormItem>
      <FormItem columns="full" label={t('common:type')}>
        <RadioGroup value={type} onChange={handleTypeChange}>
          <RadioButton value={ANNOUNCEMENT_TYPE.success}>
            {t(`announcementType_${ANNOUNCEMENT_TYPE.success}`)}
          </RadioButton>
          <RadioButton value={ANNOUNCEMENT_TYPE.info}>{t(`announcementType_${ANNOUNCEMENT_TYPE.info}`)}</RadioButton>
          <RadioButton value={ANNOUNCEMENT_TYPE.warning}>
            {t(`announcementType_${ANNOUNCEMENT_TYPE.warning}`)}
          </RadioButton>
          <RadioButton value={ANNOUNCEMENT_TYPE.error}>{t(`announcementType_${ANNOUNCEMENT_TYPE.error}`)}</RadioButton>
        </RadioGroup>
      </FormItem>
      <FormItem columns="full" label={t('common:preview')}>
        <CustomAlert banner message={<Markdown>{text}</Markdown>} type={type as AlertType} />
      </FormItem>
    </div>
  );
}

export default memo(AnnouncementSettings);

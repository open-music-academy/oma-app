import memoizee from 'memoizee';
import classNames from 'classnames';
import React, { useState } from 'react';
import { Radio } from './radio.tsx';
import { Popover } from './popover.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { IconCircleFilled } from './icons/icons.tsx';
import {
  MEDIA_USAGE_KEYS,
  MEDIA_USAGE_FILTER_CRITERIA_VALUES,
  usageFilterValueToUsageFilterMap,
  usageFilterMapToUsageFilterValue,
  type MediaUsageFilterCriteriaValue,
  type MediaUsageKey
} from '../utils/media-usage-utils.ts';
import { noop } from '../utils/noop.ts';

const stringToMapMemoized = memoizee(usageFilterValueToUsageFilterMap, { max: 1 });
const mapToStringMemoized = memoizee(usageFilterMapToUsageFilterValue, { max: 1 });

const defaultPopoverOptionValues = usageFilterValueToUsageFilterMap('');

const usageOptionDisplayIconColorClasses = {
  i: 'text-foreground-secondary',
  y: 'text-success',
  n: 'text-destructive'
};

type MediaUsageSelectProps = {
  value?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
};

function MediaUsageSelect({ value = '', onChange = noop, disabled = false }: MediaUsageSelectProps) {
  const { t } = useTranslation('mediaUsageSelect');
  const optionValues = stringToMapMemoized(value);
  const [isEditorPopoverOpen, setIsEditorPopoverOpen] = useState(false);
  const [editorPopoverOptionValues, setEditorPopoverOptionValues] = useState(defaultPopoverOptionValues);

  const applyEditorPopoverChanges = () => {
    setIsEditorPopoverOpen(false);
    onChange(mapToStringMemoized(editorPopoverOptionValues));
  };

  const handleEditorPopoverOpenChange = (newOpen: boolean) => {
    setIsEditorPopoverOpen(newOpen);
    if (newOpen) {
      setEditorPopoverOptionValues(optionValues);
    }
  };

  const handleEditorPopoverOptionChange = (key: MediaUsageKey, newValue: MediaUsageFilterCriteriaValue) => {
    setEditorPopoverOptionValues({ ...editorPopoverOptionValues, [key]: newValue });
  };

  const renderUsageOptionDisplay = (optionKey: MediaUsageKey) => {
    const iconClasses = classNames(
      'text-(length:--oma-font-size-sm)',
      disabled ? 'text-disabled' : usageOptionDisplayIconColorClasses[optionValues[optionKey]]
    );

    return (
      <div
        key={optionKey}
        className="grid grid-flow-col grid-cols-[repeat(2,auto)] grid-rows-[auto] items-center gap-px"
      >
        <div className="font-bold">{optionKey}</div>
        <div className={iconClasses}>
          <IconCircleFilled />
        </div>
      </div>
    );
  };

  const renderUsageOptionEditor = (optionKey: MediaUsageKey) => (
    <div key={optionKey} className="mb-[25px] grid grid-cols-[auto_1fr] grid-rows-[auto_auto] gap-x-5 gap-y-[3px]">
      <div className="col-[1] row-[1/3] text-(length:--oma-font-size-xxl)">{optionKey}</div>
      <div className="col-[2] row-[1] font-bold">{t(`usageOptionEditorOptionText_${optionKey}`)}</div>
      <div className="col-[2] row-[2]">
        <Radio.Group
          name={optionKey}
          disabled={disabled}
          value={editorPopoverOptionValues[optionKey]}
          onChange={event =>
            handleEditorPopoverOptionChange(optionKey, event.target.value as MediaUsageFilterCriteriaValue)
          }
          options={MEDIA_USAGE_FILTER_CRITERIA_VALUES.map(val => ({
            label: t(`usageOptionRadioLabel_${val}`),
            value: val
          }))}
        />
      </div>
    </div>
  );

  const renderEditorPopoverTitle = () => {
    return <div className="p-control-wide text-(length:--oma-font-size-lg)">{t('editorPopoverTitle')}</div>;
  };

  const renderEditorPopoverContent = () => {
    return (
      <div className="p-control-wide">
        <div className="mb-[25px]">{t('usageOptionStartingPhrase')}</div>
        <div>{MEDIA_USAGE_KEYS.map(renderUsageOptionEditor)}</div>
        <div className="mt-[25px] text-right">
          <Button onClick={applyEditorPopoverChanges}>{t('common:apply')}</Button>
        </div>
      </div>
    );
  };

  return (
    <div className="MediaUsageSelect">
      <Popover
        trigger="click"
        disabled={disabled}
        open={isEditorPopoverOpen}
        title={renderEditorPopoverTitle()}
        content={renderEditorPopoverContent()}
        onOpenChange={handleEditorPopoverOpenChange}
      >
        <Button className="w-full justify-start" disabled={disabled} variant="field">
          <div className="grid grid-flow-col grid-cols-[repeat(8,auto)] grid-rows-[auto] gap-2.5">
            {MEDIA_USAGE_KEYS.map(renderUsageOptionDisplay)}
          </div>
        </Button>
      </Popover>
    </div>
  );
}

export default MediaUsageSelect;

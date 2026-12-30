import type { ChangeEvent } from 'react';
import type { SettingsHomepageTrustLogo } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import UrlInput from '../url-input.tsx';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteButton from '../delete-button.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import DebouncedInput from '../debounced-input.tsx';
import MoveUpIcon from '../icons/general/move-up-icon.tsx';
import MoveDownIcon from '../icons/general/move-down-icon.tsx';
import { IconWorld, IconPlus } from '../icons/icons.tsx';
import { removeItemAt, swapItemsAt } from '../../utils/array-utils.ts';
import { Form, FormItem } from '../form.tsx';

const DEFAULT_HOMEPAGE_TRUST_LOGOS_SETTINGS_SETTINGS: SettingsHomepageTrustLogo[] = [];

type SettingItem = SettingsHomepageTrustLogo & { key: string };

type HomepageTrustLogosSettingsProps = {
  settings?: SettingsHomepageTrustLogo[];
  onChange: (settings: SettingsHomepageTrustLogo[]) => void;
};

function HomepageTrustLogosSettings({
  settings = DEFAULT_HOMEPAGE_TRUST_LOGOS_SETTINGS_SETTINGS,
  onChange
}: HomepageTrustLogosSettingsProps) {
  const { t } = useTranslation('homepageTrustLogosSettings');

  const handleLogoUrlChange = (index: number, value: string) => {
    const newSettings = cloneDeep(settings);
    newSettings[index].logoUrl = value;
    onChange(newSettings);
  };

  const handleInstitutionUrlChange = (index: number, event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    const newSettings = cloneDeep(settings);
    newSettings[index].institutionUrl = value;
    onChange(newSettings);
  };

  const handleAddClick = () => {
    const newSettings = cloneDeep(settings);
    newSettings.push({ key: '', logoUrl: '', institutionUrl: '' } as SettingsHomepageTrustLogo);
    onChange(newSettings);
  };

  const handleDeleteClick = (settingItemIndex: number) => {
    const newSettings = removeItemAt(settings, settingItemIndex);
    onChange(newSettings);
  };

  const handleMoveClick = (index: number, offset: number) => {
    const newSettings = swapItemsAt(settings, index, index + offset);
    onChange(newSettings);
  };

  const renderSettingItem = (rowItem: SettingItem) => {
    return (
      <div className="HomepageTrustLogosSettings-group" key={rowItem.key}>
        <FormItem columns="full" label={t('logoUrl')}>
          <UrlInput value={rowItem.logoUrl} onChange={value => handleLogoUrlChange(Number(rowItem.key), value)} />
        </FormItem>
        <FormItem columns="full" label={t('institutionUrl')}>
          <DebouncedInput
            value={rowItem.institutionUrl}
            addonBefore={<IconWorld />}
            onChange={event => handleInstitutionUrlChange(Number(rowItem.key), event)}
          />
        </FormItem>
      </div>
    );
  };

  const renderRank = (index: number) => (
    <span className="grid grid-flow-col gap-[3px]">
      <Button variant="outline" size="icon-sm" disabled={index === 0} onClick={() => handleMoveClick(index, -1)}>
        <MoveUpIcon />
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        disabled={index === settings.length - 1}
        onClick={() => handleMoveClick(index, +1)}
      >
        <MoveDownIcon />
      </Button>
    </span>
  );

  const renderActionsTitle = () => (
    <Button aria-label="Add" size="icon-sm" onClick={() => handleAddClick()}>
      <IconPlus />
    </Button>
  );

  const renderActions = (index: number) => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const columns: DataTableColumn<SettingItem>[] = [
    { id: 'rank', header: t('common:rank'), cell: ({ row }) => renderRank(row.index), meta: { width: '75px' } },
    { id: 'setting', header: t('institution'), cell: ({ row }) => renderSettingItem(row.original) },
    {
      id: 'actions',
      header: renderActionsTitle,
      cell: ({ row }) => renderActions(row.index),
      meta: { width: '40px' }
    }
  ];

  const data = settings.map((setting, index) => ({
    key: index.toString(),
    logoUrl: setting.logoUrl || '',
    institutionUrl: setting.institutionUrl || ''
  }));

  return (
    <Form className="HomepageTrustLogosSettings">
      <DataTable columns={columns} data={data} getRowId={item => item.key} />
    </Form>
  );
}

export default memo(HomepageTrustLogosSettings);

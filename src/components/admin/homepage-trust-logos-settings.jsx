import PropTypes from 'prop-types';
import React, { memo } from 'react';
import UrlInput from '../url-input.jsx';
import { DataTable } from '../data-table.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteButton from '../delete-button.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import DebouncedInput from '../debounced-input.jsx';
import MoveUpIcon from '../icons/general/move-up-icon.jsx';
import MoveDownIcon from '../icons/general/move-down-icon.jsx';
import { IconWorld, IconPlus } from '../icons/icons.tsx';
import { removeItemAt, swapItemsAt } from '../../utils/array-utils.js';
import { settingsHomepageTrustLogoShape } from '../../ui/default-prop-types.js';
import { Form, FormItem } from '../form.tsx';

const DEFAULT_HOMEPAGE_TRUST_LOGOS_SETTINGS_SETTINGS = [];

function HomepageTrustLogosSettings({ settings = DEFAULT_HOMEPAGE_TRUST_LOGOS_SETTINGS_SETTINGS, onChange }) {
  const { t } = useTranslation('homepageTrustLogosSettings');

  const handleLogoUrlChange = (index, value) => {
    const newSettings = cloneDeep(settings);
    newSettings[index].logoUrl = value;
    onChange(newSettings);
  };

  const handleInstitutionUrlChange = (index, event) => {
    const { value } = event.target;
    const newSettings = cloneDeep(settings);
    newSettings[index].institutionUrl = value;
    onChange(newSettings);
  };

  const handleAddClick = () => {
    const newSettings = cloneDeep(settings);
    newSettings.push({ key: '', logoUrl: '', institutionUrl: '' });
    onChange(newSettings);
  };

  const handleDeleteClick = settingItemIndex => {
    const newSettings = removeItemAt(settings, settingItemIndex);
    onChange(newSettings);
  };

  const handleMoveClick = (index, offset) => {
    const newSettings = swapItemsAt(settings, index, index + offset);
    onChange(newSettings);
  };

  const renderSettingItem = rowItem => {
    return (
      <div className="HomepageTrustLogosSettings-group" key={rowItem.key}>
        <FormItem columns="full" label={t('logoUrl')}>
          <UrlInput value={rowItem.logoUrl} onChange={value => handleLogoUrlChange(rowItem.key, value)} />
        </FormItem>
        <FormItem columns="full" label={t('institutionUrl')}>
          <DebouncedInput
            value={rowItem.institutionUrl}
            addonBefore={<IconWorld aria-label="global" />}
            onChange={event => handleInstitutionUrlChange(rowItem.key, event)}
          />
        </FormItem>
      </div>
    );
  };

  const renderRank = index => (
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
    <Button size="icon-sm" onClick={() => handleAddClick()}>
      <IconPlus aria-label="plus" />
    </Button>
  );

  const renderActions = index => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const columns = [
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

HomepageTrustLogosSettings.propTypes = {
  settings: PropTypes.arrayOf(settingsHomepageTrustLogoShape),
  onChange: PropTypes.func.isRequired
};

export default memo(HomepageTrustLogosSettings);

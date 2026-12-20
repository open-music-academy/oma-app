import PropTypes from 'prop-types';
import React, { memo } from 'react';
import UrlInput from '../url-input.jsx';
import { Form, Table } from 'antd';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteButton from '../delete-button.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import DebouncedInput from '../debounced-input.jsx';
import MoveUpIcon from '../icons/general/move-up-icon.jsx';
import MoveDownIcon from '../icons/general/move-down-icon.jsx';
import { WorldIcon, PlusIcon } from '../icons/icons.tsx';
import { removeItemAt, swapItemsAt } from '../../utils/array-utils.js';
import { ADMIN_PAGE_FORM_ITEM_LAYOUT } from '../../domain/constants.js';
import { settingsHomepageTrustLogoShape } from '../../ui/default-prop-types.js';

const FormItem = Form.Item;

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

  const renderSettingItem = (_row, rowItem) => {
    return (
      <div className="HomepageTrustLogosSettings-group" key={rowItem.key}>
        <FormItem {...ADMIN_PAGE_FORM_ITEM_LAYOUT} label={t('logoUrl')}>
          <UrlInput value={rowItem.logoUrl} onChange={value => handleLogoUrlChange(rowItem.key, value)} />
        </FormItem>
        <FormItem {...ADMIN_PAGE_FORM_ITEM_LAYOUT} label={t('institutionUrl')}>
          <DebouncedInput
            value={rowItem.institutionUrl}
            addonBefore={<WorldIcon aria-label="global" />}
            onChange={event => handleInstitutionUrlChange(rowItem.key, event)}
          />
        </FormItem>
      </div>
    );
  };

  const renderRank = (text, record, index) => (
    <span className="u-small-button-group">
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
      <PlusIcon aria-label="plus" />
    </Button>
  );

  const renderActions = (text, record, index) => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const columns = [
    { title: t('common:rank'), key: 'rank', width: '75px', render: renderRank },
    { title: t('institution'), key: 'setting', dataIndex: 'setting', render: renderSettingItem },
    { title: renderActionsTitle, key: 'actions', width: '40px', render: renderActions }
  ];

  const data = settings.map((setting, index) => ({
    key: index.toString(),
    logoUrl: setting.logoUrl || '',
    institutionUrl: setting.institutionUrl || ''
  }));

  return (
    <Form className="HomepageTrustLogosSettings">
      <Table size="small" columns={columns} dataSource={data} pagination={false} bordered />
    </Form>
  );
}

HomepageTrustLogosSettings.propTypes = {
  settings: PropTypes.arrayOf(settingsHomepageTrustLogoShape),
  onChange: PropTypes.func.isRequired
};

export default memo(HomepageTrustLogosSettings);

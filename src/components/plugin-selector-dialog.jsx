import PropTypes from 'prop-types';
import GridSelector from './grid-selector.jsx';
import { useTranslation } from 'react-i18next';
import { Collapse } from './collapse.tsx';
import { Modal } from './modal.tsx';
import { Button } from './ui/button.tsx';
import React, { useMemo, useState } from 'react';
import { useService } from './container-context.js';
import { IconQuestionMark } from './icons/icons.tsx';
import { PLUGIN_GROUP } from '../domain/constants.js';
import PluginRegistry from '../plugins/plugin-registry.js';
import PasteFromClipboardIcon from './icons/general/paste-from-clipboard-icon.jsx';
import { noop } from '../utils/noop.ts';
import { modalBodyClassName } from './utility-classes.ts';

function isPluginInGroup(plugin, groupKey) {
  const pluginGroups = plugin.info?.getGroups?.() || [PLUGIN_GROUP.other];
  return pluginGroups.includes(groupKey);
}

function groupPlugins(plugins) {
  return Object.values(PLUGIN_GROUP)
    .map(groupKey => ({
      key: groupKey,
      plugins: plugins.filter(plugin => isPluginInGroup(plugin, groupKey))
    }))
    .filter(group => !!group.plugins.length);
}

function PluginSelectorDialog({ isOpen = false, onSelect = noop, onCancel = noop, onPasteFromClipboard = noop }) {
  const { t } = useTranslation('pluginSelectorDialog');
  const pluginRegistry = useService(PluginRegistry);

  const pluginItemGroups = useMemo(() => {
    return groupPlugins(pluginRegistry.getAllRegisteredPlugins());
  }, [pluginRegistry]);

  const [activeGroupKey, setActiveGroupKey] = useState(pluginItemGroups[0]?.key || null);
  const [selectedPluginType, setSelectedPluginType] = useState(pluginItemGroups[0]?.[0]?.key || null);

  const handleOk = () => {
    onSelect(selectedPluginType);
  };

  const handleSelectionChange = (type, isConfirmed) => {
    setSelectedPluginType(type);
    if (isConfirmed) {
      onSelect(type);
    }
  };

  const handleCollapseChange = newKeys => {
    if (!newKeys.length) {
      return;
    }

    setActiveGroupKey(newKeys[0]);
    setSelectedPluginType(null);
  };

  const collapseItems = pluginItemGroups.map(group => {
    const gridSelectorItems = group.plugins.map(plugin => ({
      key: plugin.name,
      icon: plugin.info.getIcon?.(t) || <IconQuestionMark aria-label="question" />,
      label: plugin.info.getDisplayName(t)
    }));

    return {
      key: group.key,
      label: t(`pluginGroup_${group.key}`),
      children: (
        <GridSelector
          items={gridSelectorItems}
          selectedItemKey={selectedPluginType}
          onSelectionChange={handleSelectionChange}
        />
      )
    };
  });

  const renderFooter = () => (
    <div className="flex justify-between">
      <div>
        <Button variant="outline" onClick={onPasteFromClipboard} className="PluginSelectorDialog-pasteButton">
          <PasteFromClipboardIcon />
          <span className="phone:hidden">{t('common:pasteFromClipboard')}</span>
        </Button>
      </div>
      <div className="grid auto-cols-max grid-flow-col items-center gap-control">
        <Button variant="outline" onClick={onCancel}>
          {t('common:cancel')}
        </Button>
        <Button disabled={!selectedPluginType} onClick={handleOk}>
          {t('common:ok')}
        </Button>
      </div>
    </div>
  );

  return (
    <Modal
      centered
      open={isOpen}
      title={t('title')}
      footer={renderFooter()}
      onCancel={onCancel}
      className="PluginSelectorDialog w-[560px]! max-w-[90vw]!"
    >
      <div className={modalBodyClassName}>
        <Collapse accordion items={collapseItems} activeKey={activeGroupKey} onChange={handleCollapseChange} />
      </div>
    </Modal>
  );
}

PluginSelectorDialog.propTypes = {
  isOpen: PropTypes.bool,
  onCancel: PropTypes.func,
  onPasteFromClipboard: PropTypes.func,
  onSelect: PropTypes.func
};

export default PluginSelectorDialog;

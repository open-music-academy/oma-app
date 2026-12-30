import type { PluginGroup } from '../plugins/plugin-types.ts';
import type RegisteredPlugin from '../plugins/registered-plugin.ts';
import GridSelector from './grid-selector.tsx';
import { useTranslation } from 'react-i18next';
import { Collapse } from './collapse.tsx';
import { Modal } from './modal.tsx';
import { Button } from './ui/button.tsx';
import React, { useMemo, useState } from 'react';
import { useService } from './container-context.ts';
import { IconQuestionMark } from './icons/icons.tsx';
import { PLUGIN_GROUP } from '../domain/constants.ts';
import PluginRegistry from '../plugins/plugin-registry.ts';
import PasteFromClipboardIcon from './icons/general/paste-from-clipboard-icon.tsx';
import { noop } from '../utils/noop.ts';
import { modalBodyClassName } from './utility-classes.ts';

function isPluginInGroup(plugin: RegisteredPlugin, groupKey: PluginGroup) {
  const pluginGroups = plugin.info?.getGroups?.() || [PLUGIN_GROUP.other];
  return pluginGroups.includes(groupKey);
}

function groupPlugins(plugins: RegisteredPlugin[]) {
  return Object.values(PLUGIN_GROUP)
    .map(groupKey => ({
      key: groupKey,
      plugins: plugins.filter(plugin => isPluginInGroup(plugin, groupKey))
    }))
    .filter(group => !!group.plugins.length);
}

type PluginSelectorDialogProps = {
  isOpen?: boolean;
  onCancel?: () => void;
  onPasteFromClipboard?: () => void;
  onSelect?: (pluginType: string) => void;
};

function PluginSelectorDialog({
  isOpen = false,
  onSelect = noop,
  onCancel = noop,
  onPasteFromClipboard = noop
}: PluginSelectorDialogProps) {
  const { t } = useTranslation('pluginSelectorDialog');
  const pluginRegistry = useService(PluginRegistry);

  const pluginItemGroups = useMemo(() => {
    return groupPlugins(pluginRegistry.getAllRegisteredPlugins());
  }, [pluginRegistry]);

  const [activeGroupKey, setActiveGroupKey] = useState<string | null>(pluginItemGroups[0]?.key || null);
  // There is no property `0` in a group, so no plugin is selected at first (a known bug, kept as it was)
  const [selectedPluginType, setSelectedPluginType] = useState<string | null>(
    (pluginItemGroups[0] as { 0?: { key?: string } } | undefined)?.[0]?.key || null
  );

  const handleOk = () => {
    onSelect(selectedPluginType!);
  };

  const handleSelectionChange = (type: string, isConfirmed: boolean) => {
    setSelectedPluginType(type);
    if (isConfirmed) {
      onSelect(type);
    }
  };

  const handleCollapseChange = (newKeys: string[]) => {
    if (!newKeys.length) {
      return;
    }

    setActiveGroupKey(newKeys[0]);
    setSelectedPluginType(null);
  };

  const collapseItems = pluginItemGroups.map(group => {
    const gridSelectorItems = group.plugins.map(plugin => ({
      key: plugin.name,
      icon: plugin.info.getIcon?.() || <IconQuestionMark />,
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
      className="PluginSelectorDialog w-[560px] max-w-[90vw]"
    >
      <div className={modalBodyClassName}>
        <Collapse accordion items={collapseItems} activeKey={activeGroupKey} onChange={handleCollapseChange} />
      </div>
    </Modal>
  );
}

export default PluginSelectorDialog;

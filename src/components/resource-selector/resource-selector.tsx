import type { SourceType } from '../../utils/source-utils.ts';
import { Tabs } from '../tabs.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.ts';
import { IconBuildingBank } from '../icons/icons.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import PrivateIcon from '../icons/general/private-icon.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { getSourceType } from '../../utils/source-utils.ts';
import { useRoomMediaContext } from '../room-media-context.tsx';
import WikimediaScreens from './wikimedia/wikimedia-screens.tsx';
import WikimediaIcon from '../icons/wikimedia/wikimedia-icon.tsx';
import RoomMediaScreens from './room-media/room-media-screens.tsx';
import MediaLibraryScreens from './media-library/media-library-screens.tsx';
import { noop } from '../../utils/noop.ts';

const possibleSourceTypes: SourceType[] = [SOURCE_TYPE.mediaLibrary, SOURCE_TYPE.wikimedia, SOURCE_TYPE.roomMedia];

const DEFAULT_RESOURCE_SELECTOR_ALLOWED_SOURCE_TYPES: SourceType[] = [];

type ResourceSelectorProps = {
  allowedSourceTypes?: SourceType[];
  initialUrl?: string;
  onCancel?: () => void;
  onSelect?: (url: string) => void;
};

function ResourceSelector({
  allowedSourceTypes = DEFAULT_RESOURCE_SELECTOR_ALLOWED_SOURCE_TYPES,
  initialUrl = '',
  onCancel = noop,
  onSelect = noop
}: ResourceSelectorProps) {
  const clientConfig = useService(ClientConfig);
  const roomMediaContext = useRoomMediaContext();
  const { t } = useTranslation('resourceSelector');
  const [visibleSourceTypes, setVisibleSourceTypes] = useState<SourceType[]>([]);
  const [selectedSourceType, setSelectedSourceType] = useState<SourceType | null>(null);

  useEffect(() => {
    const newVisibleSourceTypes = allowedSourceTypes.filter(sourceType => {
      return sourceType === SOURCE_TYPE.roomMedia && !roomMediaContext
        ? false
        : possibleSourceTypes.includes(sourceType);
    });

    setVisibleSourceTypes(newVisibleSourceTypes);

    setSelectedSourceType(oldSelectedSourceType => {
      const sourceTypeMatchedByInitialUrl = getSourceType({ url: initialUrl, cdnRootUrl: clientConfig.cdnRootUrl });
      const preferredInitialSourceType = SOURCE_TYPE.roomMedia;
      const firstVisibleSourceType = newVisibleSourceTypes[0];

      const newSourceTypePriorityList = [
        oldSelectedSourceType,
        sourceTypeMatchedByInitialUrl,
        preferredInitialSourceType,
        firstVisibleSourceType
      ];

      return newSourceTypePriorityList.filter(sourceType => newVisibleSourceTypes.includes(sourceType!))[0] || null;
    });
  }, [roomMediaContext, initialUrl, allowedSourceTypes, clientConfig]);

  const handleSourceTypeTabChange = (newSourceType: string) => {
    setSelectedSourceType(newSourceType as SourceType);
  };

  const renderTabIcon = (sourceType: SourceType) => {
    switch (sourceType) {
      case SOURCE_TYPE.mediaLibrary:
        return <IconBuildingBank />;
      case SOURCE_TYPE.roomMedia:
        return <PrivateIcon />;
      case SOURCE_TYPE.wikimedia:
        return <WikimediaIcon />;
      default:
        return null;
    }
  };

  const renderTabContent = (sourceType: SourceType) => {
    const props = { initialUrl, onSelect, onCancel };

    switch (sourceType) {
      case SOURCE_TYPE.mediaLibrary:
        return <MediaLibraryScreens {...props} />;
      case SOURCE_TYPE.roomMedia:
        return <RoomMediaScreens {...props} />;
      case SOURCE_TYPE.wikimedia:
        return <WikimediaScreens {...props} />;
      default:
        return null;
    }
  };

  return (
    <div className="ResourceSelector relative h-[70vh]">
      <Tabs
        fill
        size="small"
        activeKey={selectedSourceType || visibleSourceTypes[0] || null}
        onChange={handleSourceTypeTabChange}
        destroyInactiveTabPane
        items={visibleSourceTypes.map(sourceType => ({
          key: sourceType,
          icon: renderTabIcon(sourceType),
          label: t(`sourceType_${sourceType}`),
          children: renderTabContent(sourceType),
          className: 'h-full'
        }))}
      />
    </div>
  );
}

export default ResourceSelector;

import { Tabs } from '../tabs.tsx';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.js';
import { MediaLibraryIcon } from '../icons/icons.tsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import PrivateIcon from '../icons/general/private-icon.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getSourceType } from '../../utils/source-utils.js';
import { useRoomMediaContext } from '../room-media-context.jsx';
import WikimediaScreens from './wikimedia/wikimedia-screens.jsx';
import WikimediaIcon from '../icons/wikimedia/wikimedia-icon.jsx';
import RoomMediaScreens from './room-media/room-media-screens.jsx';
import MediaLibraryScreens from './media-library/media-library-screens.jsx';
import { noop } from '../../utils/noop.ts';

const possibleSourceTypes = [SOURCE_TYPE.mediaLibrary, SOURCE_TYPE.wikimedia, SOURCE_TYPE.roomMedia];

const DEFAULT_RESOURCE_SELECTOR_ALLOWED_SOURCE_TYPES = [];

function ResourceSelector({
  allowedSourceTypes = DEFAULT_RESOURCE_SELECTOR_ALLOWED_SOURCE_TYPES,
  initialUrl = '',
  onCancel = noop,
  onSelect = noop
}) {
  const clientConfig = useService(ClientConfig);
  const roomMediaContext = useRoomMediaContext();
  const { t } = useTranslation('resourceSelector');
  const [visibleSourceTypes, setVisibleSourceTypes] = useState([]);
  const [selectedSourceType, setSelectedSourceType] = useState(null);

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

      return newSourceTypePriorityList.filter(sourceType => newVisibleSourceTypes.includes(sourceType))[0] || null;
    });
  }, [roomMediaContext, initialUrl, allowedSourceTypes, clientConfig]);

  const handleSourceTypeTabChange = newSourceType => {
    setSelectedSourceType(newSourceType);
  };

  const renderTabIcon = sourceType => {
    switch (sourceType) {
      case SOURCE_TYPE.mediaLibrary:
        return <MediaLibraryIcon />;
      case SOURCE_TYPE.roomMedia:
        return <PrivateIcon />;
      case SOURCE_TYPE.wikimedia:
        return <WikimediaIcon />;
      default:
        return null;
    }
  };

  const renderTabContent = sourceType => {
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
    <div className="ResourceSelector relative h-[70vh] [&_[data-slot=tabs-content-holder]]:h-full! [&_[data-slot=tabs-content-holder]]:[position:unset]!">
      <Tabs
        size="small"
        activeKey={selectedSourceType || visibleSourceTypes[0] || null}
        onChange={handleSourceTypeTabChange}
        destroyInactiveTabPane
        className="h-full!"
        items={visibleSourceTypes.map(sourceType => ({
          key: sourceType,
          icon: renderTabIcon(sourceType),
          label: t(`sourceType_${sourceType}`),
          children: renderTabContent(sourceType),
          className: 'h-full!'
        }))}
      />
    </div>
  );
}

ResourceSelector.propTypes = {
  allowedSourceTypes: PropTypes.arrayOf(PropTypes.oneOf(Object.values(SOURCE_TYPE))),
  initialUrl: PropTypes.string,
  onCancel: PropTypes.func,
  onSelect: PropTypes.func
};

export default ResourceSelector;

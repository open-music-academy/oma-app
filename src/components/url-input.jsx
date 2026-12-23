import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useState } from 'react';
import DebouncedInput from './debounced-input.jsx';
import { useService } from './container-context.js';
import { IconBuildingBank, IconWorld, IconAlertTriangle, IconBrandYoutube } from './icons/icons.tsx';
import { SOURCE_TYPE } from '../domain/constants.js';
import ClientConfig from '../bootstrap/client-config.js';
import PrivateIcon from './icons/general/private-icon.jsx';
import { analyzeMediaUrl } from '../utils/media-utils.js';
import WikimediaIcon from './icons/wikimedia/wikimedia-icon.jsx';
import ResourceSelectorDialog from './resource-selector/resource-selector-dialog.jsx';
import { getSourceType, getPortableUrl, getAccessibleUrl } from '../utils/source-utils.js';
import { noop } from '../utils/noop.ts';
import { inputAndButtonClassName } from './utility-classes.ts';

const DEFAULT_URL_INPUT_ALLOWED_SOURCE_TYPES = Object.values(SOURCE_TYPE);

function UrlInput({
  value = '',
  allowedSourceTypes = DEFAULT_URL_INPUT_ALLOWED_SOURCE_TYPES,
  disabled = false,
  onChange = noop
}) {
  const { t } = useTranslation('urlInput');
  const clientConfig = useService(ClientConfig);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const unsecureUrl = value && value.startsWith('http://');

  const sourceType = useMemo(() => {
    const newSourceType = getSourceType({ url: value, cdnRootUrl: clientConfig.cdnRootUrl });
    return allowedSourceTypes.includes(newSourceType) ? newSourceType : SOURCE_TYPE.unsupported;
  }, [clientConfig.cdnRootUrl, value, allowedSourceTypes]);

  const inputPrefixIcon = useMemo(() => {
    switch (sourceType) {
      case SOURCE_TYPE.none:
        return null;
      case SOURCE_TYPE.youtube:
        return <IconBrandYoutube aria-label="YouTube" />;
      case SOURCE_TYPE.wikimedia:
        return <WikimediaIcon />;
      case SOURCE_TYPE.mediaLibrary:
        return <IconBuildingBank />;
      case SOURCE_TYPE.roomMedia:
        return <PrivateIcon />;
      case SOURCE_TYPE.external:
        return unsecureUrl ? <IconAlertTriangle aria-label="Warning" /> : <IconWorld aria-label="External link" />;
      default:
        return <IconAlertTriangle aria-label="Warning" />;
    }
  }, [sourceType, unsecureUrl]);

  const handleInputValueChange = (newValue, sanitize) => {
    let url = getAccessibleUrl({ url: newValue, cdnRootUrl: clientConfig.cdnRootUrl });

    if (sanitize) {
      const { sanitizedUrl } = analyzeMediaUrl(url);
      url = sanitizedUrl;
    }

    url = getPortableUrl({ url, cdnRootUrl: clientConfig.cdnRootUrl });
    if (value !== url) {
      onChange(url);
    }
  };

  const handleDebouncedInputValueChange = event => {
    handleInputValueChange(event.target.value, false);
  };

  const handleInputBlur = event => {
    handleInputValueChange(event.target.value, true);
  };

  const handleSelectButtonClick = () => {
    setIsDialogOpen(true);
  };

  const handleDialogSelect = newUrl => {
    handleInputValueChange(newUrl, true);
    setIsDialogOpen(false);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
  };

  const renderInputPrefix = () => {
    const classes = classNames('w-[15px]', {
      'text-warning-dark': unsecureUrl,
      'text-destructive': sourceType === SOURCE_TYPE.unsupported && !unsecureUrl
    });

    return (
      <Tooltip title={t(`tooltip_${sourceType}`)}>
        <div className={classes}>{inputPrefixIcon}</div>
      </Tooltip>
    );
  };

  const classes = classNames('UrlInput', inputAndButtonClassName, 'relative', {
    'UrlInput--warning': unsecureUrl,
    '[&_[data-slot=input-addon]]:border-warning-dark! [&_[data-slot=input]]:border-warning-dark!': unsecureUrl
  });

  return (
    <div className={classes}>
      <DebouncedInput
        value={value}
        disabled={disabled}
        onBlur={handleInputBlur}
        addonBefore={renderInputPrefix()}
        onChange={handleDebouncedInputValueChange}
      />
      <Button disabled={disabled} onClick={handleSelectButtonClick}>
        {t('common:select')}
      </Button>
      {!!unsecureUrl && (
        <div className="absolute bottom-[-1.6em] text-(length:--oma-font-size-sm) text-warning-dark">
          {t('unsecureUrl')}
        </div>
      )}
      <ResourceSelectorDialog
        url={value}
        isOpen={isDialogOpen}
        allowedSourceTypes={allowedSourceTypes}
        onSelect={handleDialogSelect}
        onClose={handleDialogClose}
      />
    </div>
  );
}

UrlInput.propTypes = {
  allowedSourceTypes: PropTypes.arrayOf(PropTypes.oneOf(Object.values(SOURCE_TYPE))),
  disabled: PropTypes.bool,
  onChange: PropTypes.func,
  value: PropTypes.string
};

export default UrlInput;

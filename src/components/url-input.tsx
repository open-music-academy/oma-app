import { cn } from 'cn';
import type { ChangeEvent, ComponentType, FocusEvent } from 'react';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useState } from 'react';
import DebouncedInput from './debounced-input.tsx';
import { useService } from './container-context.js';
import { IconBuildingBank, IconWorld, IconAlertTriangle, IconBrandYoutube } from './icons/icons.tsx';
import { SOURCE_TYPE } from '../domain/constants.js';
import ClientConfig from '../bootstrap/client-config.js';
import PrivateIcon from './icons/general/private-icon.jsx';
import { analyzeMediaUrl } from '../utils/media-utils.js';
import WikimediaIcon from './icons/wikimedia/wikimedia-icon.jsx';
import JsResourceSelectorDialog from './resource-selector/resource-selector-dialog.jsx';
import { getSourceType, getPortableUrl, getAccessibleUrl } from '../utils/source-utils.js';
import { noop } from '../utils/noop.ts';
import { inputAndButtonClassName } from './utility-classes.ts';

// A text field for a media URL with an icon for its source type, a button that opens the resource selector, and a
// warning under the field for an http:// URL. Typed and pasted URLs are made portable (CDN URLs become cdn:// URLs).

type SourceType = (typeof SOURCE_TYPE)[keyof typeof SOURCE_TYPE];

// The dialog is JavaScript (batch 3): its inferred props take `noop`'s type for the callbacks
const ResourceSelectorDialog = JsResourceSelectorDialog as ComponentType<{
  url: string;
  isOpen: boolean;
  allowedSourceTypes: SourceType[];
  onSelect: (url: string) => void;
  onClose: () => void;
}>;

const DEFAULT_URL_INPUT_ALLOWED_SOURCE_TYPES: SourceType[] = Object.values(SOURCE_TYPE);

type UrlInputProps = {
  value?: string;
  allowedSourceTypes?: SourceType[];
  disabled?: boolean;
  onChange?: (url: string) => void;
};

function UrlInput({
  value = '',
  allowedSourceTypes = DEFAULT_URL_INPUT_ALLOWED_SOURCE_TYPES,
  disabled = false,
  onChange = noop
}: UrlInputProps) {
  const { t } = useTranslation('urlInput');
  const clientConfig = useService(ClientConfig);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const unsecureUrl = !!value && value.startsWith('http://');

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

  const handleInputValueChange = (newValue: string, sanitize: boolean) => {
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

  const handleDebouncedInputValueChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    handleInputValueChange(event.target.value, false);
  };

  const handleInputBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    handleInputValueChange(event.target.value, true);
  };

  const handleSelectButtonClick = () => {
    setIsDialogOpen(true);
  };

  const handleDialogSelect = (newUrl: string) => {
    handleInputValueChange(newUrl, true);
    setIsDialogOpen(false);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
  };

  const renderInputPrefix = () => {
    const classes = cn('w-[15px]', {
      'text-warning-dark': unsecureUrl,
      'text-destructive': sourceType === SOURCE_TYPE.unsupported && !unsecureUrl
    });

    return (
      <Tooltip title={t(`tooltip_${sourceType}`)}>
        <div className={classes}>{inputPrefixIcon}</div>
      </Tooltip>
    );
  };

  return (
    <div className={cn(inputAndButtonClassName, 'relative')}>
      <DebouncedInput
        value={value}
        disabled={disabled}
        onBlur={handleInputBlur}
        status={unsecureUrl ? 'warning' : undefined}
        addonBefore={renderInputPrefix()}
        onChange={handleDebouncedInputValueChange}
      />
      <Button disabled={disabled} onClick={handleSelectButtonClick}>
        {t('common:select')}
      </Button>
      {unsecureUrl && (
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

export default UrlInput;

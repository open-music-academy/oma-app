import type { ComponentProps } from 'react';
import React from 'react';
import { Button } from '../../ui/button.tsx';
import prettyBytes from 'pretty-bytes';
import { useTranslation } from 'react-i18next';
import UploadIcon from '../../icons/general/upload-icon.tsx';

type UploadButtonProps = ComponentProps<typeof Button> & {
  maxFiles?: number;
  uploadLimit?: number | null;
};

function UploadButton({ maxFiles = 1, uploadLimit = null, ...buttonProps }: UploadButtonProps) {
  const { t } = useTranslation();

  return (
    <span className="UploadButton inline-grid grid-flow-col items-baseline gap-2.5">
      <Button variant="outline" {...buttonProps}>
        <UploadIcon />
        {t('common:upload')}
      </Button>
      <span className="text-(length:--oma-font-size-sm)">
        {t('common:uploadLimitInfo', { limit: uploadLimit ? prettyBytes(uploadLimit) : 'none', maxFiles })}
      </span>
    </span>
  );
}

export default UploadButton;

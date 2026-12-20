import React from 'react';
import { Button } from '../../ui/button.tsx';
import PropTypes from 'prop-types';
import prettyBytes from 'pretty-bytes';
import { useTranslation } from 'react-i18next';
import UploadIcon from '../../icons/general/upload-icon.jsx';

function UploadButton({ maxFiles = 1, uploadLimit = null, ...buttonProps }) {
  const { t } = useTranslation();

  return (
    <span className="UploadButton">
      <Button variant="outline" {...buttonProps}>
        <UploadIcon />
        {t('common:upload')}
      </Button>
      <span className="UploadButton-uploadLimitInfo">
        {t('common:uploadLimitInfo', { limit: uploadLimit ? prettyBytes(uploadLimit) : 'none', maxFiles })}
      </span>
    </span>
  );
}

UploadButton.propTypes = {
  maxFiles: PropTypes.number,
  uploadLimit: PropTypes.number
};

export default UploadButton;

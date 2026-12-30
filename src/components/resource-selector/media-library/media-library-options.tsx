import { Divider } from '../../divider.tsx';
import PropTypes from 'prop-types';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

function MediaLibraryOptions({ option1, option2 = null }) {
  const { t } = useTranslation('mediaLibraryOptions');

  return (
    <div className="MediaLibraryOptions grid grid-cols-[1fr_auto_1fr] items-center phone:flex phone:flex-col phone:justify-center">
      <div className="mx-auto my-0 p-content">{option1}</div>
      {!!option2 && (
        <Fragment>
          <div className="grid h-full flex-none grid-rows-[1fr_auto_1fr] justify-items-center phone:hidden">
            <div className="mx-0 my-content border-l border-l-border-light" />
            {t('common:or')}
            <div className="mx-0 my-content border-l border-l-border-light" />
          </div>
          <div className="hidden flex-none phone:block phone:w-full phone:px-content phone:py-0">
            <Divider plain>{t('common:or')}</Divider>
          </div>
        </Fragment>
      )}
      {!!option2 && <div className="mx-auto my-0 p-content">{option2}</div>}
    </div>
  );
}

MediaLibraryOptions.propTypes = {
  option1: PropTypes.node.isRequired,
  option2: PropTypes.node
};

export default MediaLibraryOptions;

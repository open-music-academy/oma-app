import type { ReactNode } from 'react';
import { Divider } from '../../divider.tsx';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

type MediaLibraryOptionsProps = {
  option1: ReactNode;
  option2?: ReactNode | null;
};

function MediaLibraryOptions({ option1, option2 = null }: MediaLibraryOptionsProps) {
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

export default MediaLibraryOptions;

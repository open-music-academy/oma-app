import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// The box with the preview of a player, as the first child of an editor's item panel (whose padding it covers)
function PlayerPreview({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="-mx-content -mt-content mb-[40px] bg-background-light p-content [border-bottom:1px_solid_var(--oma-border)] [border-top:none]">
      <div className="flex justify-end pb-[5px] text-(length:--oma-font-size-sm) italic">{t('common:preview')}</div>
      {children}
    </div>
  );
}

export default PlayerPreview;

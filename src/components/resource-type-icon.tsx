import type { ValueOf } from '../domain/constants.ts';
import React from 'react';
import { Tooltip } from './tooltip.tsx';
import { useTranslation } from 'react-i18next';
import DocumentIcon from './icons/general/document-icon.tsx';
import { SEARCH_RESOURCE_TYPE } from '../domain/constants.ts';
import { getResourceIconByResourceType } from '../utils/resource-utils.ts';

type RsourceTypeIconProps = {
  searchResourceType: ValueOf<typeof SEARCH_RESOURCE_TYPE>;
};

function RsourceTypeIcon({ searchResourceType }: RsourceTypeIconProps) {
  const { t } = useTranslation();

  const Icon =
    searchResourceType === SEARCH_RESOURCE_TYPE.document
      ? DocumentIcon
      : getResourceIconByResourceType({ resourceType: searchResourceType });

  const tooltip =
    searchResourceType === SEARCH_RESOURCE_TYPE.document
      ? t('common:searchResourceType_document')
      : t(`common:resourceType_${searchResourceType}`);

  return (
    <Tooltip title={tooltip}>
      <Icon />
    </Tooltip>
  );
}

export default RsourceTypeIcon;

import type { ValueOf } from '../domain/constants.ts';
import React from 'react';
import RsourceTypeIcon from './resource-type-icon.tsx';
import { SEARCH_RESOURCE_TYPE } from '../domain/constants.ts';

type ResourceTypeCellProps = {
  searchResourceType: ValueOf<typeof SEARCH_RESOURCE_TYPE>;
};

function ResourceTypeCell({ searchResourceType }: ResourceTypeCellProps) {
  return (
    <div className="ResourceTypeCell text-(length:--oma-font-size-xxl)">
      <RsourceTypeIcon searchResourceType={searchResourceType} />
    </div>
  );
}

export default ResourceTypeCell;

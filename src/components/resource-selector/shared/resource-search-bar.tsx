import type { ChangeEvent, KeyboardEvent } from 'react';
import type { MediaSearchParams } from './types.ts';
import { Input } from '../../input.tsx';
import { Radio, type RadioChangeEvent } from '../../radio.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { MEDIA_SEARCH_RESOURCE_TYPE } from '../../../domain/constants.ts';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

const MIN_SEARCH_TERM_LENGTH = 3;

type ResourceSearchBarProps = {
  isLoading: boolean;
  initialSearchParams: MediaSearchParams;
  onSearch: (searchParams: MediaSearchParams) => void;
};

function ResourceSearchBar({ isLoading, initialSearchParams, onSearch }: ResourceSearchBarProps) {
  const { t } = useTranslation('resourceSearchBar');
  const [typedInSearchTerm, setTypedInSearchTerm] = useState(initialSearchParams.searchTerm);
  const [selectedResourceType, setSelectedResourceType] = useState(initialSearchParams.searchResourceType);

  useEffect(() => {
    setTypedInSearchTerm(initialSearchParams.searchTerm);
  }, [initialSearchParams.searchTerm]);

  useEffect(() => {
    setSelectedResourceType(initialSearchParams.searchResourceType);
  }, [initialSearchParams.searchResourceType]);

  const handleSearchTermChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTypedInSearchTerm(event.target.value);
  };

  const tryStartSearch = (newSearchParams: MediaSearchParams) => {
    if (newSearchParams.searchTerm.length >= MIN_SEARCH_TERM_LENGTH && newSearchParams.searchResourceType) {
      onSearch(newSearchParams);
    }
  };

  const handleSelectedResourceTypeChange = (event: RadioChangeEvent) => {
    const value = event.target.value as MediaSearchParams['searchResourceType'];
    setSelectedResourceType(value);
    tryStartSearch({ searchTerm: typedInSearchTerm, searchResourceType: value });
  };

  const handleSearchEnterKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const newSearchTerm = event.currentTarget.value;
    setTypedInSearchTerm(newSearchTerm);
    tryStartSearch({ searchTerm: newSearchTerm.trim(), searchResourceType: selectedResourceType });
  };

  return (
    <div className="ResourceSearchBar -mt-control-wide -ml-control-wide flex flex-wrap justify-center *:mt-control-wide *:ml-control-wide">
      <div className="w-full max-w-[500px]">
        <Input
          allowClear
          value={typedInSearchTerm}
          placeholder={t('searchTerms')}
          onPressEnter={handleSearchEnterKey}
          onChange={handleSearchTermChange}
        />
      </div>
      <RadioGroup value={selectedResourceType} disabled={isLoading} onChange={handleSelectedResourceTypeChange}>
        <RadioButton value={MEDIA_SEARCH_RESOURCE_TYPE.audio}>
          {t(`common:resourceType_${MEDIA_SEARCH_RESOURCE_TYPE.audio}`)}
        </RadioButton>
        <RadioButton value={MEDIA_SEARCH_RESOURCE_TYPE.video}>
          {t(`common:resourceType_${MEDIA_SEARCH_RESOURCE_TYPE.video}`)}
        </RadioButton>
        <RadioButton value={MEDIA_SEARCH_RESOURCE_TYPE.image}>
          {t(`common:resourceType_${MEDIA_SEARCH_RESOURCE_TYPE.image}`)}
        </RadioButton>
        <RadioButton value={MEDIA_SEARCH_RESOURCE_TYPE.pdf}>
          {t(`common:resourceType_${MEDIA_SEARCH_RESOURCE_TYPE.pdf}`)}
        </RadioButton>
        <RadioButton value={MEDIA_SEARCH_RESOURCE_TYPE.any}>
          {t(`common:resourceType_${MEDIA_SEARCH_RESOURCE_TYPE.any}`)}
        </RadioButton>
      </RadioGroup>
    </div>
  );
}

export default ResourceSearchBar;

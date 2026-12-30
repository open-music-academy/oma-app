import type { ChangeEvent, ComponentProps } from 'react';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useRef } from 'react';
import { IconSearch } from './icons/icons.tsx';

type SearchBarProps = Pick<ComponentProps<typeof Input>, 'size' | 'placeholder' | 'onBlur'> & {
  autoFocus?: boolean;
  initialValue?: string;
  onSearch: (searchText: string) => void;
};

export default function SearchBar({ initialValue = '', autoFocus = false, onSearch, ...params }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation('searchBar');
  const [searchText, setSearchText] = useState(initialValue);

  const handleSearchInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchText(event.target.value);
  };

  const handleSearch = () => {
    if (searchText) {
      onSearch(searchText);
    }
  };

  return (
    <div className="SearchBar block">
      <Input
        size="large"
        ref={inputRef}
        placeholder={t('searchPlaceholder')}
        value={searchText}
        onPressEnter={handleSearch}
        onChange={handleSearchInputChange}
        autoFocus={autoFocus}
        suffix={
          <div className="text-border-dark">
            <IconSearch />
          </div>
        }
        {...params}
      />
    </div>
  );
}

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from './input.tsx';
import type { InputProps } from './input.tsx';
import FilterIcon from './icons/general/filter-icon.jsx';

type FilterInputProps = Omit<InputProps, 'placeholder' | 'allowClear' | 'prefix'> & {
  placeholder?: string | null;
};

function FilterInput({ placeholder = null, ...props }: FilterInputProps) {
  const { t } = useTranslation('filterInput');

  return <Input {...props} allowClear prefix={<FilterIcon />} placeholder={placeholder || t('common:filter')} />;
}

export default FilterInput;

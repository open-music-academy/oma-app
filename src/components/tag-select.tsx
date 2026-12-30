import { Select, type SelectOption, type SelectProps } from './select.tsx';
import React, { useEffect, useState } from 'react';

const DEFAULT_MIN_SEARCH_TEXT_LENGTH = 3;
const DEFAULT_TOKEN_SEPARATORS = [' ', '\t'];

const DEFAULT_TAG_SELECT_INITIAL_VALUE: string[] = [];

type TagSelectProps = Omit<SelectProps, 'options' | 'onSearch'> & {
  initialValue?: string[];
  minSearchTextLength?: number;
  onSuggestionsNeeded: (searchText: string) => Promise<string[]>;
};

function TagSelect({
  initialValue = DEFAULT_TAG_SELECT_INITIAL_VALUE,
  minSearchTextLength = DEFAULT_MIN_SEARCH_TEXT_LENGTH,
  onSuggestionsNeeded,
  ...rest
}: TagSelectProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [tagOptions, setTagOptions] = useState<SelectOption[]>([]);
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);

  useEffect(() => {
    const mergedTags = new Set([...initialValue, ...suggestedTags]);
    setTagOptions([...mergedTags].map(tag => ({ key: tag, value: tag })));
  }, [initialValue, suggestedTags]);

  const handleTagSearch = async (searchText: string) => {
    const trimmedSearchText = searchText.trim();
    if (trimmedSearchText.length < minSearchTextLength) {
      setSuggestedTags([]);
    } else {
      setIsLoading(true);
      setSuggestedTags(await onSuggestionsNeeded(trimmedSearchText));
      setIsLoading(false);
    }
  };

  return (
    <Select
      mode="tags"
      loading={isLoading}
      autoComplete="none"
      options={tagOptions}
      notFoundContent={null}
      tokenSeparators={DEFAULT_TOKEN_SEPARATORS}
      onSearch={handleTagSearch}
      {...rest}
    />
  );
}

export default TagSelect;

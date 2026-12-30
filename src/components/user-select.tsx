import type { ClientUser } from '../ui/client-types.ts';
import { Select, type SelectOption, type SelectProps } from './select.tsx';
import uniqueId from '../utils/unique-id.ts';
import { ensureIsUnique } from '../utils/array-utils.ts';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { noop } from '../utils/noop.ts';

const MIN_SEARCH_TEXT_LENGTH = 3;

const filterOption = (inputValue: string, option: SelectOption) =>
  (option.label as string).toLowerCase().includes(inputValue.toLowerCase());

const createUserLabel = (user: ClientUser) => (user.email ? `${user.displayName} (${user.email})` : user.displayName);

const DEFAULT_USER_SELECT_VALUE: ClientUser[] = [];

type UserSelectProps = Omit<SelectProps, 'value' | 'onChange' | 'options' | 'onSearch' | 'mode'> & {
  value?: ClientUser[];
  onChange?: (users: ClientUser[]) => void;
  onSuggestionsNeeded: (searchText: string) => Promise<ClientUser[]>;
};

function UserSelect({
  value = DEFAULT_USER_SELECT_VALUE,
  onChange = noop,
  onSuggestionsNeeded,
  ...rest
}: UserSelectProps) {
  const fetchRef = useRef<string | number>(0);
  const [userOptions, setUserOptions] = useState<SelectOption[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<ClientUser[]>([]);
  const [mergedUserMap, setMergedUserMap] = useState(new Map<string, ClientUser>());
  const [concurrentFetchCount, setConcurrentFetchCount] = useState(0);

  const selectedUserIds = useMemo(() => value.map(x => x._id), [value]);

  useEffect(() => {
    const newMergedUsers = ensureIsUnique([...value, ...suggestedUsers], x => x._id);
    setMergedUserMap(new Map(newMergedUsers.map(user => [user._id, user])));
    setUserOptions(newMergedUsers.map(user => ({ value: user._id, label: createUserLabel(user) })));
  }, [value, suggestedUsers]);

  const handleChange = (newUserIds: SelectProps['value']) => {
    onChange((newUserIds as string[]).map(id => mergedUserMap.get(id)!));
    setSuggestedUsers([]);
  };

  const handleSearch = async (searchText: string) => {
    const trimmedSearchText = searchText.trim();
    if (trimmedSearchText.length < MIN_SEARCH_TEXT_LENGTH) {
      setSuggestedUsers([]);
    } else {
      const fetchId = uniqueId.create();
      fetchRef.current = fetchId;
      setConcurrentFetchCount(prev => prev + 1);
      const result = await onSuggestionsNeeded(trimmedSearchText);
      setConcurrentFetchCount(prev => prev - 1);
      if (fetchRef.current === fetchId) {
        setSuggestedUsers(result);
      }
    }
  };

  return (
    <Select
      mode="multiple"
      value={selectedUserIds}
      filterOption={filterOption}
      loading={concurrentFetchCount !== 0}
      options={userOptions}
      notFoundContent={null}
      onChange={handleChange}
      onSearch={handleSearch}
      {...rest}
    />
  );
}

export default UserSelect;

import { Tag } from '../../components/tag.tsx';
import { Input } from '../../components/input.tsx';
import ListItem from './list-item.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useRef, useEffect } from 'react';
import uniqueId from '../../utils/unique-id.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { ListContent } from './list-info.tsx';

const { CheckableTag } = Tag;

export default function ListDisplay({ content }: SectionDisplayProps<ListContent>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation('benewagner/educandu-plugin-list');
  const archivedByBSB = t('archivedByBSB');
  const { csvData, listName, renderSearch } = content;
  const isCC0Music = csvData[0].includes('bsb-url-1');
  const customLabels = csvData?.[0];
  const tagsData = customLabels.filter(tag => !tag.includes('track-url-') && !tag.includes('bsb-url-'));

  const filteredDataElemIndices = useRef<number[]>([]);

  const customLabelsIndices: Record<string, number> = {};
  for (let i = 0; i < customLabels.length; i += 1) {
    customLabelsIndices[customLabels[i]] = i;
  }

  const getInitialCsvDisplayData = () => {
    const data = cloneDeep(csvData);
    data.shift();
    data.sort((a, b) => a[0].localeCompare(b[0]));
    return data;
  };

  const [isFiltered, setIsFiltered] = useState(false);
  const firstTrackDataIndex = csvData[0].findIndex(elem => elem.includes('track-title-'));
  const unfilteredCsvDataRef = useRef(getInitialCsvDisplayData());

  const [selectedTags, setSelectedTags] = useState(() => {
    const arr = cloneDeep(tagsData);
    if (tagsData.find(tag => tag.includes('track-title-'))) {
      arr.push(t('trackTitle'));
    }
    return arr;
  });
  const [displayCsvData, setDisplayCsvData] = useState(cloneDeep(unfilteredCsvDataRef.current));

  const areSetsEqual = (set1: Set<string>, set2: Set<string>) => {
    if (set1.size !== set2.size) {
      return false;
    }
    for (const value of set1) {
      if (!set2.has(value)) {
        return false;
      }
    }
    return true;
  };

  const filterData = (string: string) => {
    filteredDataElemIndices.current = [];
    const inputText = string.trim().replace(/\s+/g, ' ').toLowerCase();
    const values = inputText.split(' ');
    const valuesSet = new Set(values);
    if (inputText.length > 2) {
      const newData = unfilteredCsvDataRef.current.filter((item, index) => {
        const foundValuesSet = new Set<string>();
        for (const value of values) {
          for (const tag of selectedTags) {
            if (item[customLabelsIndices[tag]]?.toLowerCase().includes(value)) {
              foundValuesSet.add(value);
              if (areSetsEqual(valuesSet, foundValuesSet)) {
                filteredDataElemIndices.current.push(index);
                return true;
              }
            }
          }
        }
        return false;
      });
      setDisplayCsvData(newData);
      setIsFiltered(true);
    } else if (isFiltered) {
      setDisplayCsvData(unfilteredCsvDataRef.current);
      setIsFiltered(false);
    }
  };

  const handleChange = (tag: string, checked: boolean) => {
    if (tag === t('trackTitle')) {
      const trackTitleTags = tagsData.filter(elem => elem.includes('track-title-'));
      let nextSelectedTags = checked
        ? [...selectedTags, ...trackTitleTags]
        : selectedTags.filter(tagElem => !trackTitleTags.includes(tagElem));
      checked
        ? nextSelectedTags.push(t('trackTitle'))
        : // biome-ignore lint/suspicious/noAssignInExpressions: kept as accepted by ESLint
          (nextSelectedTags = nextSelectedTags.filter(elem => elem !== t('trackTitle')));
      setSelectedTags(nextSelectedTags);
      return;
    }

    const nextSelectedTags = checked ? [...selectedTags, tag] : selectedTags.filter(tagElem => tagElem !== tag);
    setSelectedTags(nextSelectedTags);
  };

  const renderSearchBar = () => (
    <React.Fragment>
      <div>{`${t('searchWithin')}:`}</div>
      <div className="flex w-full max-w-[900px] flex-wrap gap-y-2">
        {tagsData
          .filter(tag => !tag.includes('track-title-'))
          .map((tag, index) => (
            <CheckableTag
              key={tag + index}
              checked={selectedTags.includes(tag)}
              onChange={checked => handleChange(tag, checked)}
            >
              {tag}
            </CheckableTag>
          ))}
        {tagsData.some(tag => tag.includes('track-title-')) && (
          <CheckableTag
            checked={selectedTags.includes(t('trackTitle'))}
            onChange={checked => handleChange(t('trackTitle'), checked)}
          >
            {t('trackTitle')}
          </CheckableTag>
        )}
      </div>
      <Input ref={inputRef} onChange={e => filterData(e.target.value)} allowClear style={{ maxWidth: '300px' }} />
    </React.Fragment>
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    if (!inputRef.current) {
      return;
    }
    filterData(inputRef.current.value);
  }, [selectedTags]);

  return (
    <div className="flex flex-col gap-4 px-6 py-2 [border-top:none]">
      {listName !== '' ? <h1>{listName}</h1> : null}
      {renderSearch ? renderSearchBar() : null}
      <div>
        {displayCsvData.map((arr, index) => (
          <ListItem
            key={uniqueId.create()}
            itemArray={arr}
            customLabels={customLabels}
            isCC0Music={isCC0Music}
            firstTrackDataIndex={firstTrackDataIndex}
            archivedByBSB={archivedByBSB}
            index={isFiltered ? filteredDataElemIndices.current[index] : index}
          />
        ))}
      </div>
    </div>
  );
}

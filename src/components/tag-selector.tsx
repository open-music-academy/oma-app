import { firstBy } from 'thenby';
import { cn } from 'cn';
import { Select } from './select.tsx';
import { delay } from '../utils/time-utils.js';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useRef, useState } from 'react';

// A link that opens a search field with the given tags below it; choosing a tag calls onSelect and closes it.

type TagSelectorProps = {
  tags: string[];
  onSelect: (tag: string) => void;
};

type TagOption = { label: string; value: string };

function TagSelector({ tags, onSelect }: TagSelectorProps) {
  const relativeElemRef = useRef<HTMLDivElement>(null);
  const absoluteElemRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation('tagSelector');
  const [options, setOptions] = useState<TagOption[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [selectLeftOffset, setSelectLeftOffset] = useState(0);

  useEffect(() => {
    if (relativeElemRef.current && absoluteElemRef.current && isActive) {
      const requiredWidth = relativeElemRef.current.offsetLeft + absoluteElemRef.current.clientWidth;
      const lackingWidth = requiredWidth - window.innerWidth;

      if (lackingWidth > 0) {
        setSelectLeftOffset(-lackingWidth - 5);
      } else {
        setSelectLeftOffset(0);
      }
    }
  }, [isActive]);

  useEffect(() => {
    setOptions(tags.map(tag => ({ label: tag, value: tag })).sort(firstBy(tag => tag.label, { ignoreCase: true })));
  }, [tags]);

  const handleClick = () => {
    setIsActive(!isActive);
  };

  // The search field is a single select of plain string values
  const handleChange = (value: unknown) => {
    onSelect(value as string);
    setIsActive(false);
  };

  const handleOnBlur = async () => {
    await delay(100);
    setIsActive(false);
  };

  const linkClasses = cn(
    'm-[3px_var(--oma-control-spacing)_3px_0] flex items-center rounded-[22px] px-4 py-[3px] text-(length:--oma-font-size-sm) no-underline select-none',
    isActive ? 'bg-primary text-white' : 'bg-background-base text-foreground hovered:bg-[#E8E8E8]'
  );

  return (
    <div className="relative" ref={relativeElemRef}>
      <a className={linkClasses} onClick={handleClick}>
        {t('linkText')}
      </a>
      {!!isActive && (
        <div
          ref={absoluteElemRef}
          className="absolute top-(--oma-control-height) z-(--oma-z-overlay)"
          style={{ left: selectLeftOffset }}
        >
          <Select
            className="w-[200px]"
            autoFocus
            defaultOpen
            showSearch
            size="large"
            value={null}
            onBlur={handleOnBlur}
            options={options}
            onChange={handleChange}
            placeholder={t('searchPlaceholder')}
          />
        </div>
      )}
    </div>
  );
}

export default TagSelector;

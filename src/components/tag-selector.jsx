import by from 'thenby';
import { Select } from './select.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { delay } from '../utils/time-utils.js';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useRef, useState } from 'react';

function TagSelector({ tags, onSelect }) {
  const relativeElemRef = useRef(null);
  const absoluteElemRef = useRef(null);
  const { t } = useTranslation('tagSelector');
  const [options, setOptions] = useState([]);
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
    setOptions(tags.map(tag => ({ label: tag, value: tag })).sort(by(tag => tag.label, { ignoreCase: true })));
  }, [tags]);

  const handleClick = () => {
    setIsActive(!isActive);
  };

  const handleChange = value => {
    onSelect(value);
    setIsActive(false);
  };

  const handleOnBlur = async () => {
    await delay(100);
    setIsActive(false);
  };

  const linkClasses = classNames(
    'TagSelector-link m-[3px_var(--oma-control-spacing)_3px_0] flex items-center rounded-[22px] px-4 py-[3px] text-(length:--oma-font-size-sm) select-none',
    isActive ? 'is-active bg-primary' : 'bg-background-base hovered:bg-[#E8E8E8]'
  );

  return (
    <div className="TagSelector relative" ref={relativeElemRef}>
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

TagSelector.propTypes = {
  onSelect: PropTypes.func.isRequired,
  tags: PropTypes.arrayOf(PropTypes.string).isRequired
};

export default TagSelector;

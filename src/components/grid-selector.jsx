import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { noop } from '../utils/noop.ts';

const DEFAULT_GRID_SELECTOR_ITEMS = [];

function GridSelector({ items = DEFAULT_GRID_SELECTOR_ITEMS, selectedItemKey = null, onSelectionChange = noop }) {
  const listRef = useRef();

  useEffect(() => {
    if (!selectedItemKey) {
      return;
    }

    const selectedElement = listRef.current?.querySelector(
      `[data-item-key="${selectedItemKey.replaceAll('"', '\\"')}"]`
    );
    if (selectedElement && selectedElement !== document.activeElement) {
      selectedElement.focus();
    }
  }, [selectedItemKey]);

  const handleKeyUp = event => {
    if (event.key === 'Enter' && selectedItemKey) {
      onSelectionChange(selectedItemKey, true);
    }
  };

  const handleItemFocus = itemKey => {
    if (itemKey !== selectedItemKey) {
      onSelectionChange(itemKey, false);
    }
  };

  const handleItemDoubleClick = itemKey => {
    onSelectionChange(itemKey, true);
  };

  return (
    <ul ref={listRef} className="GridSelector" onKeyUp={handleKeyUp}>
      {items.map((item, index) => (
        <li
          key={item.key}
          tabIndex={index + 1}
          data-item-key={item.key}
          onFocus={() => handleItemFocus(item.key)}
          className={classNames('GridSelector-item', { 'is-selected': item.key === selectedItemKey })}
          onDoubleClick={() => handleItemDoubleClick(item.key)}
        >
          <div className="GridSelector-itemIcon">{item.icon}</div>
          <div className="GridSelector-itemLabel">{item.label}</div>
        </li>
      ))}
    </ul>
  );
}

GridSelector.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      icon: PropTypes.node,
      label: PropTypes.node
    })
  ),
  onSelectionChange: PropTypes.func,
  selectedItemKey: PropTypes.string
};

export default GridSelector;

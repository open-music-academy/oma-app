import React from 'react';
import classNames from 'classnames';
import { Checkbox } from '../../components/checkbox.tsx';
import { Radio } from '../../components/radio.tsx';
import { SELECT_FIELD_MODE } from './constants.js';
import Markdown from '../../components/markdown.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { ensureIsExcluded, ensureIsIncluded } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

// The grid's columns from the phone width upwards, by the maximum number of columns (SelectFieldDisplay-grid--N)
const GRID_COLUMNS_CLASS_NAMES = {
  1: 'not-phone:grid-cols-[repeat(1,1fr)]',
  2: 'not-phone:grid-cols-[repeat(2,1fr)]',
  3: 'not-phone:grid-cols-[repeat(3,1fr)]',
  4: 'not-phone:grid-cols-[repeat(4,1fr)]',
  5: 'not-phone:grid-cols-[repeat(5,1fr)]'
};

export default function SelectFieldDisplay({ content, input, canModifyInput, onInputChanged }) {
  const { mode, label, maxColumns, width, items } = content;
  const { data } = input;

  const selectedValues = data?.selectedValues || [];

  let InputComponent;
  let handleSelectionChange;
  switch (mode) {
    case SELECT_FIELD_MODE.singleSelection:
      InputComponent = Radio;
      handleSelectionChange = event => {
        const newSelectedValues = event.target.checked ? [event.target.value] : [];
        onInputChanged({ selectedValues: newSelectedValues });
      };
      break;
    case SELECT_FIELD_MODE.multiSelection:
      InputComponent = Checkbox;
      handleSelectionChange = event => {
        const newSelectedValues = event.target.checked
          ? ensureIsIncluded(selectedValues, event.target.value)
          : ensureIsExcluded(selectedValues, event.target.value);
        onInputChanged({ selectedValues: newSelectedValues });
      };
      break;
    default:
      throw new Error(`Invalid select input mode: '${mode}'`);
  }

  return (
    <div className={`SelectFieldDisplay mx-auto my-0 ${contentWidthClassName(width)}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          <div
            className={classNames(
              `SelectFieldDisplay-grid SelectFieldDisplay-grid--${maxColumns}`,
              'grid grid-flow-row grid-cols-[1fr] gap-content [align-items:start]',
              '[&_[data-slot=checkbox]]:[align-self:start]! [&_[data-slot=checkbox]]:[transform:translate(0,3.875px)]!',
              '[&_[data-slot=radio-group-item]]:[align-self:start]! [&_[data-slot=radio-group-item]]:[transform:translate(0,3.875px)]!',
              GRID_COLUMNS_CLASS_NAMES[maxColumns]
            )}
          >
            {items.map(item => (
              <InputComponent
                key={item.key}
                value={item.key}
                checked={selectedValues.includes(item.key)}
                onChange={handleSelectionChange}
                disabled={!canModifyInput}
                className={classNames('ms-0!', {
                  'text-foreground-secondary! *:text-foreground-secondary!': !canModifyInput
                })}
              >
                <Markdown inline>{item.text}</Markdown>
              </InputComponent>
            ))}
          </div>
        </FormItem>
      </Form>
    </div>
  );
}

SelectFieldDisplay.propTypes = {
  ...sectionDisplayProps
};

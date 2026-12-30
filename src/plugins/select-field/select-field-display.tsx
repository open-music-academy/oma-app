import React from 'react';
import classNames from 'classnames';
import { Checkbox } from '../../components/checkbox.tsx';
import { Radio } from '../../components/radio.tsx';
import { SELECT_FIELD_MODE } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import { ensureIsExcluded, ensureIsIncluded } from '../../utils/array-utils.ts';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { SelectFieldContent } from './select-field-utils.ts';

// The grid's columns from the phone width upwards, by the maximum number of columns
const GRID_COLUMNS_CLASS_NAMES: Record<number, string> = {
  1: 'not-phone:grid-cols-[repeat(1,1fr)]',
  2: 'not-phone:grid-cols-[repeat(2,1fr)]',
  3: 'not-phone:grid-cols-[repeat(3,1fr)]',
  4: 'not-phone:grid-cols-[repeat(4,1fr)]',
  5: 'not-phone:grid-cols-[repeat(5,1fr)]'
};

// The keys of the selected items
export type SelectFieldInputData = { selectedValues: string[] };

type ItemChangeEvent = { target: { value?: unknown; checked: boolean } };

export default function SelectFieldDisplay({
  content,
  input,
  canModifyInput,
  onInputChanged
}: SectionDisplayProps<SelectFieldContent, SelectFieldInputData>) {
  const { mode, label, maxColumns, width, items } = content;
  const { data } = input;

  const selectedValues = data?.selectedValues || [];

  let InputComponent;
  let handleSelectionChange: (event: ItemChangeEvent) => void;
  switch (mode) {
    case SELECT_FIELD_MODE.singleSelection:
      InputComponent = Radio;
      handleSelectionChange = event => {
        const newSelectedValues = event.target.checked ? [event.target.value as string] : [];
        onInputChanged({ selectedValues: newSelectedValues });
      };
      break;
    case SELECT_FIELD_MODE.multiSelection:
      InputComponent = Checkbox;
      handleSelectionChange = event => {
        const newSelectedValues = event.target.checked
          ? ensureIsIncluded(selectedValues, event.target.value as string)
          : ensureIsExcluded(selectedValues, event.target.value as string);
        onInputChanged({ selectedValues: newSelectedValues });
      };
      break;
    default:
      throw new Error(`Invalid select input mode: '${mode}'`);
  }

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          <div
            className={classNames(
              'grid grid-flow-row grid-cols-[1fr] gap-content [align-items:start]',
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
                align="firstLine"
                className={classNames('ms-0', {
                  'text-foreground-secondary *:text-foreground-secondary': !canModifyInput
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

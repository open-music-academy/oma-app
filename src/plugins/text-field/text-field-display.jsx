import React from 'react';
import { Input } from '../../components/input.tsx';
import classNames from 'classnames';
import { TEXT_FIELD_MODE } from './constants.js';
import Markdown from '../../components/markdown.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import NeverScrollingTextArea from '../../components/never-scrolling-text-area.jsx';
import { Form, FormItem } from '../../components/form.tsx';

export default function TextFieldDisplay({ content, input, canModifyInput, onInputChanged }) {
  const { mode, label, maxLength, width } = content;
  const { data } = input;
  const value = data?.value || '';

  const handleCurrentValueChange = event => {
    onInputChanged({ value: event.target.value });
  };

  let InputComponent;
  switch (mode) {
    case TEXT_FIELD_MODE.singleLine:
      InputComponent = Input;
      break;
    case TEXT_FIELD_MODE.multiLine:
      InputComponent = NeverScrollingTextArea;
      break;
    default:
      throw new Error(`Invalid text field mode: '${mode}'`);
  }

  return (
    <div className={`u-horizontally-centered u-width-${width}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          <InputComponent
            value={value}
            maxLength={maxLength || null}
            disabled={!canModifyInput}
            onChange={handleCurrentValueChange}
            className={classNames({ 'u-readonly-input': !canModifyInput })}
          />
        </FormItem>
      </Form>
    </div>
  );
}

TextFieldDisplay.propTypes = {
  ...sectionDisplayProps
};

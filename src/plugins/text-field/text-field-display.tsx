import React from 'react';
import { Input } from '../../components/input.tsx';
import classNames from 'classnames';
import { TEXT_FIELD_MODE } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import NeverScrollingTextArea from '../../components/never-scrolling-text-area.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { TextFieldContent } from './text-field-info.tsx';
import type { ChangeEvent } from 'react';

export type TextFieldInputData = { value: string };

export default function TextFieldDisplay({
  content,
  input,
  canModifyInput,
  onInputChanged
}: SectionDisplayProps<TextFieldContent, TextFieldInputData>) {
  const { mode, label, maxLength, width } = content;
  const { data } = input;
  const value = data?.value || '';

  const handleCurrentValueChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          <InputComponent
            value={value}
            maxLength={maxLength || undefined}
            disabled={!canModifyInput}
            onChange={handleCurrentValueChange}
            className={classNames({ 'text-foreground-secondary *:text-foreground-secondary': !canModifyInput })}
          />
        </FormItem>
      </Form>
    </div>
  );
}

import { cn } from 'cn';
import React, { Children, cloneElement, createContext, isValidElement, useContext } from 'react';
import type { CSSProperties, FormEvent, ReactElement, ReactNode } from 'react';
import { createFormHook, createFormHookContexts } from '@tanstack/react-form';
import type { AnyFormApi, AppFieldExtendedReactFormApi } from '@tanstack/react-form';
import { FormItemContext } from './form-item-context.ts';

/*
 * Forms (Phase 5, step 10, D-055): TanStack Form for the state and validation, drawn like antd's Form and Form.Item
 * (D-066): labels above the control or in a column beside it, a red asterisk for required fields, a colon after
 * labels beside the control, and a 24 px space below each control, which holds its error or help text.
 *
 * - `FormItem` and `Form` only draw: plugin editors and other forms without state use them as antd's Form.Item and
 *   Form were used there.
 * - `useAppForm` creates a TanStack form whose fields render `field.FormItem`. Like antd's Form.Item with a name, it
 *   hands its only child the field's value and change handler, an id for the label, and the error state
 *   (`aria-invalid`, the error as description). `form.Form` is the form element; it submits through `submitForm`.
 * - Rules are Zod schemas (or functions returning a message) in the field's `validators`, built where the
 *   translated messages are known (see `form-schemas.ts`).
 *
 * The parts carry no `data-slot`: the scoped preflight of ui-base.css would reset the content of the controls.
 */

export type FormLayout = 'horizontal' | 'vertical';

type FormLayoutValue = { layout: FormLayout; labelAlign: 'left' | 'right' };

const FormLayoutContext = createContext<FormLayoutValue>({ layout: 'horizontal', labelAlign: 'right' });

// The label and control columns of antd's grid that the plugin editors used (FORM_ITEM_LAYOUT), at antd's
// breakpoints: 576 px (sm), 768 px (md), 992 px (lg). Below 576 px the label is above the control. The fractions of
// 24 columns are rounded up to four decimals: the CSS minifier would round them to five, and Chrome truncates the
// resulting widths to 1/64 px, which put the columns 1/64 px before antd's
const EDITOR_LABEL_COLUMN =
  'min-[576px]:basis-1/4 min-[576px]:max-w-1/4 min-[768px]:ms-[4.1667%] min-[768px]:basis-[20.8334%] min-[768px]:max-w-[20.8334%] min-[992px]:ms-[8.3334%] min-[992px]:basis-[16.6667%] min-[992px]:max-w-[16.6667%]';
const EDITOR_CONTROL_COLUMN =
  'min-[576px]:basis-[70.8334%] min-[576px]:max-w-[70.8334%] min-[576px]:grow-0 min-[768px]:basis-[66.6667%] min-[768px]:max-w-[66.6667%] min-[992px]:basis-[62.5%] min-[992px]:max-w-[62.5%]';
// The control column of an item without label, offset by the label column (FORM_ITEM_LAYOUT_WITHOUT_LABEL)
const EDITOR_CONTROL_OFFSET = 'min-[576px]:ms-[25%]';

// The columns of an item, as antd's labelCol and wrapperCol:
// - `editor`: in a horizontal form, the label and control columns of the plugin editors (FORM_ITEM_LAYOUT); without a
//   label, the control column starts at the left, as in antd;
// - `editor-without-label`: the control column, offset by the label column (FORM_ITEM_LAYOUT_WITHOUT_LABEL);
// - `full`: in a horizontal form, label and control each take the full width (antd's span 24,
//   ADMIN_PAGE_FORM_ITEM_LAYOUT and FORM_ITEM_LAYOUT_VERTICAL): the label is above the control, as high as a control;
// - `half`: in a vertical form, the label and the control take at most half the width (antd's span 12).
// Without columns, the label of a horizontal item takes its width and the control the rest.
export type FormItemColumns = 'editor' | 'editor-without-label' | 'full' | 'half';

export type FormItemProps = {
  label?: ReactNode;
  // The id of the control the label names
  htmlFor?: string;
  required?: boolean;
  // A colon after a label beside the control, as antd's `colon`
  colon?: boolean;
  // The label and control columns (see FormItemColumns)
  columns?: FormItemColumns;
  // Error messages: shown in the error color below the control
  errors?: ReactNode[];
  // Help text below the control (antd's `help`); `status="error"` draws it as an error
  help?: ReactNode;
  status?: '' | 'error';
  // The id of the element that holds the errors and the help, for the control's aria-describedby
  helpId?: string;
  // Text below the errors and the help (antd's `extra`)
  extra?: ReactNode;
  hidden?: boolean;
  className?: string;
  // Classes of the label column, for example to change its padding
  labelClassName?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

const NO_ERRORS: ReactNode[] = [];
const NO_STATUS = { status: '' as const };
const ERROR_STATUS = { status: 'error' as const };

export function FormItem({
  label,
  htmlFor,
  required = false,
  colon = true,
  columns,
  errors = NO_ERRORS,
  help,
  status = '',
  helpId,
  extra,
  hidden = false,
  className,
  labelClassName,
  style,
  children
}: FormItemProps) {
  const { layout, labelAlign } = useContext(FormLayoutContext);
  const isHorizontal = layout === 'horizontal';
  const hasHelp = help !== undefined && help !== null && help !== '';
  let explanation: ReactNode[] | null = null;
  if (errors.length) {
    explanation = errors;
  } else if (hasHelp) {
    explanation = [help];
  }
  const isError = errors.length > 0 || status === 'error';
  const isFullWidth = isHorizontal && columns === 'full';
  const hasEditorColumns = isHorizontal && (columns === 'editor' || columns === 'editor-without-label');

  // antd removes a colon the label text ends with where it adds its own (the item's colon in a horizontal layout)
  const labelContent =
    colon && isHorizontal && typeof label === 'string' && label.trim() ? label.replace(/[:|：]\s*$/, '') : label;

  // antd's label: the asterisk before the text, the colon after it. In a vertical layout (and above the control in a
  // horizontal one: full width, narrow screens) the colon keeps its space but is hidden
  const labelElement = label ? (
    <label
      htmlFor={htmlFor}
      className={cn(
        'relative inline-flex max-w-full items-center text-foreground',
        isHorizontal ? 'h-8' : 'h-auto',
        required
          && 'before:me-1 before:inline-block before:font-[SimSun,sans-serif] before:leading-none before:text-destructive before:content-["*"]',
        isHorizontal
          ? cn(
              'after:relative after:ms-0.5 after:me-2 max-[575px]:after:invisible',
              colon ? 'after:content-[":"]' : 'after:content-["\\a0"]',
              isFullWidth && 'after:invisible'
            )
          : 'after:invisible after:ms-0.5 after:me-2 after:content-[":"]'
      )}
    >
      {labelContent}
    </label>
  ) : null;

  const labelColumn = label ? (
    <div
      className={cn(
        'grow-0 overflow-hidden align-middle',
        isHorizontal
          ? cn(
              // The start padding leaves room for the icon of an `Info` label (it was a rule for antd's labels in
              // info.less); on narrow screens the label is above the control, without it, as in antd
              'whitespace-nowrap ps-[calc(var(--oma-font-size)+5px)] max-[575px]:basis-full max-[575px]:max-w-full max-[575px]:ps-0 max-[575px]:pb-2 max-[575px]:text-start max-[575px]:whitespace-normal',
              labelAlign === 'left' ? 'text-start' : 'text-end',
              columns === 'editor' && EDITOR_LABEL_COLUMN,
              isFullWidth && 'basis-full max-w-full ps-0 pb-2 text-start whitespace-normal'
            )
          : cn('pb-2 text-start whitespace-normal', columns === 'half' && 'max-w-1/2'),
        labelClassName
      )}
    >
      {labelElement}
    </div>
  ) : null;

  return (
    <div
      hidden={hidden}
      className={cn('mb-6 text-sm leading-[1.57] text-foreground align-top', hidden && 'hidden', className)}
      style={style}
    >
      <div className={cn('flex', isHorizontal ? 'flex-row flex-wrap' : 'flex-col')}>
        {labelColumn}
        <div
          className={cn(
            'flex min-w-0 flex-col',
            isHorizontal ? 'flex-[1_1_0] max-[575px]:basis-full max-[575px]:max-w-full' : 'w-full',
            !isHorizontal && columns === 'half' && 'max-w-1/2',
            hasEditorColumns && EDITOR_CONTROL_COLUMN,
            isHorizontal && columns === 'editor-without-label' && EDITOR_CONTROL_OFFSET,
            isFullWidth && 'flex-[0_0_100%] max-w-full'
          )}
        >
          <div className="relative flex min-h-8 items-center">
            <div className="max-w-full flex-auto has-[>[data-slot=switch]:only-child]:flex has-[>[data-slot=switch]:only-child]:items-center">
              <FormItemContext.Provider value={isError ? ERROR_STATUS : NO_STATUS}>{children}</FormItemContext.Provider>
            </div>
          </div>
          <FormItemAdditional helpId={helpId} isError={isError} explanation={explanation} extra={extra} />
        </div>
      </div>
      {/* antd's spacing: each item has a 24 px bottom margin, which collapses with the margins around it. While an
          error or help text shows, it takes those 24 px, and this negative margin cancels the item's margin */}
      {explanation ? <div className="-mb-6" /> : null}
    </div>
  );
}

// The texts below the control: the errors or the help, then `extra`
function FormItemAdditional({
  helpId,
  isError,
  explanation,
  extra
}: {
  helpId?: string;
  isError: boolean;
  explanation: ReactNode[] | null;
  extra?: ReactNode;
}) {
  const hasExtra = extra !== undefined && extra !== null && extra !== '';
  if (!explanation && !hasExtra) {
    return null;
  }
  return (
    <div className="flex flex-col">
      {explanation ? (
        <div id={helpId} className={cn('min-h-6 w-full', isError ? 'text-destructive' : 'text-foreground')}>
          {explanation.map((message, index) => (
            <div key={index} role={isError ? 'alert' : undefined}>
              {message}
            </div>
          ))}
        </div>
      ) : null}
      {hasExtra ? <div className="min-h-6 text-foreground">{extra}</div> : null}
    </div>
  );
}

export type FormProps = {
  layout?: FormLayout;
  labelAlign?: 'left' | 'right';
  name?: string;
  hidden?: boolean;
  className?: string;
  style?: CSSProperties;
  onSubmit?: () => void;
  children?: ReactNode;
};

// The form element with the layout of its items and antd's text settings. Submitting it never reloads the page (antd's
// Form did the same).
export function Form({
  layout = 'horizontal',
  labelAlign = 'right',
  name,
  hidden,
  className,
  style,
  onSubmit,
  children
}: FormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onSubmit?.();
  };

  return (
    <FormLayoutContext.Provider value={{ layout, labelAlign }}>
      <form
        id={name}
        name={name}
        noValidate
        hidden={hidden}
        // antd's form sets the text of everything in it, also of the content between its items
        className={cn('text-sm leading-[1.57] text-foreground', hidden && 'hidden', className)}
        style={style}
        onSubmit={handleSubmit}
      >
        {children}
      </form>
    </FormLayoutContext.Provider>
  );
}

// The control id of a field, built like antd's: `<form id>_<field name>`
export function getFieldControlId(form: AnyFormApi, fieldName: string) {
  return `${form.formId}_${fieldName}`;
}

// Takes the values the browser filled into text fields before the page was hydrated (saved logins), which React
// keeps in the DOM but the form does not know
export function ensureFormValuesAfterHydration(form: AnyFormApi, fieldNames: string[]) {
  for (const fieldName of fieldNames) {
    const element = document.getElementById(getFieldControlId(form, fieldName));
    if (element instanceof HTMLInputElement && element.value !== form.getFieldValue(fieldName)) {
      form.setFieldValue(fieldName, element.value, { dontUpdateMeta: true });
    }
  }
}

// Submits the form and, if a field is invalid, scrolls it into view (antd's `scrollToFirstError`). Resolves to
// whether the form was valid.
export async function submitForm(form: AnyFormApi, { scrollToFirstError = true } = {}) {
  await form.handleSubmit();
  const isValid = form.state.isValid;
  if (!isValid && scrollToFirstError && typeof document !== 'undefined') {
    const formElement = document.getElementById(form.formId);
    formElement?.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  return isValid;
}

// The messages of a field's errors: TanStack keeps what the validators returned (a Zod issue, a string)
export function getErrorMessages(errors: unknown[]): string[] {
  const messages = errors
    .flatMap(error => (Array.isArray(error) ? error : [error]))
    .map(error => {
      if (typeof error === 'string') {
        return error;
      }
      if (error && typeof error === 'object' && 'message' in error) {
        return String((error as { message: unknown }).message);
      }
      return null;
    })
    .filter((message): message is string => !!message);
  return [...new Set(messages)];
}

const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

type ControlProps = Record<string, unknown>;

// antd's getValueFromEvent: the target's value (or checked) for a DOM event, the argument itself otherwise
function getValueFromEvent(valuePropName: string, ...args: unknown[]) {
  const [event] = args;
  if (event && typeof event === 'object' && 'target' in event) {
    const target = (event as { target: unknown }).target;
    if (target && typeof target === 'object' && valuePropName in target) {
      return (target as Record<string, unknown>)[valuePropName];
    }
  }
  return event;
}

export type FieldFormItemProps = Omit<FormItemProps, 'errors' | 'htmlFor' | 'helpId'> & {
  // The prop of the control that holds the value (antd's `valuePropName`), for example `checked`
  valuePropName?: string;
  // The control's change handler (antd's `trigger`)
  trigger?: string;
  // Turns what the control hands to its change handler into the field value (antd's `getValueFromEvent`)
  getValueFromEvent?: (...args: unknown[]) => unknown;
  // Changes the value before it is stored (antd's `normalize`)
  normalize?: (value: unknown) => unknown;
  children: ReactElement<ControlProps>;
};

function FieldFormItem({
  valuePropName = 'value',
  trigger = 'onChange',
  getValueFromEvent: customGetValueFromEvent,
  normalize,
  children,
  ...itemProps
}: FieldFormItemProps) {
  const field = useFieldContext<unknown>();
  const controlId = getFieldControlId(field.form, field.name);
  const helpId = `${controlId}_help`;
  const errors = getErrorMessages(field.state.meta.errors);
  const isInvalid = errors.length > 0;
  const hasHelp = isInvalid || (itemProps.help !== undefined && itemProps.help !== null);

  const control = Children.only(children);
  const controlProps = isValidElement(control) ? control.props : {};

  const handleChange = (...args: unknown[]) => {
    const handler = controlProps[trigger];
    if (typeof handler === 'function') {
      handler(...args);
    }
    const value = customGetValueFromEvent
      ? customGetValueFromEvent(...args)
      : getValueFromEvent(valuePropName, ...args);
    field.handleChange(normalize ? normalize(value) : value);
  };

  const handleBlur = (...args: unknown[]) => {
    const handler = controlProps.onBlur;
    if (typeof handler === 'function') {
      handler(...args);
    }
    field.handleBlur();
  };

  return (
    <FormItem {...itemProps} htmlFor={controlId} helpId={helpId} errors={errors}>
      {cloneElement(control, {
        id: controlId,
        [valuePropName]: field.state.value,
        [trigger]: handleChange,
        onBlur: handleBlur,
        'aria-required': itemProps.required || undefined,
        'aria-invalid': isInvalid || undefined,
        'aria-describedby': hasHelp ? helpId : undefined
      })}
    </FormItem>
  );
}

// `form.Form`: the form element of a TanStack form, submitted through `submitForm`
function BoundForm({
  scrollToFirstError = true,
  ...props
}: Omit<FormProps, 'name'> & { scrollToFirstError?: boolean }) {
  const form = useFormContext();
  const handleSubmit = () => {
    submitForm(form, { scrollToFirstError });
  };
  return <Form {...props} name={form.formId} onSubmit={handleSubmit} />;
}

const fieldComponents = { FormItem: FieldFormItem };
const formComponents = { Form: BoundForm };

export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents,
  formComponents
});

/** A form made with `useAppForm`, for components that render one of its fields and don't know its other values */
export type { AnyFormApi };

export type AnyAppForm = AppFieldExtendedReactFormApi<
  // biome-ignore-start lint/suspicious/noExplicitAny: the values and the validators depend on the form
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  // biome-ignore-end lint/suspicious/noExplicitAny: see above
  typeof fieldComponents,
  typeof formComponents
>;

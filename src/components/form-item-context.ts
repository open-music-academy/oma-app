import { createContext, useContext } from 'react';

/*
 * What a form item tells the controls inside it, as antd's Form.Item did through its context (Phase 5, step 10): that
 * they are in an item (a select is then as wide as the field) and the item's status (an invalid item draws the
 * control's border in the error color).
 */

export type FormItemStatus = '' | 'error';

export const FormItemContext = createContext<{ status: FormItemStatus } | null>(null);

export function useFormItem() {
  return useContext(FormItemContext);
}

type AriaInvalid = boolean | 'true' | 'false' | undefined;

// The control's aria props, marked invalid when it is in an invalid item and does not say otherwise itself
export function useFormItemAriaProps<T extends { 'aria-invalid'?: AriaInvalid }>(ariaProps: T): T {
  const formItem = useFormItem();
  return formItem?.status === 'error' && ariaProps['aria-invalid'] === undefined
    ? { ...ariaProps, 'aria-invalid': true }
    : ariaProps;
}

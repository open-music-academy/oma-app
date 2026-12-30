import type { ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { useModal, type ModalApi } from './confirm.tsx';
import { useTranslation } from 'react-i18next';
import React, { useContext, useMemo } from 'react';
import { confirmWithPassword, reloginAfterSessionExpired } from './confirmation-dialogs.tsx';

type Dialogs = ReturnType<typeof createDialogsContextValue>;

const DialogContext = React.createContext<Dialogs | null>(null);

// The arguments of a dialog after the modal API and the translation function
type DialogArguments<T extends (...args: never[]) => unknown> =
  Parameters<T> extends [ModalApi, TFunction, ...infer Rest] ? Rest : never;

function createDialogsContextValue(modal: ModalApi, t: TFunction) {
  return {
    confirmWithPassword: (...args: DialogArguments<typeof confirmWithPassword>) =>
      confirmWithPassword(modal, t, ...args),
    reloginAfterSessionExpired: (...args: DialogArguments<typeof reloginAfterSessionExpired>) =>
      reloginAfterSessionExpired(modal, t, ...args)
  };
}

export function useDialogs() {
  return useContext(DialogContext)!;
}

type DialogProviderProps = {
  children?: ReactNode | null;
};

export function DialogProvider({ children = null }: DialogProviderProps) {
  const { t } = useTranslation();
  const [modal, contextHolder] = useModal();
  const value = useMemo(() => createDialogsContextValue(modal, t), [modal, t]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      {contextHolder}
    </DialogContext.Provider>
  );
}

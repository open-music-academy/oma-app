import Logger from '../common/logger.js';
import { useTranslation } from 'react-i18next';
import { handleError } from '../ui/error-helper.js';
import React, { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';

const logger = new Logger(import.meta.url);

type DialogProps = { isOpen: boolean; onClose?: () => void };

// Makes a dialog whose code is loaded when it is opened for the first time. Until then it renders nothing. When the
// code cannot be loaded (for example because a new version was deployed in the meantime), the user gets an error
// message and the dialog closes again; React.lazy would replace the whole page with an error. The dialog is mounted
// with the last props it had while closed, and opened after that, as without lazy loading: dialogs set their fields in
// effects, so their first rendering must not show the opened state.
export function createLazyDialog<Props extends DialogProps>(importDialog: () => Promise<ComponentType<Props>>) {
  let LoadedDialog: ComponentType<Props> | null = null;

  function LazyDialog(props: Props) {
    const { isOpen, onClose } = props;
    const { t } = useTranslation();
    const [Dialog, setDialog] = useState<ComponentType<Props> | null>(() => LoadedDialog);

    const [isDialogMounted, setIsDialogMounted] = useState(false);

    const closedPropsRef = useRef(props);
    if (!isOpen) {
      closedPropsRef.current = props;
    }

    const handleLoadingErrorRef = useRef<(error: unknown) => void>(null);
    useEffect(() => {
      handleLoadingErrorRef.current = error => {
        handleError({ message: null, error, logger, t });
        onClose?.();
      };
    });

    useEffect(() => {
      if (!isOpen || Dialog) {
        return () => {};
      }

      let isCancelled = false;
      importDialog().then(
        component => {
          LoadedDialog = component;
          !isCancelled && setDialog(() => component);
        },
        error => !isCancelled && handleLoadingErrorRef.current?.(error)
      );

      return () => {
        isCancelled = true;
      };
    }, [isOpen, Dialog]);

    useEffect(() => {
      setIsDialogMounted(!!Dialog);
    }, [Dialog]);

    if (!Dialog) {
      return null;
    }

    return isDialogMounted ? <Dialog {...props} /> : <Dialog {...closedPropsRef.current} isOpen={false} />;
  }

  return LazyDialog;
}

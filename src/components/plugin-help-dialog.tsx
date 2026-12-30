import Spinner from './spinner.jsx';
import { Modal } from './modal.tsx';
import Markdown from './markdown.tsx';
import Logger from '../common/logger.ts';
import { useLocale } from './locale-context.jsx';
import { useTranslation } from 'react-i18next';
import { handleApiError } from '../ui/error-helper.js';
import React, { useEffect, useRef, useState } from 'react';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import SettingsApiClient from '../api-clients/settings-api-client.js';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

type PluginHelpDialogProps = {
  pluginType: string;
  isOpen: boolean;
  onClose: () => void;
};

// Shows the help text of a plugin from the admin settings, which it loads when it is opened
function PluginHelpDialog({ pluginType, isOpen, onClose }: PluginHelpDialogProps) {
  const { t } = useTranslation();
  const { uiLanguage } = useLocale();
  const settingsApiClient = useSessionAwareApiClient(SettingsApiClient);
  const [helpText, setHelpText] = useState<string | null>(null);

  const handleLoadingErrorRef = useRef<(error: unknown) => void>(null);
  useEffect(() => {
    handleLoadingErrorRef.current = error => {
      handleApiError({ error, logger, t });
      onClose();
    };
  });

  useEffect(() => {
    if (!isOpen) {
      return () => {};
    }

    let isCancelled = false;
    setHelpText(null);
    settingsApiClient.getPluginHelpText({ pluginType, language: uiLanguage }).then(
      (response: { helpText: string }) => !isCancelled && setHelpText(response.helpText),
      (error: unknown) => !isCancelled && handleLoadingErrorRef.current?.(error)
    );

    return () => {
      isCancelled = true;
    };
  }, [isOpen, pluginType, uiLanguage, settingsApiClient]);

  return (
    <Modal footer={null} className={modalClassName} open={isOpen} onCancel={onClose} destroyOnClose>
      {helpText === null ? <Spinner /> : <Markdown className={modalBodyClassName}>{helpText}</Markdown>}
    </Modal>
  );
}

export default PluginHelpDialog;

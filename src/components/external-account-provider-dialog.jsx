import { Modal } from './modal.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { samlIdentityProviderClientShape } from '../ui/default-prop-types.js';
import { modalClassName, modalBodyClassName } from './utility-classes.ts';

function ExternalAccountProviderDialog({ providers, isOpen, onCancel, onOk }) {
  const { t } = useTranslation('externalAccountProviderDialog');
  const [selectedProvider, setSelectedProvider] = useState(null);

  const handleProviderChange = (provider, close) => {
    setSelectedProvider(provider);
    if (close) {
      onOk(provider.key);
    }
  };

  const handleOk = () => {
    onOk(selectedProvider.key);
  };

  const handleCancel = () => {
    onCancel();
  };

  useEffect(() => {
    setSelectedProvider(null);
  }, [isOpen]);

  return (
    <Modal
      title={t('title')}
      className={modalClassName}
      open={isOpen}
      onOk={handleOk}
      okButtonProps={{ disabled: !selectedProvider }}
      onCancel={handleCancel}
    >
      <div className={modalBodyClassName}>
        <div className="m-0 mb-[25px]">{t('explanation')}</div>
        <div className="grid select-none grid-flow-row gap-2.5">
          {providers.map(provider => (
            <div
              key={provider.key}
              onClick={() => handleProviderChange(provider, false)}
              onDoubleClick={() => handleProviderChange(provider, true)}
              className={classNames(
                'grid cursor-pointer grid-cols-[auto_1fr] items-center justify-items-start gap-2.5 rounded-md p-2.5 hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]',
                selectedProvider === provider && 'bg-background-base'
              )}
            >
              {!!provider.logoUrl && <img className="col-1 h-12 w-12 object-contain" src={provider.logoUrl} />}
              <div className="col-2">{provider.displayName}</div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

ExternalAccountProviderDialog.propTypes = {
  providers: PropTypes.arrayOf(samlIdentityProviderClientShape).isRequired,
  isOpen: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onOk: PropTypes.func.isRequired
};

export default ExternalAccountProviderDialog;

import { cn } from 'cn';
import React from 'react';
import { Button } from './ui/button.tsx';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

function IrreversibleActionsSection({ actions, className = '' }) {
  const { t } = useTranslation('irreversibleActionsSection');

  return (
    <section>
      <div
        className={cn('mx-0 mt-0 mb-[15px] font-bold text-(length:--oma-heading-4-size) text-destructive', className)}
      >
        {t('title')}
      </div>
      <div className="grid grid-flow-row gap-content px-0 py-content">
        {actions.map((action, index) => (
          <div key={index} className="grid grid-flow-row gap-content">
            <div className="font-bold">{action.name}</div>
            <div>{action.description}</div>
            <div>
              <Button variant="destructive-solid" onClick={action.button.onClick || (() => {})}>
                {action.button.icon || null}
                {action.button.text}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

IrreversibleActionsSection.propTypes = {
  actions: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      description: PropTypes.string,
      button: PropTypes.shape({
        text: PropTypes.string,
        icon: PropTypes.node,
        onClick: PropTypes.func
      })
    })
  ).isRequired,
  className: PropTypes.string
};

export default IrreversibleActionsSection;

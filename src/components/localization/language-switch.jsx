import React from 'react';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';

function LanguageSwitch() {
  const { i18n } = useTranslation();

  return (
    <div className="LanguageSwitch">
      <Button variant="link" onClick={() => i18n.changeLanguage('de')}>
        <span className="flag-icon flag-icon-de" />
      </Button>
      /
      <Button variant="link" onClick={() => i18n.changeLanguage('en')}>
        <span className="flag-icon flag-icon-us" />
      </Button>
    </div>
  );
}

LanguageSwitch.propTypes = {};

export default LanguageSwitch;

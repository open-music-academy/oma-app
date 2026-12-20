import PropTypes from 'prop-types';
import { Input } from '../../../components/input.tsx';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { PencilIcon, CheckMarkIcon } from '../../../components/icons/icons.tsx';

function EditableInput({ line = null, footnotes = false, onSave = null }) {
  const { t } = useTranslation('musikisum/educandu-plugin-gap-genius');

  const [editing, setEditing] = useState(false);
  const [inputLine, setInputLine] = useState('');

  useEffect(() => {
    setInputLine(line);
  }, [line]);

  const handleSave = () => {
    setEditing(false);
    const temp = inputLine ? inputLine.trim() : '';
    setInputLine(temp);
    onSave(temp);
  };

  const content = editing ? (
    <React.Fragment>
      <Input
        className="text-editable-input"
        value={inputLine}
        autoFocus
        onChange={e => setInputLine(e.target.value)}
        onPressEnter={handleSave}
        onBlur={handleSave}
      />
      <Tooltip title={t('saveButtonText')}>
        <Button onClick={handleSave} size="icon">
          <CheckMarkIcon aria-label="check" />
        </Button>
      </Tooltip>
    </React.Fragment>
  ) : (
    <React.Fragment>
      <div className="text-editable-input-display" onClick={() => setEditing(true)}>
        {inputLine || (
          <div style={{ color: '#aaa' }}>{footnotes ? t('defaultFootnoteInputText') : t('defaultGapInputText')}</div>
        )}
      </div>
      <Tooltip title={t('inputButtonText')}>
        <Button variant="link" onClick={() => setEditing(true)} size="icon">
          <PencilIcon aria-label="edit" />
        </Button>
      </Tooltip>
    </React.Fragment>
  );

  return <div className="editable-input-container">{content}</div>;
}

EditableInput.propTypes = {
  line: PropTypes.string,
  footnotes: PropTypes.bool,
  onSave: PropTypes.func
};

export default EditableInput;

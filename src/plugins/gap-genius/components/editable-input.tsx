import { Input } from '../../../components/input.tsx';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { IconPencil, IconCheck } from '../../../components/icons/icons.tsx';

type EditableInputProps = {
  line: string;
  footnotes: boolean;
  onSave: (line: string) => void;
};

function EditableInput({ line, footnotes, onSave }: EditableInputProps) {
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
        className="grow"
        value={inputLine}
        autoFocus
        onChange={e => setInputLine(e.target.value)}
        onPressEnter={handleSave}
        onBlur={handleSave}
      />
      <Tooltip title={t('saveButtonText')}>
        <Button aria-label="Save" onClick={handleSave} size="icon">
          <IconCheck />
        </Button>
      </Tooltip>
    </React.Fragment>
  ) : (
    <React.Fragment>
      <div
        className="grow cursor-pointer overflow-hidden wrap-break-word text-ellipsis"
        onClick={() => setEditing(true)}
      >
        {inputLine || (
          <div style={{ color: '#aaa' }}>{footnotes ? t('defaultFootnoteInputText') : t('defaultGapInputText')}</div>
        )}
      </div>
      <Tooltip title={t('inputButtonText')}>
        <Button aria-label="Edit" variant="link" onClick={() => setEditing(true)} size="icon">
          <IconPencil />
        </Button>
      </Tooltip>
    </React.Fragment>
  );

  return <div className="flex w-full items-center gap-0.5">{content}</div>;
}

export default EditableInput;

import { Input } from '../../../components/input.tsx';
import { useTranslation } from 'react-i18next';
import { useClickOutside } from '../use-click-outside.ts';
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import type { ChangeEvent } from 'react';
import type { Instrument } from '../orchestration-assistant-types.ts';
import { INSPECTOR_ITEM_CLASS_NAME } from './inspector-class-name.ts';

type EditNameProps = {
  instrument: Instrument | undefined;
  onInstrumentChange: (instrument: Instrument) => void;
};

function EditName({ instrument, onInstrumentChange }: EditNameProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const containerRef = useRef<HTMLDivElement>(null);
  const isCustom = !!instrument?.id?.startsWith('custom');

  const displayName = useMemo(() => {
    if (!instrument) {
      return '';
    }
    const raw = instrument.name ?? '';
    if (isCustom) {
      return raw;
    }
    return t(raw, { defaultValue: raw });
  }, [instrument, isCustom, t]);

  const [name, setName] = useState(displayName);

  useEffect(() => {
    setName(displayName);
  }, [displayName]);

  const normalize = (value: string | null) => {
    return (value ?? '').trim();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  const saveIfDirty = useCallback(() => {
    if (!instrument) {
      return;
    }
    if (!isCustom) {
      return;
    }

    let nextName = normalize(name);
    if (nextName === '') {
      nextName = t('newInstrument');
    }
    if (nextName !== normalize(displayName)) {
      onInstrumentChange({ ...instrument, name: nextName });
    }
    setName(nextName);
  }, [instrument, name, displayName, onInstrumentChange, isCustom, t]);

  useClickOutside(containerRef, saveIfDirty);

  const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!isCustom) {
      return;
    }
    setName(e.target.value);
  };

  const inputStyle = {
    minWidth: '100px',
    backgroundColor: isCustom ? 'white' : '#f5f5f5',
    cursor: isCustom ? 'text' : 'not-allowed',
    opacity: isCustom ? 1 : 0.8
  };

  if (!instrument) {
    return (
      <div ref={containerRef} className={INSPECTOR_ITEM_CLASS_NAME}>
        <span>Name:</span>
        <Input
          size="small"
          value=""
          disabled
          style={inputStyle}
          placeholder={t('nameInput')}
          aria-label={t('nameInput')}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={INSPECTOR_ITEM_CLASS_NAME}>
      <span>Name:</span>
      <Input
        size="small"
        value={name}
        readOnly={!isCustom}
        style={inputStyle}
        onChange={handleNameChange}
        onBlur={saveIfDirty}
        onPressEnter={saveIfDirty}
        placeholder={t('nameInput')}
        aria-label={t('nameInput')}
        spellCheck={false}
      />
    </div>
  );
}

export default EditName;

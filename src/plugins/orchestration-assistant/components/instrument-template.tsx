import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Markdown from '../../../components/markdown.tsx';
import OrchestrationUtilities from '../orchestration-utilities.tsx';
import { getContrastColor } from '../../../ui/color-helper.ts';
import type { Instrument } from '../orchestration-assistant-types.ts';
import { DESCRIPTION_CLASS_NAME } from '../description-class-name.ts';

type InstrumentTemplateProps = {
  from: number;
  to: number;
  instrument: Instrument;
  row: number;
};

export default function InstrumentTemplate({ from, to, instrument, row }: InstrumentTemplateProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');
  const [isVisible, setIsVisible] = useState(false);

  const onInstrumentClick = () => {
    setIsVisible(!isVisible);
  };

  const [begin, end] = OrchestrationUtilities.calculateGridColumnsForInstruments(
    instrument.begin,
    instrument.end,
    from,
    to
  );

  const gridElemStyle = {
    gridColumn: `${begin}/${end}`,
    gridRow: row,
    backgroundColor: instrument.color ?? undefined,
    color: getContrastColor(instrument.color!)
  };

  return (
    <div className="mb-3 cursor-pointer p-0 text-center [font-size:smaller]" style={gridElemStyle}>
      <div onClick={onInstrumentClick}>{t(instrument.name as string)}</div>
      {isVisible ? (
        <Markdown className={DESCRIPTION_CLASS_NAME} renderAnchors>
          {instrument[t('language') as 'de' | 'en']}
        </Markdown>
      ) : null}
    </div>
  );
}

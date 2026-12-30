import { nanoid } from 'nanoid';
import type { Instrument } from '../orchestration-assistant-types.ts';

export default function defaultInstrument(
  id: string | null = null,
  name = 'neues Instrument',
  begin = 1,
  end = 51,
  before = false,
  after = false,
  color = '#6D8BB1',
  de = '',
  en = ''
): Instrument {
  const finalId = id ?? `custom-${nanoid(10)}`;
  return {
    id: finalId,
    name,
    begin,
    end,
    before,
    after,
    color,
    de,
    en
  };
}

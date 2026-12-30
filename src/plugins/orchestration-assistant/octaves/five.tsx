import React from 'react';
import { useTranslation } from 'react-i18next';
import Markdown from '../../../components/markdown.tsx';
import { DESCRIPTION_CLASS_NAME } from '../description-class-name.ts';

export default function Five({ toneName }: { toneName: string }) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const de = `***Das ${toneName[0]}''''' liegt in der fünfgestrichenen Oktave (${toneName[0]}⁵).***

# Die fünfgestrichene Oktave

Im Orchesterklang ist die fünfgestrichene Oktave nicht relevant.
`;

  const en = `***The note ${toneName[0].toUpperCase()}8 is placed in the 8th octave.***

# The eighth Octave

In the orchestral sound, the 8th octave is not relevant.
`;

  return (
    <Markdown className={DESCRIPTION_CLASS_NAME} renderAnchors>
      {t('language') === 'de' ? de : en}
    </Markdown>
  );
}

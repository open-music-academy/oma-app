import { Input } from '../input.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.js';
import { usePercentageFormat } from '../locale-context.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getSourceDuration } from '../../utils/source-utils.ts';
import { formatMediaPosition } from '../../utils/media-utils.ts';

type MediaRangeReadonlyInputProps = {
  sourceUrl?: string | null;
  // Start and end as fractions of the duration
  playbackRange: number[];
};

function MediaRangeReadonlyInput({ sourceUrl = null, playbackRange }: MediaRangeReadonlyInputProps) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [sourceDuration, setSourceDuration] = useState(0);

  useEffect(() => {
    (async () => {
      if (sourceUrl) {
        const determinedDuration = await getSourceDuration({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
        setSourceDuration(determinedDuration);
      }
    })();
  }, [clientConfig, sourceDuration, sourceUrl]);

  const { t } = useTranslation('mediaRangeReadonlyInput');
  const formatPercentage = usePercentageFormat({ decimalPlaces: 2 });

  const from =
    playbackRange[0] !== 0
      ? formatMediaPosition({ formatPercentage, position: playbackRange[0], duration: sourceDuration })
      : 'start';

  const to =
    playbackRange[1] !== 1
      ? formatMediaPosition({ formatPercentage, position: playbackRange[1], duration: sourceDuration })
      : 'end';

  return <Input value={t('info', { from, to })} readOnly />;
}

export default MediaRangeReadonlyInput;

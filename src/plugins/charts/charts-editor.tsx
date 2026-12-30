import React from 'react';
import { Radio } from '../../components/radio.tsx';
import { useTranslation } from 'react-i18next';
import ChartModeEditor from './chart-mode-editor.tsx';
import VotingModeEditor from './voting-mode-editor.tsx';
import { useUser } from '../../components/user-context.tsx';
import { CHART_TYPE, createDefaultVotingContent } from './charts-info.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { ChartsContent } from './charts-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import { isRoomPage } from './charts-utils.ts';

export default function ChartsEditor({ context, content, onContentChanged }: SectionEditorProps<ChartsContent>) {
  const { t } = useTranslation('musikisum/educandu-plugin-charts');
  const user = useUser();

  const handleModeChange = (newMode: ChartsContent['mode']) => {
    if (newMode === content.mode) {
      return;
    }
    if (newMode === 'voting') {
      onContentChanged(createDefaultVotingContent(user?._id));
    } else {
      onContentChanged({
        mode: 'chart',
        chartType: CHART_TYPE.bar,
        axisMin: null,
        axisMax: null,
        chartData: { labels: [], datasets: [] }
      });
    }
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('mode')} columns="editor">
          <Radio.Group
            value={content.mode}
            onChange={(e: RadioChangeEvent<ChartsContent['mode']>) => handleModeChange(e.target.value)}
          >
            <Radio.Button value="chart" disabled={content.mode === 'voting' && content.isLocked}>
              {t('modeChart')}
            </Radio.Button>
            <Radio.Button value="voting" disabled={!isRoomPage() || (content.mode === 'voting' && content.isLocked)}>
              {t('modeVoting')}
            </Radio.Button>
          </Radio.Group>
        </FormItem>
        {content.mode === 'chart' ? (
          <ChartModeEditor content={content} onContentChanged={onContentChanged} />
        ) : (
          <VotingModeEditor content={content} context={context} onContentChanged={onContentChanged} />
        )}
      </Form>
    </div>
  );
}

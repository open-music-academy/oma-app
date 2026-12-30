import { cn } from 'cn';
import React, { useEffect } from 'react';
import type { ComponentType } from 'react';
import { Alert } from '../../components/alert.tsx';
import VotingForm from './voting-form.tsx';
import { useTranslation } from 'react-i18next';
import { BEHAVIOR, COLOR_PALETTE } from './charts-info.tsx';
import Collapsible from '../../components/collapsible.tsx';
import { Bar, Line, Pie, Doughnut, Radar, PolarArea } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type {
  ChartContent,
  ChartData,
  ChartsContent,
  ColorPalette,
  VotingInput,
  VotingResults
} from './charts-info.tsx';
import { isRoomPage } from './charts-utils.ts';
import type { ChartOptions } from 'chart.js';
import type { ChartProps } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const PALETTES: Record<string, string[]> = {
  [COLOR_PALETTE.tableau]: ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc948', '#b07aa1', '#ff9da7'],
  [COLOR_PALETTE.set2]: ['#66c2a5', '#fc8d62', '#8da0cb', '#e78ac3', '#a6d854', '#ffd92f', '#e5c494', '#b3b3b3']
};

const PIE_LIKE_TYPES = new Set<string>(['pie', 'doughnut', 'polarArea']);

// The components take the data and options of any type here: buildChartJsData and buildOptions fit them to the type
const CHART_COMPONENT = {
  bar: Bar,
  barHorizontal: Bar,
  line: Line,
  pie: Pie,
  doughnut: Doughnut,
  radar: Radar,
  polarArea: PolarArea
} as Record<ChartContent['chartType'], ComponentType<Omit<ChartProps, 'type'>>>;

function buildChartJsData(
  chartData: ChartData,
  chartType: ChartContent['chartType'],
  colorPalette: ColorPalette | undefined
) {
  const colors = PALETTES[colorPalette ?? ''] ?? PALETTES[COLOR_PALETTE.tableau];
  const isPieLike = PIE_LIKE_TYPES.has(chartType);

  return {
    labels: chartData.labels,
    datasets: chartData.datasets.map((ds, i) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: isPieLike
        ? chartData.labels.map((_, j) => `${colors[j % colors.length]}cc`)
        : `${colors[i % colors.length]}cc`,
      borderColor: isPieLike ? chartData.labels.map((_, j) => colors[j % colors.length]) : colors[i % colors.length],
      borderWidth: 1
    }))
  };
}

function buildOptions(
  chartType: ChartContent['chartType'],
  axisMin: number | null | undefined,
  axisMax: number | null | undefined
): ChartOptions {
  const scaleOpts: { min?: number; max?: number } = {};
  if (typeof axisMin === 'number') {
    scaleOpts.min = axisMin;
  }
  if (typeof axisMax === 'number') {
    scaleOpts.max = axisMax;
  }
  const hasCustomScale = Object.keys(scaleOpts).length > 0;
  if (!hasCustomScale) {
    return chartType === 'barHorizontal' ? { responsive: true, indexAxis: 'y' } : { responsive: true };
  }
  switch (chartType) {
    case 'barHorizontal':
      return { responsive: true, indexAxis: 'y', scales: { x: scaleOpts } };
    case 'bar':
    case 'line':
      return { responsive: true, scales: { y: scaleOpts } };
    case 'radar':
    case 'polarArea':
      return { responsive: true, scales: { r: scaleOpts } };
    default:
      return { responsive: true };
  }
}

// Without a form for input, `data-no-input` removes the section's border for input (section-display)
export default function ChartsDisplay({
  content,
  input,
  canModifyInput,
  onInputChanged
}: SectionDisplayProps<ChartsContent, VotingInput>) {
  const { t } = useTranslation('musikisum/educandu-plugin-charts');

  useEffect(() => {
    const handleResize = () => {
      window.requestAnimationFrame(() => {
        Object.values(ChartJS.instances).forEach(c => c.resize());
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (content.mode === 'voting') {
    const voteData = input?.data?.[content.votingId];
    const hasVoteData = typeof voteData === 'object' && voteData !== null && Object.keys(voteData).length > 0;

    if (content.isLocked && content.results) {
      const results = content.results as VotingResults;
      const colors = PALETTES[content.colorPalette ?? ''] ?? PALETTES[COLOR_PALETTE.tableau];
      const multipleQuestions = content.questions.length > 1;
      const maxOptions = content.questions.reduce((acc, q) => Math.max(acc, q.options.length), 1);
      const barThickness = Math.max(20, Math.min(80, Math.floor(300 / maxOptions)));
      const behavior = content.behavior ?? BEHAVIOR.static;
      const hasTitle = !!content.title;
      const useCollapsible = hasTitle || behavior !== BEHAVIOR.static;

      const lockedContent = (
        <div className="inline-flex flex-col gap-6" style={{ width: '100%' }}>
          {content.questions.map(question => {
            const questionResults = results[question.key] || {};
            const chartData = {
              labels: question.options.map(o => o.text),
              datasets: [
                {
                  label: question.text,
                  data: question.options.map(o => questionResults[o.key] || 0),
                  backgroundColor: question.options.map((_, j) => `${colors[j % colors.length]}cc`),
                  borderColor: question.options.map((_, j) => colors[j % colors.length]),
                  borderWidth: 1,
                  barThickness
                }
              ]
            };
            return (
              <div key={question.key}>
                {multipleQuestions ? <div className="mb-[6px] font-bold">{question.text}</div> : null}
                <Bar
                  className="max-w-full"
                  data={chartData}
                  options={{
                    ...(buildOptions('bar', content.axisMin, content.axisMax) as ChartOptions<'bar'>),
                    plugins: { legend: { display: !multipleQuestions } }
                  }}
                />
              </div>
            );
          })}
        </div>
      );

      return (
        <div data-no-input>
          <div className="mx-auto my-0 phone-portrait:w-full!" style={{ width: `${content.width ?? 100}%` }}>
            {useCollapsible ? (
              <Collapsible
                blockContent
                title={content.title || null}
                isCollapsible={behavior !== BEHAVIOR.static}
                isCollapsed={behavior === BEHAVIOR.expandable}
              >
                {lockedContent}
              </Collapsible>
            ) : (
              lockedContent
            )}
          </div>
        </div>
      );
    }
    if (!isRoomPage()) {
      return (
        <div data-no-input>
          <Alert type="warning" showIcon message={t('votingNotAvailable')} />
        </div>
      );
    }

    return (
      <div
        className={cn(!canModifyInput && !hasVoteData && 'rounded-[15px] px-4 py-3 [border-left:3px_solid_#EAA58D]')}
      >
        <VotingForm content={content} input={input} canModifyInput={canModifyInput} onInputChanged={onInputChanged} />
      </div>
    );
  }

  const { behavior, chartType, axisMin, axisMax, chartData } = content;
  const hasData = chartData.labels.length > 0 && chartData.datasets.length > 0;
  const ChartComponent = CHART_COMPONENT[chartType] ?? Bar;
  const options = buildOptions(chartType, axisMin, axisMax);
  const effectiveBehavior = behavior ?? BEHAVIOR.static;
  const hasTitle = !!content.title;
  const useCollapsible = hasTitle || effectiveBehavior !== BEHAVIOR.static;

  const chartContent = hasData ? (
    <ChartComponent
      className="max-w-full"
      data={buildChartJsData(chartData, chartType, content.colorPalette)}
      options={options}
    />
  ) : (
    <div className="text-[rgba(0,0,0,0.45)] italic">{t('noData')}</div>
  );

  return (
    <div data-no-input>
      <div className="mx-auto my-0 phone-portrait:w-full!" style={{ width: `${content.width ?? 100}%` }}>
        {useCollapsible ? (
          <Collapsible
            blockContent
            title={content.title || null}
            isCollapsible={effectiveBehavior !== BEHAVIOR.static}
            isCollapsed={effectiveBehavior === BEHAVIOR.expandable}
          >
            {chartContent}
          </Collapsible>
        ) : (
          chartContent
        )}
      </div>
    </div>
  );
}

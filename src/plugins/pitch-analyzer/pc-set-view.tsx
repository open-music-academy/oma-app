import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconChevronDown, IconSearch } from '../../components/icons/icons.tsx';
import { Text } from '../../components/typography.tsx';
import { Badge } from '../../components/badge.tsx';
import { Card } from '../../components/card.tsx';
import { Collapse } from '../../components/collapse.tsx';
import { Descriptions } from '../../components/descriptions.tsx';
import { Segmented } from '../../components/segmented.tsx';
import { Tag } from '../../components/tag.tsx';
import { Input } from '../../components/input.tsx';
import { Divider } from '../../components/divider.tsx';
import type { TFunction } from 'i18next';
import type { PcSet } from './pc-set-table.ts';

function renderExpandIcon({ isActive }: { isActive?: boolean }) {
  return (
    <IconChevronDown
      style={{
        fontSize: 12,
        transform: `rotate(${isActive ? 180 : 0}deg)`,
        transition: 'transform 0.2s ease'
      }}
    />
  );
}

type ItemsMode = 'chips' | 'list';

function ChipTag({ value }: { value: string }) {
  return <Tag style={{ marginInlineEnd: 8, marginBottom: 8, borderRadius: 999 }}>{value === '' ? '∅' : value}</Tag>;
}

function SetItems({ filtered, mode }: { filtered: string[]; mode: ItemsMode }) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  if (!filtered.length) {
    return <Text type="secondary">{t('noResults')}</Text>;
  }
  if (mode === 'list') {
    return (
      <ol style={{ margin: 0, paddingInlineStart: 18 }}>
        {filtered.map((s, i) => (
          <li key={`${s || 'empty'}-${i}`} style={{ marginBottom: 6 }}>
            {s === '' ? '∅' : s}
          </li>
        ))}
      </ol>
    );
  }
  return filtered.map((s, i) => <ChipTag key={`${s || 'empty'}-${i}`} value={s} />);
}

type SetCardProps = {
  title: string;
  all: string[];
  filtered: string[];
  mode: ItemsMode;
};

function SetCard({ title, all, filtered, mode }: SetCardProps) {
  return (
    <Card
      size="small"
      style={{ borderRadius: 14 }}
      title={
        <div className="inline-flex w-full flex-wrap items-center justify-between gap-2">
          <Text strong>{title}</Text>
          <Tag>
            {filtered.length} / {all.length}
          </Tag>
        </div>
      }
    >
      <SetItems filtered={filtered} mode={mode} />
    </Card>
  );
}

type PcSetDetailsPanelProps = {
  data?: PcSet | null;
  superSets: string[];
  subSets: string[];
};

function PcSetDetailsPanel({ data = null, superSets, subSets }: PcSetDetailsPanelProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const [filter, setFilter] = useState('');
  const [mode, setMode] = useState<ItemsMode>('chips');

  const filterNorm = filter.trim().toLowerCase();
  const matches = (s: string) =>
    !filterNorm
    || String(s === '' ? '∅' : s)
      .toLowerCase()
      .includes(filterNorm);
  const superFiltered = superSets.filter(matches);
  const subFiltered = subSets.filter(matches);

  return (
    <Card style={{ borderRadius: 16 }} styles={{ body: { padding: 16 } }}>
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 3, md: 3, lg: 3 }}
        bordered
        style={{ borderRadius: 12, overflow: 'hidden' }}
      >
        <Descriptions.Item label={t('forteNameLabel')}>
          <Text>{data?.forteName || null}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t('fortePrimeFormLabel')}>
          <Text>{data?.fortePrimeForm || null}</Text>
        </Descriptions.Item>
        <Descriptions.Item label={t('rahnPrimeFormLabel')}>
          <Text>{data?.rahnPrimeForm || null}</Text>
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ marginBlock: 16 }} />

      <div className="mb-3 inline-flex w-full flex-wrap items-center justify-between gap-2">
        <Input
          allowClear
          value={filter}
          onChange={e => setFilter(e.target.value)}
          prefix={<IconSearch />}
          placeholder={t('filterPlaceholder')}
          style={{ maxWidth: 360, borderRadius: 10 }}
        />
        <Segmented
          value={mode}
          onChange={value => setMode(value as ItemsMode)}
          options={[
            { label: t('chipsLabel'), value: 'chips' },
            { label: t('listLabel'), value: 'list' }
          ]}
        />
      </div>

      <div className="inline-flex w-full flex-col gap-4">
        <SetCard title={t('superSetsLabel')} all={superSets} filtered={superFiltered} mode={mode} />
        <SetCard title={t('subSetsLabel')} all={subSets} filtered={subFiltered} mode={mode} />
      </div>
    </Card>
  );
}

function buildSummaryTitle(title: string | null, data: PcSet | null, t: TFunction) {
  if (title) {
    return title;
  }
  const parts = [];
  if (data?.forteName) {
    parts.push(data.forteName);
  }
  if (data?.fortePrimeForm) {
    parts.push(`PF [${data.fortePrimeForm}]`);
  }
  return parts.length ? parts.join(' · ') : t('setTitle');
}

type PcSetViewProps = {
  data?: PcSet | null;
  defaultOpen?: boolean;
  title?: string | null;
};

export default function PcSetView({ data = null, defaultOpen = false, title = null }: PcSetViewProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const [activeKey, setActiveKey] = useState<string[]>(defaultOpen ? ['details'] : []);

  const superSets = Array.isArray(data?.superSets) ? data.superSets : [];
  const subSets = Array.isArray(data?.subSets) ? data.subSets : [];
  const summaryTitle = buildSummaryTitle(title, data, t);

  const collapseItems = [
    {
      key: 'details',
      label: (
        <div className="inline-flex w-full flex-col gap-1.5">
          <Text strong style={{ fontSize: 16 }}>
            {summaryTitle}
          </Text>
          <div className="inline-flex gap-2 flex-wrap items-center">
            {typeof data?.cardinality === 'number' && (
              <Badge
                count={t('cardinalityLabel', { count: data.cardinality })}
                style={{ backgroundColor: '#f0f0f0', color: '#000' }}
              />
            )}
            {data?.intervalVector ? (
              <Tag>
                {t('intervalVectorLabel')} <Text>{data.intervalVector}</Text>
              </Tag>
            ) : null}
            {data?.zMate ? (
              <Tag>
                {t('zMateLabel')} <Text>{data.zMate}</Text>
              </Tag>
            ) : null}
          </div>
        </div>
      ),
      children: <PcSetDetailsPanel data={data} superSets={superSets} subSets={subSets} />
    }
  ];

  return (
    <Collapse
      defaultActiveKey={defaultOpen ? ['details'] : []}
      activeKey={activeKey}
      onChange={setActiveKey}
      expandIcon={renderExpandIcon}
      items={collapseItems}
    />
  );
}

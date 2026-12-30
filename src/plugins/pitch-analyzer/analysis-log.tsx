import { cn } from 'cn';
import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import { Text } from '../../components/typography.tsx';
import { Input } from '../../components/input.tsx';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import {
  IconTrash,
  IconDownload,
  IconGripVertical,
  IconArrowForwardUp,
  IconDeviceFloppy,
  IconUpload
} from '../../components/icons/icons.tsx';
import type { ChangeEvent } from 'react';
import type { DragAndDropItem, DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';
import type { PcSet } from './pc-set-table.ts';

type AnalysisLogEntry = {
  key: string;
  measure: string;
  comment: string;
  abcNotes: string[];
  pcSet: Partial<PcSet>;
  chordLabel: string | null;
  chordValue: string | null;
};

// The File System Access API (Chromium only), which TypeScript's DOM types lack
type SaveFilePicker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemFileHandle>;

async function downloadJson(data: unknown, fileName: string, successMessage: string) {
  const json = JSON.stringify(data, null, 2);

  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window.showSaveFilePicker as SaveFilePicker)({
        suggestedName: fileName,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(json);
      await writable.close();
      toast.success(successMessage);
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        return;
      }
    }
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
  toast.success(successMessage);
}

function moveItem<T>(arr: T[], fromIndex: number, toIndex: number) {
  const next = [...arr];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

type AnalysisLogItemProps = DragAndDropItemState & {
  item: AnalysisLogEntry;
  isSelected: boolean;
  onSelect: (item: AnalysisLogEntry) => void;
  onDelete: (key: string) => void;
};

function AnalysisLogItem({
  item,
  isSelected,
  dragHandleProps,
  isDragged,
  isOtherDragged,
  onSelect,
  onDelete
}: AnalysisLogItemProps) {
  return (
    <div
      className={cn(
        'flex cursor-pointer items-center gap-2 px-2 py-1.5 transition-[background,opacity] duration-150 ease-[ease]',
        isSelected ? 'bg-[#e6f4ff] hovered:bg-[#bae0ff]' : 'bg-white hovered:bg-[#fafafa]',
        isDragged && 'rounded-[4px] border border-[#91caff] shadow-[0_2px_8px_rgba(0,0,0,0.15)]',
        isOtherDragged && 'opacity-60'
      )}
      onClick={() => onSelect(item)}
    >
      <span
        {...dragHandleProps}
        className="flex shrink-0 active:cursor-grabbing! items-center px-1 text-[#bbb] hovered:text-[#666]"
        onClick={e => e.stopPropagation()}
      >
        <IconGripVertical aria-label="Drag" />
      </span>
      <div className="inline-flex flex-1 flex-wrap items-center gap-2">
        {item.measure ? <Text strong>{item.measure}</Text> : null}
        {item.pcSet?.forteName ? <Text code>{item.pcSet.forteName}</Text> : null}
        {item.pcSet?.fortePrimeForm ? <Text type="secondary">[{item.pcSet.fortePrimeForm}]</Text> : null}
        {item.chordLabel ? <Text>{item.chordLabel}</Text> : null}
        {item.chordValue ? <Text type="secondary">{item.chordValue}</Text> : null}
        {item.comment ? <Text type="secondary">— {item.comment}</Text> : null}
      </div>
      <span className="flex shrink-0 items-center border-l border-l-[#f0f0f0] pl-2">
        <Button
          aria-label="Delete"
          variant="ghost"
          size="icon-sm"
          onClick={e => {
            e.stopPropagation();
            onDelete(item.key);
          }}
          className="text-destructive"
        >
          <IconTrash />
        </Button>
      </span>
    </div>
  );
}

type AnalysisLogProps = {
  pcSetData?: PcSet | null;
  abcNotes: string[];
  onSelect: (notes: string[]) => void;
  chordLabel?: string | null;
  chordValue?: string | null;
};

export default function AnalysisLog({
  pcSetData = null,
  abcNotes,
  onSelect,
  chordLabel = null,
  chordValue = null
}: AnalysisLogProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const importFileRef = useRef<HTMLInputElement>(null);
  const [measure, setMeasure] = useState('');
  const [comment, setComment] = useState('');
  const [results, setResults] = useState<AnalysisLogEntry[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const handleSave = () => {
    const entry = {
      key: `entry-${Date.now()}`,
      measure,
      comment,
      abcNotes: [...abcNotes],
      pcSet: { ...pcSetData },
      chordLabel: chordLabel || null,
      chordValue: chordValue || null
    };
    setResults(prev => [...prev, entry]);
    setMeasure('');
    setComment('');
    setSelectedKey(null);
  };

  const handleUpdate = () => {
    setResults(prev =>
      prev.map(item => {
        if (item.key !== selectedKey) {
          return item;
        }
        return {
          ...item,
          measure,
          comment,
          abcNotes: [...abcNotes],
          pcSet: { ...pcSetData },
          chordLabel: chordLabel || null,
          chordValue: chordValue || null
        };
      })
    );
  };

  const handleDelete = (key: string) => {
    setResults(prev => {
      const next = prev.filter(item => item.key !== key);
      if (selectedKey === key) {
        setSelectedKey(null);
        setMeasure('');
        setComment('');
      }
      return next;
    });
  };

  const handleSelect = (item: AnalysisLogEntry) => {
    setSelectedKey(item.key);
    setMeasure(item.measure);
    setComment(item.comment);
    onSelect(item.abcNotes);
  };

  const handleImportClick = () => {
    importFileRef.current?.click();
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        const withKeys = parsed.map(
          (item: Partial<AnalysisLogEntry>, i) =>
            ({
              key: item.key || `entry-${Date.now()}-${i}`,
              ...item
            }) as AnalysisLogEntry
        );
        setResults(withKeys);
        setSelectedKey(null);
      }
    } catch {
      toast.error(t('importErrorMessage'));
    }
    target.value = '';
  };

  const dragAndDropItems: DragAndDropItem[] = results.map(item => ({
    key: item.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) => (
      <AnalysisLogItem
        item={item}
        isSelected={item.key === selectedKey}
        dragHandleProps={dragHandleProps}
        isDragged={isDragged}
        isOtherDragged={isOtherDragged}
        onSelect={handleSelect}
        onDelete={handleDelete}
      />
    )
  }));

  const isSaveDisabled = abcNotes.length === 0;
  const isUpdateDisabled = abcNotes.length === 0 || selectedKey === null;

  return (
    <div className="flex flex-col gap-2">
      <div className="inline-flex gap-2 flex-wrap items-center">
        <Input
          value={measure}
          onChange={e => setMeasure(e.target.value)}
          placeholder={t('measurePlaceholder')}
          className="w-40"
        />
        <Input
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={t('commentPlaceholder')}
          className="w-[260px]"
        />
        <Button variant="outline" disabled={isSaveDisabled} onClick={handleSave}>
          <IconDeviceFloppy />
          {t('saveResultLabel')}
        </Button>
        <Button variant="outline" disabled={isUpdateDisabled} onClick={handleUpdate}>
          <IconArrowForwardUp />
          {t('updateResultLabel')}
        </Button>
      </div>

      {results.length > 0 && (
        <div className="flex flex-col">
          <div className="overflow-hidden rounded-[4px] border border-[#d9d9d9]">
            <DragAndDropContainer
              droppableId="analysis-log"
              items={dragAndDropItems}
              onItemMove={(from, to) => setResults(prev => moveItem(prev, from, to))}
            />
          </div>
          <div className="mt-2 inline-flex items-center gap-2">
            <Button variant="outline" onClick={() => downloadJson(results, 'analyse.json', t('saveSuccessMessage'))}>
              <IconDownload />
              {t('downloadAnalysisLabel')}
            </Button>
            <Button variant="outline" onClick={handleImportClick}>
              <IconUpload />
              {t('importAnalysisLabel')}
            </Button>
          </div>
        </div>
      )}

      {results.length === 0 && (
        <Button variant="outline" onClick={handleImportClick}>
          <IconUpload />
          {t('importAnalysisLabel')}
        </Button>
      )}

      <input ref={importFileRef} type="file" accept=".json" className="hidden" onChange={handleImportFile} />
    </div>
  );
}

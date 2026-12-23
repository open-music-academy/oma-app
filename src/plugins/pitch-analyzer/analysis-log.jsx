import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import { Text } from '../../components/typography.tsx';
import { Input } from '../../components/input.tsx';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.jsx';
import {
  IconTrash,
  IconDownload,
  IconGripVertical,
  IconArrowForwardUp,
  IconDeviceFloppy,
  IconUpload
} from '../../components/icons/icons.tsx';

async function downloadJson(data, fileName, successMessage) {
  const json = JSON.stringify(data, null, 2);

  if ('showSaveFilePicker' in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(json);
      await writable.close();
      toast.success(successMessage);
      return;
    } catch (e) {
      if (e.name === 'AbortError') {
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

function moveItem(arr, fromIndex, toIndex) {
  const next = [...arr];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

function AnalysisLogItem({ item, isSelected, dragHandleProps, isDragged, isOtherDragged, onSelect, onDelete }) {
  return (
    <div
      className={[
        'EP_Educandu_PitchAnalyzer_Display-analysisLogItem',
        isSelected ? 'EP_Educandu_PitchAnalyzer_Display-analysisLogItem--selected' : '',
        isDragged ? 'is-dragged' : '',
        isOtherDragged ? 'is-other-dragged' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onSelect(item)}
    >
      <span
        {...dragHandleProps}
        className="EP_Educandu_PitchAnalyzer_Display-analysisLogItemHandle flex shrink-0 items-center px-1 text-[#bbb] hovered:text-[#666]"
        onClick={e => e.stopPropagation()}
      >
        <IconGripVertical aria-label="holder" />
      </span>
      <div className="inline-flex gap-2 flex-wrap items-center" style={{ flex: 1 }}>
        {item.measure ? <Text strong>{item.measure}</Text> : null}
        {item.pcSet?.forteName ? <Text code>{item.pcSet.forteName}</Text> : null}
        {item.pcSet?.fortePrimeForm ? <Text type="secondary">[{item.pcSet.fortePrimeForm}]</Text> : null}
        {item.chordLabel ? <Text>{item.chordLabel}</Text> : null}
        {item.chordValue ? <Text type="secondary">{item.chordValue}</Text> : null}
        {item.comment ? <Text type="secondary">— {item.comment}</Text> : null}
      </div>
      <span className="EP_Educandu_PitchAnalyzer_Display-analysisLogItemActions flex shrink-0 items-center border-l border-l-[#f0f0f0] pl-2">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={e => {
            e.stopPropagation();
            onDelete(item.key);
          }}
          className="text-destructive"
        >
          <IconTrash aria-label="delete" />
        </Button>
      </span>
    </div>
  );
}

AnalysisLogItem.propTypes = {
  item: PropTypes.shape({
    key: PropTypes.string.isRequired,
    measure: PropTypes.string,
    comment: PropTypes.string,
    chordLabel: PropTypes.string,
    chordValue: PropTypes.string,
    pcSet: PropTypes.shape({
      forteName: PropTypes.string,
      fortePrimeForm: PropTypes.string
    })
  }).isRequired,
  isSelected: PropTypes.bool.isRequired,
  dragHandleProps: PropTypes.object.isRequired,
  isDragged: PropTypes.bool.isRequired,
  isOtherDragged: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired
};

export default function AnalysisLog({ pcSetData = null, abcNotes, onSelect, chordLabel = null, chordValue = null }) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const importFileRef = useRef(null);
  const [measure, setMeasure] = useState('');
  const [comment, setComment] = useState('');
  const [results, setResults] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);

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

  const handleDelete = key => {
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

  const handleSelect = item => {
    setSelectedKey(item.key);
    setMeasure(item.measure);
    setComment(item.comment);
    onSelect(item.abcNotes);
  };

  const handleImportClick = () => {
    importFileRef.current?.click();
  };

  const handleImportFile = async event => {
    const { target } = event;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        const withKeys = parsed.map((item, i) => ({
          key: item.key || `entry-${Date.now()}-${i}`,
          ...item
        }));
        setResults(withKeys);
        setSelectedKey(null);
      }
    } catch {
      toast.error(t('importErrorMessage'));
    }
    target.value = '';
  };

  const dragAndDropItems = results.map(item => ({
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
    <div className="EP_Educandu_PitchAnalyzer_Display-analysisLog flex flex-col gap-2">
      <div className="inline-flex gap-2 flex-wrap items-center">
        <Input
          value={measure}
          onChange={e => setMeasure(e.target.value)}
          placeholder={t('measurePlaceholder')}
          style={{ width: 160 }}
        />
        <Input
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={t('commentPlaceholder')}
          style={{ width: 260 }}
        />
        <Button variant="outline" disabled={isSaveDisabled} onClick={handleSave}>
          <IconDeviceFloppy aria-label="save" />
          {t('saveResultLabel')}
        </Button>
        <Button variant="outline" disabled={isUpdateDisabled} onClick={handleUpdate}>
          <IconArrowForwardUp aria-label="redo" />
          {t('updateResultLabel')}
        </Button>
      </div>

      {results.length > 0 && (
        <div className="EP_Educandu_PitchAnalyzer_Display-analysisLogResults flex flex-col">
          <div className="EP_Educandu_PitchAnalyzer_Display-analysisLogList overflow-hidden rounded-[4px] border border-[#d9d9d9]">
            <DragAndDropContainer
              droppableId="analysis-log"
              items={dragAndDropItems}
              onItemMove={(from, to) => setResults(prev => moveItem(prev, from, to))}
            />
          </div>
          <div className="inline-flex gap-2 items-center" style={{ marginTop: 8 }}>
            <Button variant="outline" onClick={() => downloadJson(results, 'analyse.json', t('saveSuccessMessage'))}>
              <IconDownload aria-label="download" />
              {t('downloadAnalysisLabel')}
            </Button>
            <Button variant="outline" onClick={handleImportClick}>
              <IconUpload aria-label="upload" />
              {t('importAnalysisLabel')}
            </Button>
          </div>
        </div>
      )}

      {results.length === 0 && (
        <Button variant="outline" onClick={handleImportClick}>
          <IconUpload aria-label="upload" />
          {t('importAnalysisLabel')}
        </Button>
      )}

      <input ref={importFileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportFile} />
    </div>
  );
}

AnalysisLog.propTypes = {
  pcSetData: PropTypes.shape({
    rahnPrimeForm: PropTypes.string,
    fortePrimeForm: PropTypes.string,
    intervalVector: PropTypes.string,
    forteName: PropTypes.string,
    cardinality: PropTypes.number,
    zMate: PropTypes.string,
    superSets: PropTypes.arrayOf(PropTypes.string),
    subSets: PropTypes.arrayOf(PropTypes.string)
  }),
  abcNotes: PropTypes.arrayOf(PropTypes.string).isRequired,
  onSelect: PropTypes.func.isRequired,
  chordLabel: PropTypes.string,
  chordValue: PropTypes.string
};

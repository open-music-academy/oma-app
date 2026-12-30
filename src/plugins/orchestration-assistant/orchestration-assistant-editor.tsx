import { nanoid } from 'nanoid';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import EditName from './components/edit-name.tsx';
import EditColor from './components/edit-color.tsx';
import ToneSlider from './components/tone-slider.tsx';
import updateValidation from './update-validation.ts';
import BeforeAfter from './components/before-after.tsx';
import EditSplitter from './components/edit-splitter.tsx';
import Info from '../../components/info.tsx';
import SelectDialog from './components/select-dialog.tsx';
import React, { useRef, useState, useEffect } from 'react';
import EditSetSelect from './components/edit-set-select.tsx';
import instrumentsProvider from './instruments-provider.ts';
import InstrumentEntry from './components/instrument-entry.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import EditRangeSliders from './components/edit-range-sliders.tsx';
import InstrumentMarkdownEditor from './components/instrument-markdown-editor.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { IconPlus, IconList, IconMinus } from '../../components/icons/icons.tsx';
import DeleteCustomInstrumentButton from './components/delete-custom-instrument-button.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { swapItemsAt, removeItemAt, moveItem } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { OrchestrationAssistantContent } from './orchestration-assistant-info.tsx';
import type { DragAndDropItem } from '../../components/drag-and-drop-container.tsx';
import type { Instrument } from './orchestration-assistant-types.ts';

export default function OrchestrationAssistantEditor({
  content,
  onContentChanged
}: SectionEditorProps<OrchestrationAssistantContent>) {
  const { width, instrumentsSelection, customInstrumentsCache } = updateValidation.checkContentAfterUpdate(content);
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');
  const updateContent = (newContentValues: Partial<OrchestrationAssistantContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const [modalSelections, setModalSelections] = useState(instrumentsSelection.map(i => i.id));
  useEffect(() => {
    setModalSelections(instrumentsSelection.map(i => i.id));
  }, [instrumentsSelection]);

  const [selectedInstrument, setSelectedInstrument] = useState('');
  const [selectedInstrumentClass, setSelectedInstrumentClass] = useState('');
  const [showInstrumentEditor, setShowInstrumentEditor] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Drag & Drop
  const droppableIdRef = useRef(nanoid(10));
  const handleItemMove = (fromIndex: number, toIndex: number) => {
    const newSelection: Instrument[] = moveItem(instrumentsSelection, fromIndex, toIndex);
    updateContent({ instrumentsSelection: newSelection });
    setModalSelections(newSelection.map(i => i.id));
  };
  const handleMoveItemUp = (index: number) => {
    const newSelection: Instrument[] = swapItemsAt(instrumentsSelection, index, index - 1);
    updateContent({ instrumentsSelection: newSelection });
    setModalSelections(newSelection.map(i => i.id));
  };
  const handleMoveItemDown = (index: number) => {
    const newSelection: Instrument[] = swapItemsAt(instrumentsSelection, index, index + 1);
    updateContent({ instrumentsSelection: newSelection });
    setModalSelections(newSelection.map(i => i.id));
  };

  // Reset & Sync
  const resetInstrumentSelectionInSplitter = () => {
    setSelectedInstrument('');
    setShowInstrumentEditor(false);
    setSelectedInstrumentClass('');
  };
  // Delete item from instrumentSelection and update modalselection
  const handleDeleteItem = (index: number) => {
    if (index < 0 || index >= instrumentsSelection.length) {
      return;
    }
    const id = instrumentsSelection[index]?.id;
    const newSelection: Instrument[] = removeItemAt(instrumentsSelection, index);
    if (id) {
      setModalSelections(prev => {
        const pos = prev.indexOf(id);
        if (pos === -1) {
          return newSelection.map(i => i.id);
        }
        const next = prev.slice();
        next.splice(pos, 1);
        return next;
      });
    } else {
      setModalSelections(newSelection.map(i => i.id));
    }
    if (selectedInstrument === id) {
      resetInstrumentSelectionInSplitter();
    } else {
      setShowInstrumentEditor(false);
    }
    updateContent({ instrumentsSelection: newSelection });
  };

  // save instrument properties
  const saveInstrument = (instrument: Instrument) => {
    const payload: Partial<OrchestrationAssistantContent> = {
      instrumentsSelection: instrumentsSelection.map(item => (item.id === instrument.id ? instrument : item))
    };
    if (instrument.id.startsWith('custom')) {
      payload.customInstrumentsCache = customInstrumentsCache.some(item => item.id === instrument.id)
        ? customInstrumentsCache.map(item => (item.id === instrument.id ? instrument : item))
        : [...customInstrumentsCache, instrument];
    }
    updateContent(payload);
  };

  // Open the settings of an instrument, or close them if they are open
  const handleInstrumentNameClick = (id: string) => {
    if (id === selectedInstrument) {
      resetInstrumentSelectionInSplitter();
      return;
    }
    setSelectedInstrumentClass(id);
    setSelectedInstrument(id);
    setShowInstrumentEditor(true);
  };

  // Helper function for tutti and tacet buttons
  const applySelection = (ids: string[]) => {
    const uniqueIds = Array.from(new Set(ids)).filter(Boolean);
    const resolved = uniqueIds
      .map(id => {
        // 1. from current instrument selection
        const fromSel = instrumentsSelection.find(it => it.id === id);
        if (fromSel) {
          return cloneDeep(fromSel);
        }
        // 2) from provider defaults
        const fromDefault = instrumentsProvider.loadInstrumentsFromIds([id]);
        if (fromDefault.length && fromDefault[0]) {
          return fromDefault[0];
        }
        // 3) from custom cache
        return customInstrumentsCache.find(ci => ci.id === id) || null;
      })
      .filter(instrument => instrument !== null);
    const next = instrumentsProvider.uniqueById(resolved);
    updateContent({ instrumentsSelection: next });
    setModalSelections(next.map(i => i.id));
  };

  // Set tutti instruments from instrument provider (default)
  const handleSetTuttiClick = () => {
    resetInstrumentSelectionInSplitter();
    const tutti = instrumentsProvider.loadInstrumentsFromNames(['tutti']);
    applySelection(tutti.map(item => item.id));
  };

  const handleSetTactetClick = () => {
    resetInstrumentSelectionInSplitter();
    applySelection([]);
  };

  const handleInstrumentSetSelect = (set: string[]) => {
    setSelectedInstrument('');
    applySelection(set);
  };

  // Add new custom instruments in instrumentsSelection and customInstrumentsCache
  const handleNewCustomInstrumentClick = () => {
    const customInstrument = instrumentsProvider.getDefaultInstrument(null, t('newInstrument'));
    const list = [...instrumentsSelection, customInstrument];
    const customList = [...customInstrumentsCache, customInstrument];
    updateContent({ instrumentsSelection: list, customInstrumentsCache: customList });
    setModalSelections(list.map(i => i.id));
    setSelectedInstrument(customInstrument.id);
    setSelectedInstrumentClass(customInstrument.id);
    setShowInstrumentEditor(true);
  };
  // Delete custom instruments from instrumentsSelection and customInstrumentsCache
  const handleCustomInstrumentDelete = (instrument: Instrument) => {
    const customList = customInstrumentsCache.filter(item => item.id !== instrument.id);
    const list = instrumentsSelection.filter(item => item.id !== instrument.id);
    updateContent({ instrumentsSelection: list, customInstrumentsCache: customList });
    setModalSelections(list.map(i => i.id));
    resetInstrumentSelectionInSplitter();
  };

  // Modal dialog for instrument selection
  const handleModalOk = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setOpen(false);
    }, 300);
  };

  const handleModalSelectionsChange = (nextIds: string[]) => {
    applySelection(Array.from(new Set(nextIds)));
  };

  // Plugin width
  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  const instrumentToEdit = instrumentsSelection.find(item => item.id === selectedInstrument);

  // List with instrument entries (left plugin side)
  const dragAndDropItems: DragAndDropItem[] = instrumentsSelection.map((instrument, index, arr) => ({
    key: instrument.id,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) => (
      <InstrumentEntry
        index={index}
        isDragged={isDragged}
        isOtherDragged={isOtherDragged}
        dragHandleProps={dragHandleProps}
        itemsCount={arr.length}
        instrument={instrument}
        isSelected={instrument.id === selectedInstrumentClass}
        onMoveUp={handleMoveItemUp}
        onMoveDown={handleMoveItemDown}
        onDelete={handleDeleteItem}
        onNameClick={() => handleInstrumentNameClick(instrument.id)}
      />
    )
  }));
  const dragAndDropContainer = (
    <div className="box-border w-full min-w-0 flex-1 p-4 [@media(max-width:860px)]:flex-none">
      <DragAndDropContainer droppableId={droppableIdRef.current} items={dragAndDropItems} onItemMove={handleItemMove} />
    </div>
  );

  // Property section (right plugin side)
  const propContainer = (
    <div className="box-border min-w-0 flex-[2] p-4 [@media(max-width:860px)]:w-full [@media(max-width:860px)]:flex-none">
      <div className="mb-9 flex gap-1.5 [@media(max-width:860px)]:flex-col">
        <div className="ml-3">
          <Info tooltip={t('selectionInfo')} />
        </div>
        <Button onClick={() => setOpen(true)}>
          <IconList />
          {t('addButton')}
        </Button>
        <Button onClick={handleSetTuttiClick}>
          <IconPlus />
          {t('tuttiButton')}
        </Button>
        <Button onClick={handleSetTactetClick}>
          <IconMinus />
          {t('tacetButton')}
        </Button>
        <EditSetSelect modalSelections={modalSelections} onSelect={handleInstrumentSetSelect} />
        <Button className="ml-auto [@media(max-width:860px)]:ml-0" onClick={handleNewCustomInstrumentClick}>
          <IconPlus />
          {t('newInstrumentButton')}
        </Button>
      </div>
      {showInstrumentEditor && selectedInstrument ? (
        <React.Fragment>
          <div className="ml-[20.5px] flex items-center justify-start gap-9 border-t border-t-[gray] pt-9 [@media(max-width:860px)]:flex-col [@media(max-width:860px)]:items-start">
            <EditName instrument={instrumentToEdit} onInstrumentChange={saveInstrument} />
            <EditColor instrument={instrumentToEdit} onInstrumentChange={saveInstrument} />
            <BeforeAfter instrument={instrumentToEdit} onInstrumentChange={saveInstrument} />
            {selectedInstrument.startsWith('custom') ? (
              <DeleteCustomInstrumentButton instrument={instrumentToEdit} onDelete={handleCustomInstrumentDelete} />
            ) : null}
          </div>
          <div className="mx-0 my-9">
            <EditRangeSliders instrument={instrumentToEdit} onInstrumentChange={saveInstrument} />
          </div>
          <InstrumentMarkdownEditor
            instrument={instrumentToEdit}
            onInstrumentChange={saveInstrument}
            language={t('language') as 'de' | 'en'}
          />
        </React.Fragment>
      ) : null}
    </div>
  );

  return (
    <div>
      <div className="box-border w-full max-w-full">
        <div className="mb-8 flex h-full w-full flex-row overflow-hidden border-b border-b-[#bfbfbf] pb-4 [@media(max-width:860px)]:flex-col">
          <EditSplitter panelA={dragAndDropContainer} panelB={propContainer} />
        </div>
        <Form labelAlign="left">
          <FormItem label={<Info tooltip={t('rangeTt')}>{t('range')}</Info>} columns="editor">
            <ToneSlider content={content} updateContent={updateContent} />
          </FormItem>
          <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
            <ObjectWidthSlider value={width} onChange={handleWidthChange} />
          </FormItem>
        </Form>
      </div>

      <SelectDialog
        open={open}
        loading={loading}
        onOk={handleModalOk}
        onCancel={() => setOpen(false)}
        modalSelections={modalSelections}
        instrumentsSelection={instrumentsSelection}
        customInstrumentsCache={customInstrumentsCache}
        onSelectionsChange={handleModalSelectionsChange}
      />
    </div>
  );
}

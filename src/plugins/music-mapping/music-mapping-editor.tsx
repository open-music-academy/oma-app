import React, { useRef, useId, useEffect, useState } from 'react';
import ItemPanel from '../../components/item-panel.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import MusicMappingInfo from './music-mapping-info.tsx';
import { Radio } from '../../components/radio.tsx';
import { Input } from '../../components/input.tsx';
import { Select } from '../../components/select.tsx';
import { Checkbox } from '../../components/checkbox.tsx';
import { Alert } from '../../components/alert.tsx';
import { Button } from '../../components/ui/button.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import UrlInput from '../../components/url-input.tsx';
import AbcInput from '../../components/abc-input.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { useService } from '../../components/container-context.js';
import { SOURCE_TYPE } from '../../domain/constants.js';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.tsx';
import { swapItemsAt, removeItemAt, ensureIsExcluded, moveItem } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MusicMappingContent, MusicMappingElement } from './music-mapping-info.tsx';
import type { ChangeEvent } from 'react';
import type { MediaRange } from '../../components/media-player/media-range-selector.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { DragAndDropItem, DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';

function isExternalUrl(url: string) {
  return !!url && !url.startsWith('cdn:') && !url.startsWith('https://cdn.');
}

function createCopyrightForSource({
  oldSourceUrl,
  oldCopyrightNotice,
  sourceUrl
}: {
  oldSourceUrl: string;
  oldCopyrightNotice: string;
  sourceUrl: string;
}) {
  if (oldSourceUrl === sourceUrl) {
    return oldCopyrightNotice;
  }
  if (!sourceUrl) {
    return '';
  }
  if (isExternalUrl(sourceUrl)) {
    return `Externer [Link](${sourceUrl})`;
  }
  return oldCopyrightNotice || '';
}

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function MusicMappingEditor({ content, onContentChanged }: SectionEditorProps<MusicMappingContent>) {
  const { t } = useTranslation('benewagner/educandu-plugin-music-mapping');

  // defensiv: content kann fehlen
  const { elements = [], answers = [] } = content ?? {};

  const droppableIdRef = useRef(useId());
  const musicMappingInfo = useService(MusicMappingInfo);
  const [newlyAddedKey, setNewlyAddedKey] = useState(elements.length === 1 ? elements[0].key : null);

  // Einmalige Normalisierung: Falls alte Inhalte Labels in question.answers hatten,
  // versuchen wir, diese auf Keys zu mappen.
  const didNormalizeRef = useRef(false);
  useEffect(() => {
    if (didNormalizeRef.current) {
      return;
    }

    const labelToKey = new Map((answers ?? []).map(([k, lbl]) => [lbl, k]));
    let changed = false;

    const normalized = (elements ?? []).map(el => {
      if (el?.type !== 'question') {
        return el;
      }
      const raw = el.answers ?? [];
      const mapped = raw.map(x => {
        // Wenn x bereits ein bekannter Key ist, so lassen; sonst über Label->Key map
        if ((answers ?? []).some(a => a?.[0] === x)) {
          return x;
        }
        return labelToKey.get(x) ?? x;
      });
      if (JSON.stringify(mapped) !== JSON.stringify(raw)) {
        changed = true;
        return { ...el, answers: mapped };
      }
      return el;
    });

    // Initiale Fragen ohne Label mit Standardnamen versehen
    let questionIndex = 0;
    const withLabels = normalized.map(el => {
      if (el.type === 'question') {
        questionIndex += 1;
        if (!el.label) {
          changed = true;
          return { ...el, label: `${t('question')} ${questionIndex}` };
        }
      }
      return el;
    });

    if (changed) {
      onContentChanged({ ...content, elements: withLabels });
    }
    didNormalizeRef.current = true;
  }, [content, elements, answers, onContentChanged, t]);

  const changeContent = (newContentValues: Partial<MusicMappingContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  // Element-Typ umschalten (question/answer)
  const handleElementTypeChanged = (
    event: RadioChangeEvent<MusicMappingElement['type']>,
    index: number,
    elem: MusicMappingElement
  ) => {
    const value = event.target.value;
    const newElements = cloneDeep(elements);
    let newAnswers = [...(answers ?? [])];

    const oldType = newElements[index].type;
    newElements[index].type = value;

    // Auto-rename if label matches old auto-generated pattern
    const oldLabel = newElements[index].label ?? '';
    const oldPrefix = oldType === 'question' ? t('question') : t('answer');
    if (!oldLabel || /^\s*$/.test(oldLabel) || new RegExp(`^${oldPrefix} \\d+$`).test(oldLabel)) {
      const newPrefix = value === 'question' ? t('question') : t('answer');
      const countOfNewType = newElements.filter((el, i) => i !== index && el.type === value).length;
      newElements[index].label = `${newPrefix} ${countOfNewType + 1}`;
    }

    if (value === 'question') {
      // Wenn es vorher eine answer war: Mapping-Eintrag entfernen
      newAnswers = newAnswers.filter(a => a?.[0] !== elem.key);
    } else {
      // Wird zu answer: Mapping [key, label] erzeugen (falls noch nicht vorhanden)
      const exists = newAnswers.some(a => a?.[0] === elem.key);
      if (!exists) {
        newAnswers.push([elem.key, newElements[index].label ?? '']);
      }
    }

    changeContent({ elements: newElements, answers: newAnswers });
  };

  // Karten-Content-Typ (text/image/audio/video/abc)
  const handleCardTypeChanged = (event: RadioChangeEvent<MusicMappingElement['cardType']>, index: number) => {
    const value = event.target.value;
    const newElements = cloneDeep(elements);
    newElements[index].cardType = value;
    if (value === 'text') {
      newElements[index].copyrightNotice = '';
      newElements[index].sourceUrl = '';
      newElements[index].abcCode = '';
      newElements[index].playMidi = false;
      newElements[index].playbackRange = [0, 1];
    } else if (value === 'abc') {
      newElements[index].sourceUrl = '';
      newElements[index].abcCode ||= '';
      newElements[index].playMidi ||= false;
      newElements[index].playbackRange = [0, 1];
    } else {
      newElements[index].abcCode = '';
      newElements[index].playMidi = false;
    }
    changeContent({ elements: newElements });
  };

  // Neues Element hinzufügen
  const handleAddButtonClick = () => {
    const newElements = cloneDeep(elements);
    const newElement = musicMappingInfo.getDefaultElement();
    const questionCount = newElements.filter(el => el.type === 'question').length;
    newElement.label = `${t('question')} ${questionCount + 1}`;
    newElements.push(newElement);
    setNewlyAddedKey(newElement.key);
    changeContent({ elements: newElements });
  };

  // Element löschen
  const handleDeleteElement = (index: number, elem: MusicMappingElement) => {
    // 1) Element aus der Liste entfernen
    const newElements = removeItemAt(elements, index).map((el: MusicMappingElement) => {
      // Wenn ein Frage-Element gelöscht wird: nichts zu tun für andere
      // Wenn eine Antwort gelöscht wird: alle Fragen, die diesen Antwort-Key referenzieren, bereinigen
      if (el.type === 'question') {
        const old = el.answers ?? [];
        const filtered = old.filter(ansKey => ansKey !== elem.key);
        if (filtered.length !== old.length) {
          return { ...el, answers: filtered };
        }
      }
      return el;
    });

    // 2) Mapping-Eintrag entfernen, wenn das gelöschte Element eine Antwort war
    const newAnswers = (answers ?? []).filter(answer => answer?.[0] !== elem.key);

    changeContent({ elements: newElements, answers: newAnswers });
  };

  // Reihenfolge ändern (Up/Down oder Drag)
  const handleMoveElementUp = (index: number) => {
    const newElements = swapItemsAt(elements, index, index - 1);
    changeContent({ elements: newElements });
  };

  const handleMoveElementDown = (index: number) => {
    const newElements = swapItemsAt(elements, index, index + 1);
    changeContent({ elements: newElements });
  };

  const handleMoveElement = (fromIndex: number, toIndex: number) => {
    changeContent({ elements: moveItem(elements, fromIndex, toIndex) });
  };

  // Text für Text-Karte
  const handleTextChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].text = event.target.value;
    changeContent({ elements: newElements });
  };

  // Medien-URL ändern
  const handleSourceUrlChange = (value: string, elem: MusicMappingElement, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index] = {
      ...elem,
      sourceUrl: value,
      playbackRange: [0, 1],
      copyrightNotice: createCopyrightForSource({
        oldSourceUrl: elem.sourceUrl,
        oldCopyrightNotice: elem.copyrightNotice,
        sourceUrl: value
      })
    };
    changeContent({ elements: newElements });
  };

  // Images don't support YouTube, but audio/video do
  const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);
  const allowedMediaSourceTypes = Object.values(SOURCE_TYPE);

  // Label-Änderung eines Elements
  const onLabelChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    index: number,
    elem: MusicMappingElement
  ) => {
    const value = event.target.value;

    const newElements = cloneDeep(elements);
    newElements[index].label = value;

    let newAnswers = [...(answers ?? [])];
    if (elem.type === 'answer') {
      // Mapping-Eintrag [key, label] aktualisieren
      newAnswers = newAnswers.map(answer => (answer?.[0] === elem.key ? [answer[0], value] : answer));
    }

    changeContent({ elements: newElements, answers: newAnswers });
  };

  // Abspielbereich ändern
  const handlePlaybackRangeChange = (range: number[], index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].playbackRange = range;
    changeContent({ elements: newElements });
  };

  // Copyright Notice (Markdown) ändern
  const handleCopyrightNoticeChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].copyrightNotice = event.target.value;
    changeContent({ elements: newElements });
  };

  // ABC Code ändern
  const handleAbcCodeChange = (event: { target: { value: string } }, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].abcCode = event.target.value;
    changeContent({ elements: newElements });
  };

  // Play MIDI ändern
  const handlePlayMidiChange = (event: { target: { checked: boolean } }, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].playMidi = event.target.checked;
    changeContent({ elements: newElements });
  };

  // Antworten der Frage ändern (hier werden Antwort-KEYS gespeichert)
  const handleAnswerChanged = (values: string[] | undefined, index: number) => {
    const newElements = cloneDeep(elements);
    newElements[index].answers = values ?? [];
    changeContent({ elements: newElements });
  };

  // UI-Subkomponenten
  const renderCopyrightNoticeInput = (value: string, index: number) => (
    <FormItem label={t('common:copyrightNotice')} columns="editor">
      <MarkdownInput value={value} onChange={e => handleCopyrightNoticeChange(e, index)} />
    </FormItem>
  );

  const renderAnswerDropdown = (index: number) => (
    <FormItem label={t('answers')} columns="editor">
      <Select
        mode="multiple"
        allowClear
        value={elements[index].answers ?? []}
        onChange={vals => handleAnswerChanged(vals as string[] | undefined, index)}
        placeholder={t('selectAnswers')}
      >
        {(answers ?? []).map(answer => (
          <Select.Option key={answer[0]} value={answer[0]}>
            {answer[1]}
          </Select.Option>
        ))}
      </Select>
    </FormItem>
  );

  // The element's type and name, and the names of the answers or questions it is assigned to
  const renderItemHeader = (elem: MusicMappingElement, assignedNames: string[]) => (
    <div style={{ display: 'flex', alignItems: 'center', marginLeft: '0.5rem', height: '32px', gap: '0.5rem' }}>
      <span>
        <strong>{t(elem.type)}:</strong> {elem.label || '—'}
      </span>
      <span style={{ color: '#666' }}>
        | <strong>{t(elem.type === 'question' ? 'answers' : 'questions')}:</strong> {assignedNames.join(', ') || '—'}
      </span>
    </div>
  );

  const renderElementItemPanel = ({
    elem,
    index,
    dragHandleProps,
    isDragged,
    isOtherDragged
  }: { elem: MusicMappingElement; index: number } & DragAndDropItemState) => {
    // Get answer names for questions
    const answerKeyToLabel = new Map((answers ?? []).map(([k, lbl]) => [k, lbl]));
    const answerNames = (elem.answers ?? []).map(key => answerKeyToLabel.get(key) || key).filter(Boolean);

    // Get question names for answers (find all questions that reference this answer)
    const questionNames = elements
      .filter(el => el.type === 'question' && (el.answers ?? []).includes(elem.key))
      .map(el => el.label || el.key)
      .filter(Boolean);

    return (
      <ItemPanel
        index={index}
        key={elem.key}
        itemsCount={elements.length}
        isDragged={isDragged}
        isOtherDragged={isOtherDragged}
        dragHandleProps={dragHandleProps}
        header={elem.label}
        headerContent={renderItemHeader(elem, elem.type === 'question' ? answerNames : questionNames)}
        defaultExpanded={elem.key === newlyAddedKey}
        onMoveUp={handleMoveElementUp}
        onMoveDown={handleMoveElementDown}
        onDelete={i => handleDeleteElement(i, elem)}
      >
        <FormItem label={t('elementType')} columns="editor">
          <RadioGroup
            value={elem.type}
            onChange={(event: RadioChangeEvent<MusicMappingElement['type']>) =>
              handleElementTypeChanged(event, index, elem)
            }
          >
            <RadioButton value="question">{t('question')}</RadioButton>
            <RadioButton value="answer">{t('answer')}</RadioButton>
          </RadioGroup>
        </FormItem>

        <FormItem label={t('cardName')} columns="editor">
          <Input value={elem.label} onChange={e => onLabelChange(e, index, elem)} />
        </FormItem>

        <FormItem label={t('cardType')} columns="editor">
          <RadioGroup
            value={elem.cardType}
            onChange={(event: RadioChangeEvent<MusicMappingElement['cardType']>) => handleCardTypeChanged(event, index)}
          >
            <RadioButton value="text">{t('text')}</RadioButton>
            <RadioButton value="image">{t('image')}</RadioButton>
            <RadioButton value="audio">{t('audio')}</RadioButton>
            <RadioButton value="video">{t('video')}</RadioButton>
            <RadioButton value="abc">{t('abc')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {['image', 'audio', 'video'].includes(elem.cardType) && (
          <FormItem label={t('URL')} columns="editor">
            <UrlInput
              value={elem.sourceUrl}
              allowedSourceTypes={elem.cardType === 'image' ? allowedImageSourceTypes : allowedMediaSourceTypes}
              onChange={value => handleSourceUrlChange(value, elem, index)}
            />
          </FormItem>
        )}

        {['audio', 'video'].includes(elem.cardType) && !!elem.sourceUrl && (
          <FormItem label={t('common:playbackRange')} columns="editor">
            <div className={inputAndButtonClassName}>
              <MediaRangeReadonlyInput sourceUrl={elem.sourceUrl} playbackRange={elem.playbackRange || [0, 1]} />
              <MediaRangeSelector
                sourceUrl={elem.sourceUrl}
                range={(elem.playbackRange as MediaRange | undefined) || [0, 1]}
                onRangeChange={range => handlePlaybackRangeChange(range, index)}
              />
            </div>
          </FormItem>
        )}

        {elem.cardType === 'text' && (
          <FormItem label={t('text')} columns="editor">
            <Input value={elem.text} onChange={e => handleTextChanged(e, index)} />
          </FormItem>
        )}

        {elem.cardType === 'abc' && (
          <FormItem label={t('abcCode')} columns="editor">
            <AbcInput value={elem.abcCode} onChange={e => handleAbcCodeChange(e, index)} debounced />
          </FormItem>
        )}

        {elem.cardType === 'abc' && (
          <FormItem columns="editor" label={t('playMidi')}>
            <Checkbox checked={elem.playMidi} onChange={e => handlePlayMidiChange(e, index)} />
          </FormItem>
        )}

        {!['text', 'abc'].includes(elem.cardType) && renderCopyrightNoticeInput(elem.copyrightNotice, index)}

        {elem.type === 'question' && renderAnswerDropdown(index)}
      </ItemPanel>
    );
  };

  const dragAndDropPanelItems: DragAndDropItem[] = (elements ?? []).map((elem, index) => ({
    key: elem.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) =>
      renderElementItemPanel({ elem, index, dragHandleProps, isDragged, isOtherDragged })
  }));

  const questionsWithoutAnswers = elements
    .filter(el => el.type === 'question' && (!el.answers || el.answers.length === 0))
    .map(el => el.label || el.key);

  const assignedAnswerKeys = new Set(elements.filter(el => el.type === 'question').flatMap(el => el.answers ?? []));
  const answersWithoutQuestions = answers
    .filter(([key]) => !assignedAnswerKeys.has(key))
    .map(([, label]) => label || answers.find(([k]) => k)?.[0]);

  return (
    <div>
      <Form labelAlign="left">
        <DragAndDropContainer
          droppableId={droppableIdRef.current}
          items={dragAndDropPanelItems}
          onItemMove={handleMoveElement}
        />
      </Form>

      {questionsWithoutAnswers.length > 0 && (
        <Alert
          type="info"
          showIcon
          message={`${t('questionsWithoutAnswers')} ${questionsWithoutAnswers.join(', ')}`}
          style={{
            marginBottom: '0.75rem',
            backgroundColor: 'rgba(255, 0, 0, 0.08)',
            borderColor: 'rgba(255, 0, 0, 0.3)',
            color: 'rgba(180, 0, 0, 0.85)'
          }}
        />
      )}

      {answersWithoutQuestions.length > 0 && (
        <Alert
          type="info"
          showIcon
          message={`${t('answersWithoutQuestions')} ${answersWithoutQuestions.join(', ')}`}
          style={{ marginBottom: '0.75rem' }}
        />
      )}

      <Button onClick={handleAddButtonClick}>
        <IconPlus />
        {t('addElement')}
      </Button>
    </div>
  );
}

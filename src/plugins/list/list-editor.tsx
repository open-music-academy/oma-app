import { cn } from 'cn';
import Papa from 'papaparse';
import jschardet from 'jschardet';
import CSVLabel from './csv-label.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from './list-markdown-input.tsx';
import Logger from '../../common/logger.ts';
import uniqueId from '../../utils/unique-id.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import UrlInput from '../../components/url-input.tsx';
import React, { useRef, useId, useEffect, useState } from 'react';
import * as reactDropzoneNs from 'react-dropzone';
import { Radio } from '../../components/radio.tsx';
import { Input } from '../../components/input.tsx';
import { Switch } from '../../components/switch.tsx';
import { InputNumber } from '../../components/input-number.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { swapItemsAt, removeItemAt, moveItem } from '../../utils/array-utils.ts';
import { IconCloudUpload, IconTrash, IconDownload, IconPlus } from '../../components/icons/icons.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { ListContent } from './list-info.tsx';
import type { ChangeEvent } from 'react';
import type { DragAndDropItem, DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';

const logger = new Logger(import.meta.url);
const useDropzone = reactDropzoneNs.default?.useDropzone || reactDropzoneNs.useDropzone;
const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function ListEditor({ content, onContentChanged }: SectionEditorProps<ListContent>) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('benewagner/educandu-plugin-list');
  const { listName, csvData, renderSearch } = content;
  const isCC0Music = csvData?.[0].includes('bsb-url-1');

  const hasCsvData = csvData.length >= 1 && csvData[0].length > 0;

  const firstTrackDataIndex = csvData[0].findIndex(elem => elem.includes('track-title-'));

  const customLabels = csvData?.[0];

  const itemToEditAudioCount = useRef(0);

  const [itemToEditIndex, setItemToEditIndex] = useState(1);

  const hasListBeenCreated = customLabels.length > 0;

  const encodingRef = useRef<string | undefined>(undefined);

  const customListLabelKeys = useRef<string[]>([]);
  if (hasCsvData) {
    while (customLabels.length > customListLabelKeys.current.length) {
      customListLabelKeys.current.push(uniqueId.create());
    }
  }
  const newAudios = useRef<string[][]>([]);
  const [audioUrls, setAudioUrls] = useState<string[]>([]);
  const [editorType, setEditorType] = useState('edit-list');

  const audioKeys = useRef<string[]>([]);
  while (newAudios.current.length > audioKeys.current.length) {
    audioKeys.current.push(uniqueId.create());
  }

  function cleanTrackPairsPerRow(csvDataLocal: string[][], isCC0MusicLocal: boolean) {
    const [headerRow, ...dataRows] = csvDataLocal;

    const firstTrackIndex = headerRow.findIndex(h => h.startsWith('track-title-'));
    if (firstTrackIndex === -1) {
      return csvDataLocal;
    }

    const step = isCC0MusicLocal ? 3 : 2;

    const cleanedRows = dataRows.map(row => {
      const fixed = row.slice(0, firstTrackIndex);
      const cleanedTrackData: string[] = [];

      for (let i = firstTrackIndex; i < row.length; i += step) {
        const title = row[i];
        const url = isCC0MusicLocal ? row[i + 2] : row[i + 1];
        const bsb = isCC0MusicLocal ? row[i + 1] : undefined;

        const hasAny = (title && title !== '') || (url && url !== '') || (isCC0MusicLocal && bsb && bsb !== '');

        if (!hasAny) {
          // biome-ignore lint/style/noContinue: carried over from an eslint-disable comment
          continue;
        }

        cleanedTrackData.push(title);
        if (isCC0MusicLocal) {
          cleanedTrackData.push(row[i + 1]);
        }
        cleanedTrackData.push(url);
      }

      return [...fixed, ...cleanedTrackData];
    });

    return [headerRow, ...cleanedRows];
  }

  function trimTrackHeadersToMaxUsage(csvDataLocal: string[][], isCC0MusicLocal: boolean) {
    const [headerRow, ...dataRows] = csvDataLocal;

    const firstTrackIndex = headerRow.findIndex(h => h.startsWith('track-title-'));
    if (firstTrackIndex === -1) {
      // Es gibt gar keine Tracks
      return csvDataLocal;
    }

    const blockSize = isCC0MusicLocal ? 3 : 2;

    // Wie viele Track-Blöcke benutzt jede Zeile maximal?
    let maxTracks = 0;

    for (const row of dataRows) {
      let trackCountForRow = 0;

      for (let i = firstTrackIndex; i < row.length; i += blockSize) {
        const title = row[i];
        const url = isCC0MusicLocal ? row[i + 2] : row[i + 1];
        const bsb = isCC0MusicLocal ? row[i + 1] : undefined;

        const hasAny = (title && title !== '') || (url && url !== '') || (isCC0MusicLocal && bsb && bsb !== '');

        if (hasAny) {
          trackCountForRow += 1;
        }
      }

      if (trackCountForRow > maxTracks) {
        maxTracks = trackCountForRow;
      }
    }

    // Wenn niemand mehr Tracks hat, alle Track-Header weg
    const neededColumns = firstTrackIndex + maxTracks * blockSize;

    const trimmedHeader = headerRow.slice(0, neededColumns);
    const trimmedRows = dataRows.map(row => row.slice(0, neededColumns));

    return [trimmedHeader, ...trimmedRows];
  }

  const updateContent = (newContentValues: Partial<ListContent>) => {
    const newContent = { ...content, ...newContentValues };
    let cleaned = cleanTrackPairsPerRow(cloneDeep(newContent.csvData), isCC0Music); // pro Zeile leere Tracks entfernen/zusammenschieben
    cleaned = trimTrackHeadersToMaxUsage(cleaned, isCC0Music); // unbenutzte Track-Header entfernen

    onContentChanged({ ...newContent, csvData: cleaned });
  };

  // Parses the CSV file with the detected encoding; additionalContent (the list name of a dropped file) is stored
  // in the same change
  const parseCsvFile = (file: File, additionalContent: Partial<ListContent>, onSuccess: () => void) => {
    Papa.parse<string[]>(file, {
      encoding: encodingRef.current,
      complete: result => {
        const displayData = cloneDeep(result.data);
        if (displayData[0].length === 1) {
          displayData[0] = displayData[0][0].split(';');
        }
        const csvDataLabels = displayData.shift() as string[];
        displayData.sort((a, b) => a[0].localeCompare(b[0]));
        displayData.splice(0, 0, csvDataLabels);
        updateContent({ ...additionalContent, csvData: displayData });
        onSuccess();
      },
      error: error => {
        logger.error(error);
      },
      skipEmptyLines: true
    });
  };

  // Detect encoding of csv file. Prevents the import if no encoding is identified. If identified, pass encoding to
  // papaparse in parseCsvFile.
  const detectCsvEncoding = (file: File) => {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const arrayBuffer = reader.result as ArrayBuffer;

          // ArrayBuffer manuell in eine Binärzeichenkette konvertieren
          let binaryString = '';
          const bytes = new Uint8Array(arrayBuffer);
          for (let i = 0; i < bytes.length; i += 1) {
            binaryString += String.fromCharCode(bytes[i]);
          }

          // Erkennung der Kodierung mit jschardet
          const encoding = jschardet.detect(binaryString)?.encoding;
          if (!encoding) {
            reject(new Error('No encoding detected'));
            return;
          }
          encodingRef.current = encoding;
          resolve();
        } catch (error) {
          logger.error('Fehler bei der Kodierungserkennung:', error);
          reject(error);
        }
      };

      reader.readAsArrayBuffer(file);
    });
  };

  // A dropped file (not a chosen one) also names the list, as with antd's Dragger before (Phase 5, step 13)
  const handleCsvFile = async (file: File, isDropped: boolean) => {
    const extensionIndex = file.name.lastIndexOf('.');
    const additionalContent = isDropped ? { listName: file.name.substring(0, extensionIndex) } : {};
    try {
      await detectCsvEncoding(file);
      parseCsvFile(file, additionalContent, () => logger.info(`${file.name} file uploaded successfully.`));
    } catch {
      logger.error(`${file.name} file upload failed.`);
    }
  };

  const csvDropzone = useDropzone({
    multiple: false,
    onDrop: (acceptedFiles, _rejectedFiles, event) => {
      if (acceptedFiles[0]) {
        handleCsvFile(acceptedFiles[0], (event as Event | undefined)?.type === 'drop');
      }
    }
  });

  function getNextTrackNumber(headerRow: string[]) {
    const trackTitleHeaders = headerRow.filter(h => h.startsWith('track-title-'));

    if (trackTitleHeaders.length === 0) {
      // Noch keine Tracks vorhanden -> bei 1 anfangen
      return 1;
    }

    const lastHeader = trackTitleHeaders[trackTitleHeaders.length - 1];
    const match = lastHeader.match(/(\d+)$/);
    const lastNumber = match ? Number(match[1]) : 0;

    return lastNumber + 1;
  }

  const handleListNameChanged = (event: ChangeEvent<HTMLInputElement>) =>
    updateContent({ listName: event.target.value });

  const handleCustomLabelChanged = (event: ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = event.target;
    const newCsvData = cloneDeep(csvData);
    newCsvData[0][index] = value;
    updateContent({ csvData: newCsvData });
  };

  const handleMoveLabelUp = (index: number) => {
    const newCsvData = csvData.map(row => swapItemsAt(row, index, index - 1));
    updateContent({ csvData: newCsvData });
  };

  const handleMoveLabelDown = (index: number) => {
    const newCsvData = csvData.map(row => swapItemsAt(row, index, index + 1));
    updateContent({ csvData: newCsvData });
  };

  const handleDeleteLabel = (index: number) => {
    const newCsvData = csvData.map(row => removeItemAt(row, index));
    updateContent({ csvData: newCsvData });
  };

  const handleMoveLabel = (fromIndex: number, toIndex: number) => {
    const displayData = csvData.map(row => moveItem(row, fromIndex, toIndex));
    const lastRow = displayData[displayData.length - 1];
    lastRow.length === 1 && lastRow[0] === '' ? displayData.splice(-1, 1) : null;
    const csvDataLabels = displayData.shift() as string[];
    displayData.sort((a, b) => a[0].localeCompare(b[0]));
    displayData.splice(0, 0, csvDataLabels);
    updateContent({ csvData: displayData });
  };

  const downloadCSV = () => {
    if (!window) {
      return;
    }
    const newCsvData = cloneDeep(csvData);
    for (let i = 0; i < customLabels.length - 1; i += 1) {
      newCsvData[0][i] = customLabels[i];
    }
    const csv = `${Papa.unparse(newCsvData, { delimiter: ',' })}`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const blobURL = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobURL;
    link.download = listName !== '' && listName.length > 1 ? `${listName}.csv` : `${t('list')}.csv`;
    link.click();
    window.URL.revokeObjectURL(blobURL);
  };

  const renderCustomListCsvData = ({
    label,
    index,
    dragHandleProps,
    isDragged,
    isOtherDragged
  }: {
    label: string;
    index: number;
  } & DragAndDropItemState) => {
    return (
      <React.Fragment>
        <CSVLabel
          key={customListLabelKeys.current[index]}
          index={index}
          dragHandleProps={dragHandleProps}
          isDragged={isDragged}
          isOtherDragged={isOtherDragged}
          onMoveUp={handleMoveLabelUp}
          onMoveDown={handleMoveLabelDown}
          onDelete={handleDeleteLabel}
          itemsCount={customLabels.length}
        >
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: '900px', padding: '0.5rem 0' }}>
            <div
              style={{
                margin: '0 1rem 0 2rem',
                width: '100%',
                maxWidth: '154px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {label !== '' ? `${label}:` : `[${t('new')}]:`}
            </div>
            <Input value={customLabels[index]} onChange={e => handleCustomLabelChanged(e, index)} />
          </div>
        </CSVLabel>
        {index === 0 ? <Divider plain>{t('foldOutContent')}</Divider> : null}
      </React.Fragment>
    );
  };

  const getDragAndDropCustomListItems = () =>
    customLabels
      ?.filter(label => !label.includes('track-title-') && !label.includes('track-url-') && !label.includes('bsb-url-'))
      .map((label, index) => ({
        key: `new-label-${index}`,
        render: (state: DragAndDropItemState) => renderCustomListCsvData({ label, index, ...state })
      }));

  let dragAndDropCustomListLabels: DragAndDropItem[] = [];

  if (hasCsvData) {
    dragAndDropCustomListLabels = getDragAndDropCustomListItems();
  }

  const renderCustomListLabels = () => (
    <div>
      {csvData[0][0] ? <Divider plain>{t('display')}</Divider> : null}
      <DragAndDropContainer
        droppableId={droppableIdRef.current}
        items={dragAndDropCustomListLabels}
        onItemMove={handleMoveLabel}
      />
      <FormItem columns="editor">
        <Button
          onClick={() => {
            const newCsvData = csvData.map((arr, index) => {
              const newValue = index === 0 ? t('newProperty') : '';
              if (firstTrackDataIndex !== -1) {
                arr.splice(firstTrackDataIndex, 0, newValue);
              } else {
                arr.push(newValue);
              }
              return arr;
            });

            updateContent({ csvData: newCsvData });
          }}
        >
          <IconPlus />
          {t('property')}
        </Button>
      </FormItem>
    </div>
  );

  const renderCustomListEditor = () => (
    <React.Fragment>
      {renderCustomListLabels()}

      {hasListBeenCreated
        ? newAudios.current.map((arr, index) => {
            const key = audioKeys.current[index];

            if (!isCC0Music) {
              return (
                <div key={key}>
                  <FormItem columns="editor" label={`${t('common:title')} ${index + 1}`}>
                    <Input
                      onChange={e => {
                        newAudios.current[index][0] = e.target.value;
                      }}
                    />
                  </FormItem>

                  <FormItem columns="editor" label={`URL ${index + 1}`}>
                    <UrlInput
                      value={audioUrls[index]}
                      onChange={value => {
                        newAudios.current[index][1] = value;
                        setAudioUrls(prev => {
                          const next = cloneDeep(prev);
                          next[index] = value;
                          return next;
                        });
                      }}
                    />
                  </FormItem>
                </div>
              );
            }

            return (
              <div key={`${key}-CC0`}>
                <FormItem columns="editor" label={`${t('common:title')} ${index + 1}`}>
                  <Input
                    onChange={e => {
                      newAudios.current[index][0] = e.target.value;
                    }}
                  />
                </FormItem>

                <FormItem columns="editor" label={`URL ${index + 1}`}>
                  <UrlInput
                    value={audioUrls[index]}
                    onChange={value => {
                      newAudios.current[index][2] = value;
                      setAudioUrls(prev => {
                        const next = cloneDeep(prev);
                        next[index] = value;
                        return next;
                      });
                    }}
                  />
                </FormItem>

                <FormItem columns="editor" label={`BSB-URL ${index + 1}`}>
                  <Input
                    onChange={e => {
                      newAudios.current[index][1] = e.target.value;
                    }}
                  />
                </FormItem>
              </div>
            );
          })
        : null}
    </React.Fragment>
  );

  const handleItemWasEdited = (newValue: string, propertyIndex: number) => {
    const newCsvData = cloneDeep(csvData);

    newCsvData[itemToEditIndex][propertyIndex] = newValue;

    // Wenn die ganze Zeile leer ist -> Datensatz löschen
    if (newCsvData[itemToEditIndex].every(str => str === '')) {
      newCsvData.splice(itemToEditIndex, 1);
      setItemToEditIndex(1);
      updateContent({ csvData: newCsvData });
      return;
    }

    updateContent({ csvData: newCsvData });
  };

  const handleAddItem = () => {
    const newContent = cloneDeep(content);
    const newItem = customLabels.map((label, index) => (index === 0 ? 'Neuer Datensatz' : ''));
    newContent.csvData.push(newItem);
    updateContent(newContent);
    setItemToEditIndex(newContent.csvData.length - 1);
  };

  const handleDeleteItem = () => {
    const newContent = cloneDeep(content);
    newContent.csvData.splice(itemToEditIndex, 1);
    setItemToEditIndex(1);
    updateContent(newContent);
  };

  const renderItemEditor = () => (
    <React.Fragment>
      {csvData.length > 1 ? (
        <FormItem label={t('item')} columns="editor">
          <InputNumber
            min={1}
            max={csvData.length - 1}
            value={itemToEditIndex}
            onChange={value => {
              if (value === null) {
                setItemToEditIndex(1);
                return;
              }
              setItemToEditIndex(value);
            }}
          />
        </FormItem>
      ) : null}

      <Divider plain>{csvData.length > 1 ? t('editItem') : t('noItemsYet')}</Divider>

      <FormItem columns="editor">
        <Button aria-label="Add item" onClick={handleAddItem} size="icon">
          <IconPlus />
        </Button>
        <Button aria-label="Delete item" style={{ marginLeft: '0.5rem' }} onClick={handleDeleteItem} size="icon">
          <IconTrash />
        </Button>
      </FormItem>

      {csvData.length > 1
        && csvData[0].map((label, index) => {
          if (index > csvData[itemToEditIndex].length - 1) {
            return null;
          }
          if (String(label).includes('track-title-')) {
            if (!csvData[itemToEditIndex][index] && !csvData[itemToEditIndex][index + 1]) {
              if (isCC0Music && !csvData[itemToEditIndex][index + 2]) {
                return null;
              }
              if (!isCC0Music) {
                return null;
              }
            }
          }
          if (String(label).includes('bsb-url-')) {
            if (
              !csvData[itemToEditIndex][index]
              && !csvData[itemToEditIndex][index - 1]
              && !csvData[itemToEditIndex][index + 1]
            ) {
              return null;
            }
          }
          if (String(label).includes('track-url-')) {
            if (!csvData[itemToEditIndex][index] && !csvData[itemToEditIndex][index - 1]) {
              if (isCC0Music && !csvData[itemToEditIndex][index - 2]) {
                return null;
              }
              if (!isCC0Music) {
                return null;
              }
            }
          }
          let type = String(label).includes('track-title-') ? 'trackTitle' : '';
          type = String(label).includes('track-url-') ? 'trackUrl' : type;
          type = String(label).includes('bsb-url-') ? 'bsbUrl' : type;
          let newLabel =
            String(label).includes('track-title-') || label.includes('track-url-') || label.includes('bsb-url-')
              ? t(type)
              : label;

          if (newLabel !== label) {
            const incrementedNumber =
              type === 'trackTitle' ? itemToEditAudioCount.current + 1 : itemToEditAudioCount.current;
            newLabel = `${newLabel} ${incrementedNumber}`;
          }

          if (index === 0) {
            itemToEditAudioCount.current = 0;
          }

          const isTrackTitle = String(label).includes('track-title-');
          const isTrackUrl = String(label).includes('track-url-');

          if (isTrackTitle) {
            itemToEditAudioCount.current += 1;
          }

          if (isTrackUrl) {
            return (
              <React.Fragment key={customListLabelKeys.current[index]}>
                <FormItem key={customListLabelKeys.current[index]} label={newLabel} columns="editor">
                  <UrlInput
                    value={csvData[itemToEditIndex][index]}
                    onChange={value => handleItemWasEdited(value, index)}
                  />
                </FormItem>
              </React.Fragment>
            );
          }

          return (
            <React.Fragment key={customListLabelKeys.current[index]}>
              <FormItem label={newLabel} columns="editor">
                <MarkdownInput
                  minRows={1}
                  value={csvData[itemToEditIndex][index]}
                  onChange={e => handleItemWasEdited(e.target.value, index)}
                />
              </FormItem>
            </React.Fragment>
          );
        })}
      {csvData.length > 1 ? (
        <Button
          style={{ marginLeft: '32px', marginTop: '16px' }}
          onClick={() => {
            const newCsvData = cloneDeep(csvData);
            let validFirstTrackDataIndex = firstTrackDataIndex;

            if (validFirstTrackDataIndex === -1) {
              validFirstTrackDataIndex = newCsvData[0].length;
            }

            const numberOfTrackProperties = isCC0Music ? 3 : 2;

            newCsvData[itemToEditIndex][
              validFirstTrackDataIndex + itemToEditAudioCount.current * numberOfTrackProperties
            ] = t('newTitle');

            newCsvData[itemToEditIndex][
              validFirstTrackDataIndex + itemToEditAudioCount.current * numberOfTrackProperties + 1
            ] = t('newUrl');

            if (isCC0Music) {
              newCsvData[itemToEditIndex][
                validFirstTrackDataIndex + itemToEditAudioCount.current * numberOfTrackProperties + 2
              ] = t('newUrl');
            }

            itemToEditAudioCount.current += 1;

            if (newCsvData[itemToEditIndex].length > newCsvData[0].length) {
              const newTrackNumber = getNextTrackNumber(newCsvData[0]);

              newCsvData[0].push(`track-title-${newTrackNumber}`);
              if (isCC0Music) {
                newCsvData[0].push(`bsb-url-${newTrackNumber}`);
              }
              newCsvData[0].push(`track-url-${newTrackNumber}`);
            }

            updateContent({ csvData: newCsvData });
          }}
        >
          <IconPlus />
          Audio
        </Button>
      ) : null}
    </React.Fragment>
  );

  const renderDragger = () => (
    <FormItem label={t('csvImport')} columns="editor">
      <div
        {...csvDropzone.getRootProps({
          className: cn(
            'cursor-pointer rounded-lg border border-dashed border-border bg-black/2 p-4 text-center transition-colors hover:border-primary-hover focus-visible:border-primary focus-visible:outline-none',
            csvDropzone.isDragActive && 'border-primary-hover'
          )
        })}
      >
        <input {...csvDropzone.getInputProps()} />
        <p className="mb-4 text-5xl leading-none text-primary">
          <IconCloudUpload />
        </p>
        <p className="mb-1 text-base">{t('uploadCsvFile')}</p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <p className="flex max-w-[400px] justify-center">{t('dragAndDropOrClick')}</p>
        </div>
      </div>
    </FormItem>
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    const newContent = cloneDeep(content);
    const newCsvData = cloneDeep(csvData);

    if (Object.keys(content).length > 3) {
      const keys = Object.keys(content);

      const propsToRemove = keys.filter(key => !['csvData', 'listName', 'renderSearch'].includes(key));
      propsToRemove.forEach(prop => {
        delete (newContent as Record<string, unknown>)[prop];
      });
    }

    if (csvData.length > 1) {
      let i = 1;

      while (i < newCsvData.length) {
        if (newCsvData[i].every(elem => elem === '')) {
          newCsvData.splice(i, 1);
          newContent.csvData = newCsvData;
        } else {
          i += 1;
        }
      }
    }

    const csvDataLabels = newCsvData.shift() as string[];
    newCsvData.sort((a, b) => a[0].localeCompare(b[0]));
    newCsvData.splice(0, 0, csvDataLabels);

    newContent.csvData = newCsvData;

    onContentChanged({ ...newContent });
  }, []);

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('listName')} columns="editor">
          <Input value={listName} onChange={handleListNameChanged} />
        </FormItem>
        {csvData.length < 2 && csvData[0].length === 0 && renderDragger()}
        <FormItem label={t('csvExport')} columns="editor">
          <Button variant="outline" onClick={downloadCSV}>
            <IconDownload />
            Download CSV
          </Button>
        </FormItem>
        <FormItem label={t('searchFunctionality')} columns="editor">
          <Switch size="small" checked={renderSearch} onChange={e => updateContent({ renderSearch: e })} />
        </FormItem>

        {hasCsvData ? (
          <FormItem label={t('edit')} columns="editor">
            <RadioGroup value={editorType}>
              <RadioButton value="edit-list" onChange={() => setEditorType('edit-list')}>
                {t('list')}
              </RadioButton>

              <RadioButton
                value="edit-items"
                onChange={() => {
                  setEditorType('edit-items');
                }}
              >
                {t('items')}
              </RadioButton>
            </RadioGroup>
          </FormItem>
        ) : null}

        {!hasListBeenCreated && !hasCsvData ? (
          <FormItem columns="editor">
            <Button
              onClick={() => {
                updateContent({ csvData: [[t('newProperty'), t('newProperty')]] });
              }}
            >
              <IconPlus />
              {t('createNewList')}
            </Button>
          </FormItem>
        ) : null}

        {hasCsvData && editorType === 'edit-list' ? renderCustomListEditor() : null}

        {hasCsvData && editorType === 'edit-items' ? renderItemEditor() : null}
      </Form>
    </div>
  );
}

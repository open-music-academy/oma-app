import classNames from 'classnames';
import React, { useRef } from 'react';
import Logger from '../common/logger.ts';
import { Dropdown } from './dropdown.tsx';
import { Tooltip } from './tooltip.tsx';
import AbcNotation from './abc-notation.tsx';
import reactDropzoneNs from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import InputAndPreview from './input-and-preview.tsx';
import PreviewIcon from './icons/general/preview-icon.jsx';
import { handleError, handleWarning } from '../ui/error-helper.ts';
import NeverScrollingTextArea from './never-scrolling-text-area.tsx';
import { convertMusicXmlToAbc, transposeAbc } from '../utils/abc-tools/index.ts';
import { IconArrowsDownUp, IconSourceCode, IconTool } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';
import type { ChangeEvent } from 'react';
import type { DropzoneRef } from 'react-dropzone';
import type { DebouncedInputApi } from './debounced-input.tsx';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

const logger = new Logger(import.meta.url);

const TRANSPOSITION_HALF_STEPS = [6, 5, 4, 3, 2, 1, -1, -2, -3, -4, -5, -6];

type AbcInputProps = {
  value?: string;
  minRows?: number;
  disabled?: boolean;
  debounced?: boolean;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  id?: string;
  [key: `aria-${string}`]: unknown;
};

function AbcInput({
  value = '',
  minRows = 6,
  disabled = false,
  debounced = false,
  onChange = noop,
  ...rest
}: AbcInputProps) {
  const dropzoneRef = useRef<DropzoneRef>(null);
  const inputContainerRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation('abcInput');
  const debouncedInputApiRef = useRef<DebouncedInputApi | null>(null);

  const replaceValueAndFlush = (newValue: string) => {
    const input = inputContainerRef.current?.querySelector('textarea') as HTMLTextAreaElement;
    input.focus();
    input.setRangeText(newValue, 0, input.value.length, 'end');
    input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    debouncedInputApiRef.current?.flush();
  };

  const importMusicXml = () => {
    dropzoneRef.current?.open();
  };

  const transpose = (halfSteps: number) => {
    try {
      const newValue = transposeAbc(value, halfSteps);
      replaceValueAndFlush(newValue);
    } catch (error) {
      handleError({ message: (error as Error).message, error, logger, t });
    }
  };

  const handleMusixXmlFileSelect = async (fs: File[]) => {
    if (!fs.length) {
      return;
    }

    try {
      const xmlString = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(fs[0]);
      });

      const { result, warningMessage } = convertMusicXmlToAbc(xmlString);
      replaceValueAndFlush(result);
      if (warningMessage) {
        handleWarning({ message: warningMessage, logger, t });
      }
    } catch (error) {
      handleError({ message: (error as Error).message, error, logger, t });
    }
  };

  const handleToolsItemClick = (key: string) => {
    if (key === 'import-music-xml') {
      importMusicXml();
    } else {
      transpose(Number.parseInt(key.split('|')[1], 10));
    }
  };

  const toolsItems = [
    {
      key: 'import-music-xml',
      label: t('importMusicXmlLabel'),
      icon: <IconSourceCode />
    },
    {
      key: 'transpose',
      label: t('transposeLabel'),
      icon: <IconArrowsDownUp />,
      disabled: !value,
      children: TRANSPOSITION_HALF_STEPS.map(halfSteps => ({
        key: `transpose-child|${halfSteps}`,
        label: t('transposeChildLabel', {
          halfSteps: Math.abs(halfSteps),
          direction: halfSteps < 0 ? 'down' : 'up'
        })
      }))
    }
  ];

  const renderToolsButton = () => (
    <Dropdown placement="topLeft" disabled={disabled} items={toolsItems} onSelect={handleToolsItemClick}>
      <Tooltip title={t('toolsButtonTooltip')} placement="left">
        <div
          className={classNames(
            'flex cursor-pointer items-center justify-center rounded-[5px] bg-[#E8E8E8] px-[9px] py-[3px] text-foreground opacity-45 [transition:all_300ms_ease]',
            disabled
              ? 'hovered:cursor-not-allowed active:cursor-not-allowed focus:cursor-not-allowed'
              : 'hovered:opacity-100 active:opacity-100 focus:opacity-100'
          )}
        >
          <IconTool />
        </div>
      </Tooltip>
    </Dropdown>
  );

  const renderInput = () => (
    <div className="relative grid" ref={inputContainerRef}>
      <NeverScrollingTextArea
        {...rest}
        value={value}
        minRows={minRows}
        disabled={disabled}
        debounced={debounced}
        debouncedApiRef={debouncedInputApiRef}
        onChange={onChange}
      />
      <div className="absolute right-2.5 bottom-2.5 grid grid-flow-col gap-[3px]">{renderToolsButton()}</div>
    </div>
  );

  const renderPreview = () => (
    <div className="relative grid pb-5">
      <div className="wrap-anywhere [word-break:normal]">
        <AbcNotation abcCode={value} />
      </div>
      <Tooltip title={t('common:previewArea')}>
        <PreviewIcon className="absolute right-0 bottom-0 text-(length:--oma-font-size-xl) opacity-40" />
      </Tooltip>
    </div>
  );

  return (
    <div className="grid">
      <InputAndPreview input={renderInput()} preview={renderPreview()} />
      <ReactDropzone ref={dropzoneRef} onDrop={handleMusixXmlFileSelect} noKeyboard noClick>
        {({ getRootProps, getInputProps }) => (
          <div {...getRootProps()}>
            <input {...getInputProps()} hidden />
          </div>
        )}
      </ReactDropzone>
    </div>
  );
}

export default AbcInput;

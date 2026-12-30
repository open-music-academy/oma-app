import { cn } from 'cn';
import React, { useRef } from 'react';
import { Input } from '../../components/input.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import MarkdownHelp from '../../components/markdown-help.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import DebouncedInput from '../../components/debounced-input.tsx';
import { useService } from '../../components/container-context.ts';
import InputAndPreview from '../../components/input-and-preview.tsx';
import PreviewIcon from '../../components/icons/general/preview-icon.tsx';
import NeverScrollingTextArea from '../../components/never-scrolling-text-area.tsx';
import MarkdownResourceSelector from '../../components/markdown-resource-selector.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { noop } from '../../utils/noop.ts';
import { inputCountClassName } from '../../components/utility-classes.ts';
import type { ChangeEvent, FocusEvent } from 'react';
import type { DebouncedInputApi } from '../../components/debounced-input.tsx';

// The shared Markdown input (components/markdown-input) with a text area that takes the full width of a flex row

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

type MarkdownInputProps = {
  minRows?: number;
  disabled?: boolean;
  inline?: boolean;
  debounced?: boolean;
  renderAnchors?: boolean;
  // Accepted for compatibility; CDN URLs are always made portable
  sanitizeCdnUrls?: boolean;
  value?: string;
  onBlur?: (event: FocusEvent<FieldElement>) => void;
  onChange?: (event: ChangeEvent<FieldElement>) => void;
  preview?: boolean;
  embeddable?: boolean;
  maxLength?: number;
  disableResourceSelector?: boolean;
  [key: `aria-${string}`]: unknown;
  id?: string;
  placeholder?: string;
};

type GithubFlavoredMarkdownService = { makeCdnResourcesPortable: (markdown: string, cdnRootUrl: string) => string };

function MarkdownInput({
  minRows = 3,
  disabled = false,
  inline = false,
  debounced = false,
  renderAnchors = false,
  sanitizeCdnUrls: _sanitizeCdnUrls = true,
  value = '',
  onBlur = noop,
  onChange = noop,
  preview = false,
  embeddable = false,
  maxLength = 0,
  disableResourceSelector = false,
  ...rest
}: MarkdownInputProps) {
  const inputContainerRef = useRef<HTMLDivElement | null>(null);
  const debouncedInputApiRef = useRef<DebouncedInputApi | null>(null);
  const { t } = useTranslation('markdownInput');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const gfm = useService(GithubFlavoredMarkdown) as GithubFlavoredMarkdownService;

  const insertText = ({
    text,
    replaceAll = false,
    focus = false
  }: {
    text: string;
    replaceAll?: boolean;
    focus?: boolean;
  }) => {
    const input = inputContainerRef.current?.querySelector<FieldElement>(inline ? 'input[type=text]' : 'textarea');
    if (!input) {
      return;
    }
    if (focus) {
      input.focus();
    }

    const selectionStart = replaceAll ? 0 : (input.selectionStart ?? 0);
    const selectionEnd = replaceAll ? input.value.length : (input.selectionEnd ?? 0);
    const selectionMode = replaceAll ? 'end' : 'select';

    input.setRangeText(text, selectionStart, selectionEnd, selectionMode);
    input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    debouncedInputApiRef.current?.flush();
  };

  const renderCount = () =>
    !!maxLength && (
      <div className={inputCountClassName}>
        {value.length} / {maxLength}
      </div>
    );

  const handleUrlSelect = (url: string) => {
    setTimeout(() => insertText({ text: `![](${url})`, focus: true }), 500);
  };

  const handleBlur = (event: FocusEvent<FieldElement>) => {
    const sanitizedValue = gfm.makeCdnResourcesPortable(value, clientConfig.cdnRootUrl);
    if (value !== sanitizedValue) {
      insertText({ text: sanitizedValue, replaceAll: true });
    }
    onBlur(event);
  };

  const renderInlineInput = () => {
    const inputProps = {
      ...rest,
      value,
      disabled,
      maxLength: maxLength || undefined,
      addonAfter: <MarkdownHelp disabled={disabled} inline />,
      addonVariant: 'secondary' as const,
      onBlur: handleBlur,
      onChange
    };
    return (
      <div className="relative" ref={inputContainerRef}>
        {!debounced && <Input {...inputProps} />}
        {!!debounced && <DebouncedInput apiRef={debouncedInputApiRef} {...inputProps} />}
        {renderCount()}
      </div>
    );
  };

  const renderBlockInput = () => (
    <div className="relative flex w-full justify-between" ref={inputContainerRef}>
      <NeverScrollingTextArea
        {...rest}
        className="w-full"
        value={value}
        debounced={debounced}
        debouncedApiRef={debouncedInputApiRef}
        onChange={onChange}
        onBlur={handleBlur}
        disabled={disabled}
        minRows={minRows}
        embeddable={embeddable}
        maxLength={maxLength || undefined}
      />
      <div
        className={cn(
          'absolute grid grid-flow-col gap-[3px]',
          embeddable ? 'right-[3px] bottom-[3px]' : 'right-1.5 bottom-1.5'
        )}
      >
        {!disableResourceSelector && (
          <MarkdownResourceSelector small={embeddable} disabled={disabled} onUrlSelect={handleUrlSelect} />
        )}
        <MarkdownHelp small={embeddable} disabled={disabled} />
      </div>
    </div>
  );

  const renderInput = () => (inline ? renderInlineInput() : renderBlockInput());

  const renderPreview = () => (
    <div className="relative grid">
      <Markdown
        inline={inline}
        renderAnchors={renderAnchors}
        className={cn('wrap-anywhere', inline && 'overflow-x-hidden text-ellipsis whitespace-nowrap')}
      >
        {value}
      </Markdown>
      <Tooltip title={t('common:previewArea')}>
        <PreviewIcon className="absolute right-0 bottom-0 text-(length:--oma-font-size-xl) opacity-40" />
      </Tooltip>
    </div>
  );

  return (
    <div className="flex">
      {preview ? <InputAndPreview input={renderInput()} preview={renderPreview()} inline /> : renderInput()}
    </div>
  );
}

export default MarkdownInput;

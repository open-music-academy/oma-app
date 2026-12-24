import PropTypes from 'prop-types';
import classNames from 'classnames';
import React, { useRef } from 'react';
import { Input } from '../../components/input.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import MarkdownHelp from '../../components/markdown-help.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import DebouncedInput from '../../components/debounced-input.tsx';
import { useService } from '../../components/container-context.js';
import InputAndPreview from '../../components/input-and-preview.tsx';
import PreviewIcon from '../../components/icons/general/preview-icon.jsx';
import NeverScrollingTextArea from '../../components/never-scrolling-text-area.tsx';
import MarkdownResourceSelector from '../../components/markdown-resource-selector.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { noop } from '../../utils/noop.ts';
import { inputCountClassName } from '../../components/utility-classes.ts';

function MarkdownInput({
  minRows = 3,
  disabled = false,
  inline = false,
  debounced = false,
  renderAnchors = false,
  sanitizeCdnUrls = true,
  value = '',
  onBlur = noop,
  onChange = noop,
  preview = false,
  embeddable = false,
  maxLength = 0,
  disableResourceSelector = false,
  ...rest
}) {
  const inputContainerRef = useRef(null);
  const debouncedInputApiRef = useRef(null);
  const { t } = useTranslation('markdownInput');
  const clientConfig = useService(ClientConfig);
  const gfm = useService(GithubFlavoredMarkdown);

  const insertText = ({ text, replaceAll = false, focus = false }) => {
    const input = inputContainerRef.current.querySelector(inline ? 'input[type=text]' : 'textarea');
    if (focus) {
      input.focus();
    }

    const selectionStart = replaceAll ? 0 : input.selectionStart;
    const selectionEnd = replaceAll ? input.value.length : input.selectionEnd;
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

  const handleUrlSelect = url => {
    setTimeout(() => insertText({ text: `![](${url})`, focus: true }), 500);
  };

  const handleBlur = event => {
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
      maxLength: maxLength || null,
      addonAfter: <MarkdownHelp disabled={disabled} inline />,
      addonVariant: 'secondary',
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
        maxLength={maxLength || null}
      />
      <div
        className={classNames(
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
        className={classNames(
          'wrap-anywhere',
          inline && 'overflow-x-hidden text-ellipsis whitespace-nowrap'
        )}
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

MarkdownInput.propTypes = {
  disabled: PropTypes.bool,
  embeddable: PropTypes.bool,
  inline: PropTypes.bool,
  debounced: PropTypes.bool,
  maxLength: PropTypes.number,
  minRows: PropTypes.number,
  onBlur: PropTypes.func,
  onChange: PropTypes.func,
  preview: PropTypes.bool,
  renderAnchors: PropTypes.bool,
  sanitizeCdnUrls: PropTypes.bool,
  value: PropTypes.string,
  disableResourceSelector: PropTypes.bool
};

export default MarkdownInput;

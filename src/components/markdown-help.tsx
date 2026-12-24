import { cn } from 'cn';
import Markdown from './markdown.tsx';
import { Modal } from './modal.tsx';
import { Tooltip } from './tooltip.tsx';
import { Trans, useTranslation } from 'react-i18next';
import MarkdownIcon from './icons/markdown/markdown-icon.jsx';
import React, { Fragment, useCallback, useState } from 'react';
import { isLetter, splitAroundWords, ZERO_WIDTH_SPACE } from '../utils/string-utils.js';
import { modalClassName, modalBodyClassName } from './utility-classes.ts';

// The Markdown icon beside a Markdown field: inline, a tooltip with the inline syntax; otherwise a button that opens
// a dialog with the block syntax, each example beside its rendering.

type MarkdownHelpProps = {
  inline?: boolean;
  small?: boolean;
  disabled?: boolean;
};

function MarkdownHelp({ inline = false, small = false, disabled = false }: MarkdownHelpProps) {
  const { t } = useTranslation('markdownHelp');
  const [isBlockHelpModalOpen, setIsBlockHelpModalOpen] = useState(false);
  const toggleModal = useCallback(() => setIsBlockHelpModalOpen(val => !val), [setIsBlockHelpModalOpen]);

  if (inline) {
    const inlineHelp = (
      <div className={cn('grid content-center justify-center', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
        <MarkdownIcon />
      </div>
    );

    if (disabled) {
      return inlineHelp;
    }

    const inlineTooltipContent = <div dangerouslySetInnerHTML={{ __html: t('inlineTooltipHtml') }} />;

    return <Tooltip title={inlineTooltipContent}>{inlineHelp}</Tooltip>;
  }

  const blockHelp = (
    <div
      className={cn(
        'grid cursor-pointer content-center justify-center bg-secondary-light text-foreground opacity-45 [transition:all_300ms_ease]',
        small ? 'rounded-[2px] px-1 py-px text-(length:--oma-font-size-sm)' : 'rounded-[5px] px-[9px] py-[3px]',
        disabled
          ? 'hovered:cursor-not-allowed active:cursor-not-allowed focus:cursor-not-allowed'
          : 'hovered:opacity-100 active:opacity-100 focus:opacity-100'
      )}
      onClick={toggleModal}
    >
      <MarkdownIcon />
    </div>
  );

  if (disabled) {
    return blockHelp;
  }

  const blockTooltipContent = <div>{t('blockTooltipText')}</div>;

  const renderMarkdownCode = (code: string) => {
    return (
      <Fragment>
        {code.split('\n').map((line, lineIndex) => {
          const tokens = line.split(' ');
          return (
            <Fragment key={lineIndex.toString()}>
              {lineIndex !== 0 && <br />}
              {tokens.map((token, tokenIndex) => (
                <Fragment key={tokenIndex.toString()}>
                  {tokenIndex !== 0 && <span className="opacity-25">•</span>}
                  {tokenIndex !== 0 && !!token && ZERO_WIDTH_SPACE}
                  {splitAroundWords(token).map((word: string, wordIndex: number) => (
                    <Fragment key={wordIndex.toString()}>
                      {wordIndex !== 0 && isLetter(word) && <wbr />}
                      {word}
                    </Fragment>
                  ))}
                </Fragment>
              ))}
            </Fragment>
          );
        })}
      </Fragment>
    );
  };

  const renderBlockHelp = () => {
    const parts = t('blockHelpMarkdown').replaceAll('<space>', ' ').split('\n\n');
    return (
      <div className={`${modalBodyClassName} phone:overflow-x-auto`}>
        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr>
              <th className="border-b border-b-foreground pb-2 text-left align-text-bottom">
                <p className="mb-0 font-bold [font-size:150%]">{t('blockHelpTableHeaderLeft')}</p>
                <p className="mb-0 font-normal italic [font-size:85%]">
                  <Trans
                    t={t}
                    i18nKey="blockHelpTableHeaderAnnotation"
                    components={[<span key="space-indicator" className="opacity-25" />]}
                  />
                </p>
              </th>
              <th className="border-b border-b-foreground pb-2 text-left align-text-bottom">
                <p className="mb-0 font-bold [font-size:150%]">{t('blockHelpTableHeaderRight')}</p>
              </th>
            </tr>
          </thead>
          <tbody>
            {parts.map((part, index) => (
              <tr key={index.toString()}>
                <td className="w-1/2 py-2 pr-[25px] pl-0 align-text-bottom [&_img]:align-text-top">
                  {renderMarkdownCode(part)}
                </td>
                <td className="w-1/2 py-2 pr-[25px] pl-0 align-text-bottom [&_img]:align-text-top">
                  <Markdown>{part}</Markdown>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="border-t border-t-foreground pt-2 text-left align-text-bottom [font-size:85%]">
                <Markdown>{t('blockHelpTableFoot')}</Markdown>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  return (
    <Fragment>
      <Tooltip title={blockTooltipContent} placement="topRight">
        {blockHelp}
      </Tooltip>
      <Modal
        width="80%"
        footer={null}
        className={modalClassName}
        open={isBlockHelpModalOpen}
        onCancel={toggleModal}
        destroyOnClose
      >
        {renderBlockHelp()}
      </Modal>
    </Fragment>
  );
}

export default MarkdownHelp;

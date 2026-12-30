import { cn } from 'cn';
import React, { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { IconCheck, IconCopy } from './icons/icons.tsx';
import { Tooltip } from './tooltip.tsx';

/*
 * Text and paragraphs with the props of antd's Typography that the application uses (Phase 5, step 11): `strong`
 * (weight 600, as the application's antd theme had it), `type="secondary"`, `code`, and a paragraph with a copy button
 * (`copyable` with the text to copy and the tooltips before and after copying; the check mark shows for 3 s).
 */

type TextProps = {
  children?: ReactNode;
  strong?: boolean;
  code?: boolean;
  type?: 'secondary';
  className?: string;
  style?: CSSProperties;
};

function Text({ children, strong = false, code = false, type, className, style }: TextProps) {
  let content = children;
  if (code) {
    content = (
      <code className="mx-[0.2em] rounded-[3px] border border-[rgba(100,100,100,0.2)] bg-[rgba(150,150,150,0.1)] px-[0.4em] pt-[0.2em] pb-[0.1em] font-mono text-[85%]">
        {content}
      </code>
    );
  }
  if (strong) {
    content = <strong className="font-semibold">{content}</strong>;
  }
  return (
    <span
      className={cn('break-words', type === 'secondary' ? 'text-foreground' : 'text-foreground', className)}
      style={style}
    >
      {content}
    </span>
  );
}

type ParagraphProps = {
  children?: ReactNode;
  className?: string;
  // Classes of the copy icon, for example its color
  iconClassName?: string;
  copyable?: { text: string; tooltips?: [ReactNode, ReactNode] };
};

function Paragraph({ children, className, iconClassName, copyable }: ParagraphProps) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleCopyClick = async () => {
    if (!copyable) {
      return;
    }
    await navigator.clipboard.writeText(copyable.text);
    setIsCopied(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsCopied(false), 3000);
  };

  const [tooltipBefore, tooltipAfter] = copyable?.tooltips ?? ['Copy', 'Copied'];

  return (
    <div className={cn('mb-[1em] break-words text-foreground', className)}>
      {children}
      {!!copyable && (
        <Tooltip title={isCopied ? tooltipAfter : tooltipBefore}>
          <button
            type="button"
            aria-label={isCopied ? 'Copied' : 'Copy'}
            className={cn(
              'ms-1 inline-flex cursor-pointer border-0 bg-transparent p-0 align-[-0.125em] transition-colors',
              isCopied ? 'text-success' : 'text-foreground hover:text-foreground/80'
            )}
            onClick={handleCopyClick}
          >
            {isCopied ? <IconCheck className={iconClassName} /> : <IconCopy className={iconClassName} />}
          </button>
        </Tooltip>
      )}
    </div>
  );
}

export { Paragraph, Text };

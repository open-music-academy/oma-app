import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';
import { Collapse } from './collapse.tsx';
import type { CollapseItem } from './collapse.tsx';

/*
 * The parts that the history of a document (document-version-history.tsx) and the history of its inputs
 * (document-inputs-panel.tsx) share: a timeline of entries, each a ghost Collapse with a header of text and subtext,
 * rows of labelled values and a row of action buttons.
 */

export function HistoryPanel({ children }: { children: ReactNode }) {
  return <div className="grid grid-flow-row gap-[30px] pt-[30px] pr-[15px] pb-0 pl-[30px]">{children}</div>;
}

export function HistoryItemDot({ icon }: { icon?: ReactNode }) {
  if (icon) {
    return <div className="text-foreground">{icon}</div>;
  }
  return <div className="size-2.5 rounded-full border-2 border-border-light" />;
}

export function HistoryItemHeader({
  text,
  isOpen,
  subtext
}: {
  text: ReactNode;
  isOpen: boolean;
  subtext?: ReactNode;
}) {
  return (
    <span className="grid grid-flow-row gap-[2px]">
      <div className={cn(isOpen && 'font-bold')}>{text}</div>
      {!!subtext && <div className="text-(length:--oma-font-size-sm) text-foreground-secondary">{subtext}</div>}
    </span>
  );
}

export const historyItemValueClassName = 'text-foreground-secondary';

export function HistoryItemRow({ label, href, children }: { label: ReactNode; href?: string; children: ReactNode }) {
  const valueClassName = cn('ml-[5px]', historyItemValueClassName);
  return (
    <div className="flex flex-wrap text-(length:--oma-font-size-sm)">
      <div>{label}:</div>
      {href ? (
        <a className={valueClassName} href={href}>
          {children}
        </a>
      ) : (
        <div className={valueClassName}>{children}</div>
      )}
    </div>
  );
}

export function HistoryItemActions({ children }: { children: ReactNode }) {
  return <div className="mt-5 grid grid-flow-col justify-start gap-2.5">{children}</div>;
}

export function HistoryItemInfo({ children }: { children: ReactNode }) {
  return <div className="mt-2.5 text-(length:--oma-font-size-sm)">{children}</div>;
}

type HistoryItemProps = {
  item: CollapseItem;
  activeKey?: string[];
  onChange: (keys: string[]) => void;
};

export function HistoryItem({ item, activeKey, onChange }: HistoryItemProps) {
  return (
    <Collapse
      ghost
      flushHeader
      flushContent
      expandIconPosition="end"
      activeKey={activeKey}
      items={[item]}
      onChange={onChange}
    />
  );
}

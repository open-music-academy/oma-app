import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import Markdown from '../../components/markdown.tsx';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { TableOfContentsContent } from './table-of-contents-info.tsx';

// The indentation of a node by its level below the topmost one
const NODE_INDENT_CLASS_NAMES = [
  'pl-0',
  'pl-content',
  'pl-[calc(2*var(--oma-content-padding))]',
  'pl-[calc(3*var(--oma-content-padding))]',
  'pl-[calc(4*var(--oma-content-padding))]',
  'pl-[calc(5*var(--oma-content-padding))]'
];

type HeaderNode = { id: string; text: string; level: number };

export default function TableOfContentsDisplay({ context, content }: SectionDisplayProps<TableOfContentsContent>) {
  const { t } = useTranslation('tableOfContents');
  const [nodes, setNodes] = useState<HeaderNode[]>([]);

  const { minLevel, maxLevel, text } = content;

  useEffect(() => {
    if (context.isPreview) {
      return;
    }

    const nodeList = [...window.document.querySelectorAll<HTMLElement>('[data-header="true"]')]
      .map(element => ({
        id: element.id,
        text: element.textContent,
        level: Number.parseInt(element.tagName.replace(/\D/g, ''), 10) || 0
      }))
      .filter(node => node.level > 0 && node.level >= minLevel && node.level <= maxLevel);

    setNodes(nodeList);
  }, [minLevel, maxLevel, context]);

  const handleNodeClick = (nodeId: string) => {
    setTimeout(() => {
      const minimumTopInPx = 150;
      const nodeTopInPx = document.getElementById(nodeId)?.getBoundingClientRect().top;
      if (nodeTopInPx !== undefined && nodeTopInPx < minimumTopInPx) {
        window.scrollBy({ top: -minimumTopInPx, behavior: 'smooth' });
      }
    }, 50);

    return true;
  };

  return (
    <div className="flex">
      <div className="bg-background-light p-[calc(2*var(--oma-content-padding))]">
        {!!text && <Markdown className="mb-content">{text}</Markdown>}
        {!!context.isPreview && <div className="text-warning-dark">{t('previewWarning')}</div>}
        {!context.isPreview && !!nodes.length && (
          <ul role="list" className="mb-0 p-0 text-(length:--oma-font-size-sm) [list-style:none]">
            {nodes.map(node => (
              <li key={node.id} className={NODE_INDENT_CLASS_NAMES[node.level - minLevel]}>
                <a href={`#${node.id}`} onClick={() => handleNodeClick(node.id)}>
                  {node.text}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

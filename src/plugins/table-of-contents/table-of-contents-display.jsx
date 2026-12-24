import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import Markdown from '../../components/markdown.tsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';

// The indentation of a node by its level below the topmost one (TableOfContentsDisplay-node--indentN)
const NODE_INDENT_CLASS_NAMES = [
  'pl-0',
  'pl-content',
  'pl-[calc(2*var(--oma-content-padding))]',
  'pl-[calc(3*var(--oma-content-padding))]',
  'pl-[calc(4*var(--oma-content-padding))]',
  'pl-[calc(5*var(--oma-content-padding))]'
];

export default function TableOfContentsDisplay({ context, content }) {
  const { t } = useTranslation('tableOfContents');
  const [nodes, setNodes] = useState([]);

  const { minLevel, maxLevel, text } = content;

  useEffect(() => {
    if (context.isPreview) {
      return;
    }

    const nodeList = [...window.document.querySelectorAll('[data-header="true"]')]
      .map(element => ({
        id: element.id,
        text: element.textContent,
        level: Number.parseInt(element.tagName.replace(/\D/g, ''), 10) || null
      }))
      .filter(node => typeof node.level === 'number' && node.level >= minLevel && node.level <= maxLevel);

    setNodes(nodeList);
  }, [minLevel, maxLevel, context]);

  const handleNodeClick = nodeId => {
    setTimeout(() => {
      const minimumTopInPx = 150;
      const nodeTopInPx = document.getElementById(nodeId)?.getBoundingClientRect().top;
      if (nodeTopInPx < minimumTopInPx) {
        window.scrollBy({ top: -minimumTopInPx, behavior: 'smooth' });
      }
    }, 50);

    return true;
  };

  return (
    <div className="TableOfContentsDisplay flex">
      <div className="TableOfContentsDisplay-content bg-background-light p-[calc(2*var(--oma-content-padding))]">
        {!!text && <Markdown className="TableOfContentsDisplay-text mb-content">{text}</Markdown>}
        {!!context.isPreview && (
          <div className="TableOfContentsDisplay-previewWarning text-warning-dark">{t('previewWarning')}</div>
        )}
        {!context.isPreview && !!nodes.length && (
          <ul
            role="list"
            className="TableOfContentsDisplay-nodeList mb-0 p-0 text-(length:--oma-font-size-sm) [list-style:none]"
          >
            {nodes.map(node => (
              <li
                key={node.id}
                className={`TableOfContentsDisplay-node TableOfContentsDisplay-node--indent${node.level - minLevel} ${NODE_INDENT_CLASS_NAMES[node.level - minLevel]}`}
              >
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

TableOfContentsDisplay.propTypes = {
  ...sectionDisplayProps
};

import React from 'react';
import BreakIntoWords from './break-into-words.tsx';

type LiteralUrlLinkProps = {
  href?: string;
  targetBlank?: boolean;
};

function LiteralUrlLink({ href = '', targetBlank = false, ...rest }: LiteralUrlLinkProps) {
  const attributes = targetBlank ? { ...rest, target: '_blank', rel: 'noopener noreferrer' } : rest;

  return (
    <a href={href} {...attributes}>
      <BreakIntoWords>{href}</BreakIntoWords>
    </a>
  );
}

export default LiteralUrlLink;

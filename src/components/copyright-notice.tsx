import React from 'react';
import Markdown from './markdown.tsx';

type CopyrightNoticeProps = {
  value?: string | null;
  // For the rendered Markdown
  markdownClassName?: string;
};

function CopyrightNotice({ value = null, markdownClassName }: CopyrightNoticeProps) {
  return (
    !!value && (
      <div className="pt-5 text-center text-(length:--oma-font-size-sm) leading-narrow-em">
        <Markdown className={markdownClassName}>{value}</Markdown>
      </div>
    )
  );
}

export default CopyrightNotice;

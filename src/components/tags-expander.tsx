import { Tag } from './tag.tsx';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

type TagsExpanderProps = {
  initialTagCount?: number;
  tags: string[];
  small?: boolean;
};

function TagsExpander({ tags, initialTagCount = 10, small = false }: TagsExpanderProps) {
  const { t } = useTranslation('tagsExpander');
  const [isExpanded, setIsExpanded] = useState(false);

  const showExpander = tags.length > initialTagCount + 1;
  const componentClassName = small
    ? 'TagsExpander flex flex-wrap justify-start text-(length:--oma-font-size-sm)'
    : 'TagsExpander flex flex-wrap justify-start';
  const expandLinkClassName = small
    ? 'inline-block h-5 m-[3px] p-[3px] text-[0.9em]'
    : 'inline-block h-5 m-[3px_3px_3px_12px] p-[3px] text-[0.9em]';

  return (
    <div className={componentClassName}>
      {tags
        .filter((_tag, index) => isExpanded || !showExpander || index < initialTagCount)
        .map(tag => (
          <Tag variant="pill" size={small ? 'small' : 'default'} key={tag}>
            {tag}
          </Tag>
        ))}

      {!!showExpander && !!isExpanded && (
        <a className={expandLinkClassName} onClick={() => setIsExpanded(false)}>
          {t('collapse')}
        </a>
      )}
      {!!showExpander && !isExpanded && (
        <a className={expandLinkClassName} onClick={() => setIsExpanded(true)}>
          {t('expand', { count: tags.length - initialTagCount })}
        </a>
      )}
    </div>
  );
}

export default TagsExpander;

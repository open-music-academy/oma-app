import { Tag } from './tag.tsx';
import PropTypes from 'prop-types';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

function TagsExpander({ tags, initialTagCount = 10, small = false }) {
  const { t } = useTranslation('tagsExpander');
  const [isExpanded, setIsExpanded] = useState(false);

  const showExpander = tags.length > initialTagCount + 1;
  const tagClassName = small ? 'Tag Tag--small' : 'Tag';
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
          <Tag className={tagClassName} key={tag}>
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

TagsExpander.propTypes = {
  initialTagCount: PropTypes.number,
  tags: PropTypes.arrayOf(PropTypes.string).isRequired,
  small: PropTypes.bool
};

export default TagsExpander;

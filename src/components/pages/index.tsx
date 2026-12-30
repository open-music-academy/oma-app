import React from 'react';
import { Tag } from '../tag.tsx';
import SearchBar from '../search-bar.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import HomepageTemplate from '../homepage-template.tsx';

type IndexProps = {
  initialState: { tags?: string[]; documentsCount?: number; mediaItemsCount?: number };
};

function Index({ initialState }: IndexProps) {
  const { t } = useTranslation('index');
  const { tags, documentsCount, mediaItemsCount } = initialState;

  const handleSearch = (searchText: string) => {
    window.location.href = routes.getSearchUrl({ query: searchText });
  };

  const handleTagClick = (tag: string) => {
    window.location.href = routes.getSearchUrl({ query: tag });
  };

  const renderTag = (tag: string) => {
    return (
      <div key={tag} className="m-[5px]">
        <Tag variant="pill-inverted" onClick={() => handleTagClick(tag)}>
          {tag}
        </Tag>
      </div>
    );
  };

  return (
    <HomepageTemplate>
      <div className="IndexPage mb-8">
        <SearchBar onSearch={handleSearch} autoFocus />
        {!!documentsCount && !!mediaItemsCount && (
          <div className="mx-0 mt-[7px] mb-[30px] text-center font-light">
            {t('infoText', { documentsCount, mediaItemsCount })}
          </div>
        )}
        {!!tags?.length && (
          <div className="mt-5 flex items-baseline justify-start phone:flex-wrap">
            <div className="mr-2.5 mb-2.5 flex-[1_0_auto] text-inherit">{t('recommendedSearches')}:</div>
            <div className="flex flex-wrap items-baseline px-2.5 py-0">{tags.map(renderTag)}</div>
          </div>
        )}
      </div>
    </HomepageTemplate>
  );
}

export default Index;

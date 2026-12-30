import React, { memo } from 'react';
import TagSelect from '../tag-select.tsx';
import Logger from '../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { useService } from '../container-context.ts';
import { handleApiError } from '../../ui/error-helper.ts';
import DocumentApiClient from '../../api-clients/document-api-client.ts';

const logger = new Logger(import.meta.url);

const DEFAULT_HOMEPAGE_TAGS_SETTINGS_TAGS: string[] = [];

type HomepageTagsSettingsProps = {
  tags?: string[];
  onChange: (tags: string[]) => void;
};

function HomepageTagsSettings({ tags = DEFAULT_HOMEPAGE_TAGS_SETTINGS_TAGS, onChange }: HomepageTagsSettingsProps) {
  const { t } = useTranslation('homepageTagsSettings');

  const documentApiClient = useService(DocumentApiClient);

  const handleTagSuggestionsNeeded = (searchText: string) => {
    return documentApiClient.getDocumentTagSuggestions(searchText).catch(error => {
      handleApiError({ error, logger, t });
      return [];
    });
  };

  return (
    <div className="grid grid-flow-row gap-[15px]">
      <TagSelect
        mode="multiple"
        value={tags}
        minSearchTextLength={1}
        onChange={value => onChange(value as string[])}
        onSuggestionsNeeded={handleTagSuggestionsNeeded}
      />
    </div>
  );
}

export default memo(HomepageTagsSettings);

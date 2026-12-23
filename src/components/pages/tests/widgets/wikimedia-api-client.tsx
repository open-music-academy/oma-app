import React, { useState } from 'react';
import { Input } from '../../../input.tsx';
import { Checkbox } from '../../../checkbox.tsx';
import { Button } from '../../../ui/button.tsx';
import { useService } from '../../../container-context.js';
import { WIKIMEDIA_API_FILE_TYPE } from '../../../../utils/wikimedia-utils.js';
import WikimediaApiClient from '../../../../api-clients/wikimedia-api-client.js';
import { Sample } from '../sample.tsx';
import { Output, Toolbar } from './widget-helpers.tsx';

const FILE_TYPES = Object.values(WIKIMEDIA_API_FILE_TYPE);

// Queries Wikimedia Commons (an external service) as the resource selector does
export default function WikimediaApiClientWidget() {
  const wikimediaApiClient = useService(WikimediaApiClient) as WikimediaApiClient;
  const [query, setQuery] = useState('');
  const [fileTypes, setFileTypes] = useState<string[]>(FILE_TYPES);
  const [result, setResult] = useState('');

  const handleSearchClick = async () => {
    const data = await wikimediaApiClient.queryMediaFiles({ searchText: query, fileTypes });
    // `data.continue.gsroffset`, if set, is the offset of the next page of results
    const canLoadMore = Number.isFinite(data.continue?.gsroffset);
    setResult(`canLoadMore: ${canLoadMore}\n\n${JSON.stringify(data, null, 2)}`);
  };

  return (
    <Sample title="WikimediaApiClient" source="src/api-clients/wikimedia-api-client.js">
      <Toolbar>
        File types:
        <Checkbox.Group options={FILE_TYPES} value={fileTypes} onChange={values => setFileTypes(values as string[])} />
      </Toolbar>
      <Toolbar>
        Search text:
        <Input
          className="w-64"
          aria-label="Search text"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onPressEnter={handleSearchClick}
        />
        <Button disabled={!query} onClick={handleSearchClick}>
          Search
        </Button>
      </Toolbar>
      <Output height="h-100">{result}</Output>
    </Sample>
  );
}

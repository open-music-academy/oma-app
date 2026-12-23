import React, { useState } from 'react';
import { Input } from '../../../input.tsx';
import JsUrlInput from '../../../url-input.jsx';
import JsTagSelect from '../../../tag-select.jsx';
import { Button } from '../../../ui/button.tsx';
import { FileButton } from '../../../file-button.tsx';
import JsLicenseSelect from '../../../license-select.jsx';
import { UploadTrayIcon } from '../../../icons/icons.tsx';
import { SOURCE_TYPE } from '../../../../domain/constants.js';
import { useSessionAwareApiClient } from '../../../../ui/api-helper.js';
import JsLanguageSelect from '../../../localization/language-select.jsx';
import MediaLibraryApiClient from '../../../../api-clients/media-library-api-client.js';
import { untyped } from './widget-helpers.tsx';
import { Sample, SampleSection } from '../sample.tsx';

const UrlInput = untyped(JsUrlInput);
const TagSelect = untyped(JsTagSelect);
const LicenseSelect = untyped(JsLicenseSelect);
const LanguageSelect = untyped(JsLanguageSelect);

const ALLOWED_SOURCE_TYPES = [SOURCE_TYPE.mediaLibrary];

// Picks an item of the local media library, and uploads a new one through the API
export default function MediaLibraryWidget() {
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient) as MediaLibraryApiClient;
  const [url, setUrl] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [licenses, setLicenses] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);

  const handleTagSuggestionsNeeded = (searchText: string) =>
    mediaLibraryApiClient.getMediaLibraryTagSuggestions(searchText).catch(() => []);

  const handleUploadClick = async () => {
    const newItem = await mediaLibraryApiClient.createMediaLibraryItem({
      file,
      allRightsReserved: false,
      shortDescription,
      languages,
      licenses,
      tags
    });
    setUrl(newItem.url);
  };

  return (
    <Sample title="MediaLibrary" source="src/api-clients/media-library-api-client.js">
      <SampleSection title="Select">
        <UrlInput value={url} onChange={setUrl} allowedSourceTypes={ALLOWED_SOURCE_TYPES} />
      </SampleSection>
      <SampleSection title="Upload">
        <div className="grid max-w-[740px] grid-cols-[100px_minmax(0,1fr)] items-center gap-2.5">
          <div>Description:</div>
          <Input.TextArea
            rows={3}
            value={shortDescription}
            onChange={event => setShortDescription(event.target.value)}
          />
          <div>Languages:</div>
          <LanguageSelect multi value={languages} onChange={setLanguages} />
          <div>Licenses:</div>
          <LicenseSelect multi value={licenses} onChange={setLicenses} />
          <div>Tags:</div>
          <TagSelect value={tags} onChange={setTags} onSuggestionsNeeded={handleTagSuggestionsNeeded} />
          <div>File:</div>
          <div className="flex items-center gap-2">
            <FileButton onFiles={files => setFile(files[0] ?? null)}>
              <UploadTrayIcon aria-label="upload" />
              Select file
            </FileButton>
            {file ? <span>{file.name}</span> : null}
          </div>
          <div />
          <div>
            <Button disabled={!file} onClick={handleUploadClick}>
              Upload
            </Button>
          </div>
        </div>
      </SampleSection>
    </Sample>
  );
}

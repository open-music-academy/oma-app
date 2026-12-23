import React, { useState } from 'react';
import JsUrlInput from '../../../url-input.jsx';
import JsResourceSelector from '../../../resource-selector/resource-selector.jsx';
import { SOURCE_TYPE } from '../../../../domain/constants.js';
import { untyped } from './widget-helpers.tsx';
import { Sample, SampleSection } from '../sample.tsx';

const UrlInput = untyped(JsUrlInput);
const ResourceSelector = untyped(JsResourceSelector);

const ALLOWED_SOURCE_TYPES = [SOURCE_TYPE.mediaLibrary, SOURCE_TYPE.roomMedia, SOURCE_TYPE.wikimedia];

export default function ResourceSelectorWidget() {
  const [url, setUrl] = useState('');
  return (
    <Sample
      title="ResourceSelector"
      source="src/components/resource-selector/resource-selector.jsx"
      description="room media come from the first room you own"
    >
      <SampleSection title="Selected URL">
        <UrlInput value={url} onChange={setUrl} />
      </SampleSection>
      <SampleSection title="Dialog content">
        <div className="rounded-sm border-2 border-border p-3">
          <ResourceSelector allowedSourceTypes={ALLOWED_SOURCE_TYPES} initialUrl={url} onSelect={setUrl} />
        </div>
      </SampleSection>
    </Sample>
  );
}

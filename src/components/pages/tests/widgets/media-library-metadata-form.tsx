import React, { useRef, useState } from 'react';
import type { AnyFormApi } from '@tanstack/react-form';
import { submitForm } from '../../../form.tsx';
import { Button } from '../../../ui/button.tsx';
import JsMediaLibraryMetadataForm from '../../../resource-selector/media-library/media-library-metadata-form.jsx';
import { Sample, SampleSection } from '../sample.tsx';
import { Output, Toolbar, untyped } from './widget-helpers.tsx';

const MediaLibraryMetadataForm = untyped(JsMediaLibraryMetadataForm);

export default function MediaLibraryMetadataFormWidget() {
  const formRef = useRef<AnyFormApi | null>(null);
  const [result, setResult] = useState<unknown>(null);

  const handleResetClick = () => {
    formRef.current?.reset();
    setResult(null);
  };

  return (
    <Sample
      title="MediaLibraryMetadataForm"
      source="src/components/resource-selector/media-library/media-library-metadata-form.jsx"
    >
      <SampleSection title="Form">
        <MediaLibraryMetadataForm formRef={formRef} onFinish={setResult} />
        <Toolbar>
          <Button onClick={() => formRef.current && submitForm(formRef.current)}>Submit</Button>
          <Button variant="outline" onClick={handleResetClick}>
            Reset
          </Button>
        </Toolbar>
      </SampleSection>
      <SampleSection title="Result">
        <Output>{result ? JSON.stringify(result, null, 2) : ''}</Output>
      </SampleSection>
    </Sample>
  );
}

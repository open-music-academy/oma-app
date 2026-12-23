import React, { useState } from 'react';
import { toast } from 'sonner';
import JsUrlInput from '../../../url-input.jsx';
import { Button } from '../../../ui/button.tsx';
import ClientConfig from '../../../../bootstrap/client-config.js';
import { useService } from '../../../container-context.js';
import { untyped } from './widget-helpers.tsx';
import { Sample, SampleSection } from '../sample.tsx';

const UrlInput = untyped(JsUrlInput);

// URLs of each source type; the CDN ones point to the local CDN and need not exist
function getSampleUrls(cdnRootUrl: string) {
  return [
    { title: 'YouTube', url: 'https://www.youtube.com/watch?v=221F55VPp2M' },
    { title: 'Wikimedia', url: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Cantaloupes.jpg' },
    { title: 'External', url: 'https://example.com/images/sample.jpg' },
    { title: 'Room media', url: `${cdnRootUrl}/rooms/vmQouBT6CqeWe35STsBvnj/pug-cfAdTfMQ3A9Pbsskv79Sms.jpeg` },
    { title: 'Media library', url: `${cdnRootUrl}/media-library/dog-eAyeL9Z3QQXDXGMm4U636M.jpg` }
  ];
}

export default function UrlInputWidget() {
  const { cdnRootUrl } = useService(ClientConfig) as { cdnRootUrl: string };
  const [value, setValue] = useState('');

  const handleCopyClick = async (url: string) => {
    await window.navigator.clipboard.writeText(url);
    toast.success('Copied to clipboard');
  };

  return (
    <Sample title="UrlInput" source="src/components/url-input.jsx">
      <SampleSection title="Sample URLs">
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-2 justify-self-start">
          {getSampleUrls(cdnRootUrl).map(({ title, url }) => (
            <React.Fragment key={title}>
              <Button variant="outline" size="sm" onClick={() => setValue(url)}>
                Set {title}
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleCopyClick(url)}>
                Copy
              </Button>
              <code className="truncate text-xs">{url}</code>
            </React.Fragment>
          ))}
        </div>
      </SampleSection>
      <SampleSection title="Input">
        <UrlInput value={value} onChange={setValue} />
      </SampleSection>
    </Sample>
  );
}

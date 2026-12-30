import React, { useState } from 'react';
import { Slider } from '../../../slider.tsx';
import JsUrlInput from '../../../url-input.tsx';
import MusicXmlDocument from '../../../music-xml-document.tsx';
import { Sample } from '../sample.tsx';
import { Toolbar, untyped } from './widget-helpers.tsx';

const UrlInput = untyped(JsUrlInput);

// Renders a MusicXML file (.xml or .mxl) chosen from the local media library or given as a URL
export default function MusicXmlDocumentWidget() {
  const [url, setUrl] = useState('');
  const [zoom, setZoom] = useState(1);
  return (
    <Sample title="MusicXmlDocument" source="src/components/music-xml-document.tsx">
      <Toolbar>
        <div className="min-w-80 flex-1">
          <UrlInput value={url} onChange={setUrl} />
        </div>
        Zoom:
        <Slider
          className="w-50"
          min={0.5}
          max={1.5}
          step={0.05}
          value={zoom}
          onChange={value => setZoom(value as number)}
        />
      </Toolbar>
      <MusicXmlDocument url={url} zoom={zoom} />
    </Sample>
  );
}

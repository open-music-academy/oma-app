import React, { useRef, useState } from 'react';
import JsImageEditor from '../../../image-editor.jsx';
import { Button } from '../../../ui/button.tsx';
import { FileButton } from '../../../file-button.tsx';
import { UploadTrayIcon } from '../../../icons/icons.tsx';
import { Sample } from '../sample.tsx';
import { Toolbar, untyped } from './widget-helpers.tsx';

const ImageEditor = untyped(JsImageEditor);

type ImageEditorApi = { getCroppedFile: () => Promise<File> };

// Crops a local image file, as the media library's upload does
export default function ImageEditorWidget() {
  const editorRef = useRef<ImageEditorApi | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isCropped, setIsCropped] = useState(false);

  const handleDownloadClick = async () => {
    const croppedFile = await editorRef.current?.getCroppedFile();
    if (croppedFile) {
      window.open(URL.createObjectURL(croppedFile), '_blank');
    }
  };

  return (
    <Sample title="ImageEditor" source="src/components/image-editor.jsx">
      <Toolbar>
        <FileButton
          accept="image/*"
          onFiles={files => {
            setFile(files[0] ?? null);
            setIsCropped(false);
          }}
        >
          <UploadTrayIcon aria-label="upload" />
          Select an image
        </FileButton>
        <Button variant="outline" disabled={!file} onClick={handleDownloadClick}>
          Open the result
        </Button>
        {file ? (
          <span>
            {file.name} · cropped: {String(isCropped)}
          </span>
        ) : null}
      </Toolbar>
      {file ? (
        <div className="h-[50vh]">
          <ImageEditor
            key={`${file.name}-${file.lastModified}`}
            file={file}
            editorRef={editorRef}
            onCrop={(data: { isCropped: boolean }) => setIsCropped(data.isCropped)}
          />
        </div>
      ) : null}
    </Sample>
  );
}

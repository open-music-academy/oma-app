import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type Cropper from 'cropperjs';
import { useTranslation } from 'react-i18next';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import JsDimensionsProvider from './dimensions-provider.jsx';
import { IMAGE_OPTIMIZATION_QUALITY, IMAGE_OPTIMIZATION_THRESHOLD_WIDTH } from '../domain/constants.js';
import {
  IconArrowAutofitHeight,
  IconArrowAutofitWidth,
  IconRotate,
  IconRotateClockwise,
  IconRefresh,
  IconZoomIn,
  IconZoomOut
} from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

// An editor that crops, zooms, rotates and flips an image file with Cropper.js (loaded on first use); `editorRef`
// gives the parent `getCroppedFile`, which renders the result as a file of the original type.

// The provider is JavaScript: it renders its child function with the size of its container
const DimensionsProvider = JsDimensionsProvider as unknown as (props: {
  children: (dimensions: { containerWidth: number; containerHeight: number }) => ReactNode;
}) => ReactNode;

export type ImageEditorApi = {
  getCroppedFile: (maxWidth?: number, quality?: number) => Promise<File>;
};

export type ImageEditorCropData = {
  naturalHeight: number;
  naturalWidth: number;
  cropHeight: number;
  cropWidth: number;
  cropX: number;
  cropY: number;
  rotate: number;
  scaleX: number;
  scaleY: number;
  isCropped: boolean;
};

type ImageEditorProps = {
  file?: File | null;
  editorRef: RefObject<ImageEditorApi | null>;
  onCrop?: (data: ImageEditorCropData) => void;
};

type CropperAction = 'reset' | 'zoom' | 'rotate' | 'scaleX' | 'scaleY';

const DEFAULT_CROPPER_OPTIONS = {
  viewMode: 1 as const,
  autoCropArea: 1
};

function ImageEditor({ file = null, editorRef, onCrop = noop }: ImageEditorProps) {
  const { t } = useTranslation('imageEditor');
  const onCropRef = useRef<ImageEditorProps['onCrop'] | null>(null);
  const cropperImageRef = useRef<HTMLImageElement | null>(null);
  const cropperInstanceRef = useRef<Cropper | null>(null);
  const [cropperModule, setCropperModule] = useState<typeof import('cropperjs') | null>(null);

  editorRef.current = {
    getCroppedFile: async (maxWidth = IMAGE_OPTIMIZATION_THRESHOLD_WIDTH, quality = IMAGE_OPTIMIZATION_QUALITY) => {
      if (!cropperInstanceRef.current || !file) {
        throw new Error('No image to crop');
      }
      const canvas = cropperInstanceRef.current.getCroppedCanvas({
        maxWidth,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      });
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          result => {
            result ? resolve(result) : reject(new Error('Image cannot be rendered'));
          },
          file.type,
          quality
        );
      });
      return new File([blob], file.name, { type: file.type || 'image/png' });
    }
  };

  onCropRef.current = onCrop;

  const cleanUp = useCallback(() => {
    if (cropperImageRef.current) {
      const oldUrl = cropperImageRef.current.src;
      cropperImageRef.current.src = '';
      URL.revokeObjectURL(oldUrl);
    }
    if (cropperInstanceRef.current) {
      cropperInstanceRef.current.destroy();
      cropperInstanceRef.current = null;
    }
  }, []);

  useEffect(() => {
    import('cropperjs').then(setCropperModule);
    return () => cleanUp();
  }, [cleanUp]);

  useEffect(() => {
    if (!cropperModule) {
      return;
    }

    cleanUp();

    const image = cropperImageRef.current;
    if (file && image) {
      const { default: CropperClass } = cropperModule;
      image.src = URL.createObjectURL(file);
      cropperInstanceRef.current = new CropperClass(image, {
        ...DEFAULT_CROPPER_OPTIONS,
        crop: () => {
          const cropper = cropperInstanceRef.current;
          if (!cropper) {
            return;
          }
          const imageData = cropper.getImageData();
          const cropData = cropper.getData(true);
          const eventData = {
            naturalHeight: imageData.naturalHeight || 0,
            naturalWidth: imageData.naturalWidth || 0,
            cropHeight: cropData.height || 0,
            cropWidth: cropData.width || 0,
            cropX: cropData.x || 0,
            cropY: cropData.y || 0,
            rotate: cropData.rotate || 0,
            scaleX: cropData.scaleX || 0,
            scaleY: cropData.scaleY || 0
          };

          const isUnchanged =
            eventData.naturalHeight === eventData.cropHeight
            && eventData.naturalWidth === eventData.cropWidth
            && eventData.cropX === 0
            && eventData.cropY === 0
            && eventData.rotate === 0
            && eventData.scaleX === 1
            && eventData.scaleY === 1;

          onCropRef.current?.({ ...eventData, isCropped: !isUnchanged });
        }
      });
    }
  }, [cropperModule, file, cleanUp]);

  const handleCropperAction = (action: CropperAction, value = 0) => {
    const cropper = cropperInstanceRef.current;
    if (!cropper) {
      return;
    }

    // Zooming and rotating in a view mode above 0 would move the image out of the crop box: the box is reset
    const resetSelection = (action === 'zoom' || action === 'rotate') && DEFAULT_CROPPER_OPTIONS.viewMode > 0;
    if (resetSelection) {
      cropper.clear();
    }

    switch (action) {
      case 'reset':
        cropper.reset();
        break;
      case 'zoom':
        cropper.zoom(value);
        break;
      case 'rotate':
        cropper.rotate(value);
        break;
      case 'scaleX':
        cropper.scaleX(value * cropper.getData().scaleX);
        break;
      case 'scaleY':
        cropper.scaleY(value * cropper.getData().scaleY);
        break;
      default:
        break;
    }

    if (resetSelection) {
      cropper.crop();
    }
  };

  return (
    <div className="grid h-full grid-cols-[100%] grid-rows-[1fr_auto] p-1">
      <div className="h-full overflow-hidden">
        <DimensionsProvider>
          {({ containerHeight }) => <img alt="" ref={cropperImageRef} style={{ height: containerHeight }} />}
        </DimensionsProvider>
      </div>
      <div className="text-center">
        <Tooltip title={t('common:reset')}>
          <Button aria-label="Reset" variant="link" onClick={() => handleCropperAction('reset')} size="icon">
            <IconRefresh />
          </Button>
        </Tooltip>
        <Tooltip title={t('zoomIn')}>
          <Button aria-label="Zoom in" variant="link" onClick={() => handleCropperAction('zoom', 0.1)} size="icon">
            <IconZoomIn />
          </Button>
        </Tooltip>
        <Tooltip title={t('zoomOut')}>
          <Button aria-label="Zoom out" variant="link" onClick={() => handleCropperAction('zoom', -0.1)} size="icon">
            <IconZoomOut />
          </Button>
        </Tooltip>
        <Tooltip title={t('rotateRight')}>
          <Button
            aria-label="Rotate right"
            variant="link"
            onClick={() => handleCropperAction('rotate', 90)}
            size="icon"
          >
            <IconRotateClockwise />
          </Button>
        </Tooltip>
        <Tooltip title={t('rotateLeft')}>
          <Button
            aria-label="Rotate left"
            variant="link"
            onClick={() => handleCropperAction('rotate', -90)}
            size="icon"
          >
            <IconRotate />
          </Button>
        </Tooltip>
        <Tooltip title={t('scaleX')}>
          <Button
            aria-label="Flip horizontally"
            variant="link"
            onClick={() => handleCropperAction('scaleX', -1)}
            size="icon"
          >
            <IconArrowAutofitWidth />
          </Button>
        </Tooltip>
        <Tooltip title={t('scaleY')}>
          <Button
            aria-label="Flip vertically"
            variant="link"
            onClick={() => handleCropperAction('scaleY', -1)}
            size="icon"
          >
            <IconArrowAutofitHeight />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}

export default ImageEditor;

import classNames from 'classnames';
import deepEqual from 'fast-deep-equal';
import Logger from '../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { cssUrl } from '../../utils/css-utils.ts';
import useDimensionsNs from 'react-cool-dimensions';
import { handleError } from '../../ui/error-helper.ts';
import HttpClient from '../../api-clients/http-client.ts';
import React, { useEffect, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.ts';
import { drawImageToCanvas } from '../../utils/image-utils.ts';
import { useService } from '../../components/container-context.js';
import { isInternalSourceType } from '../../utils/source-utils.ts';
import { confirmWhiteboardReset } from '../../components/confirmation-dialogs.jsx';
import { Canvas, Circle, Group, Line, PencilBrush, Rect, Textbox, Triangle } from './fabric-classes.ts';
import {
  DEFAULT_STROKE_COLOR,
  FONT_SIZE,
  MODE,
  STROKE_WIDTH,
  TRANSPARENT_FILL_COLOR,
  WhiteboardToolbar
} from './whiteboard-toolbar.tsx';
import type { ToolbarMode } from './whiteboard-toolbar.tsx';

// CommonJS: Node gives the module object, esbuild the function
const useDimensions = (useDimensionsNs as unknown as { default?: typeof useDimensionsNs }).default || useDimensionsNs;

const logger = new Logger(import.meta.url);

// What the canvas library saves; the application passes it on as it is
export type CanvasData = Record<string, unknown>;

type WhiteboardCanvasProps = {
  data?: CanvasData | null;
  disabled: boolean;
  viewportWidth: number;
  viewportHeight: number;
  backgroundImageUrl?: string | null;
  isBorderVisible: boolean;
  onChange: (data: CanvasData) => void;
};

export function WhiteboardCanvas({
  data = null,
  disabled,
  viewportWidth,
  viewportHeight,
  backgroundImageUrl = null,
  isBorderVisible,
  onChange
}: WhiteboardCanvasProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isLoadingData = useRef(false);
  const [canvas, setCanvas] = useState<Canvas>();
  const httpClient = useService(HttpClient) as HttpClient;
  const { t } = useTranslation('whiteboard');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [fontSize, setFontSize] = useState<number>(FONT_SIZE.medium);
  const [toolbarMode, setToolbarMode] = useState<ToolbarMode>(MODE.select);
  const [fillColor, setFillColor] = useState(TRANSPARENT_FILL_COLOR);
  const [strokeWidth, setStrokeWidth] = useState<number>(STROKE_WIDTH.medium);
  const [strokeColor, setStrokeColor] = useState(DEFAULT_STROKE_COLOR);
  const { observe: dimensionsContainerRef, width: containerWidth } = useDimensions();
  const [canvasViewportInfo, setCanvasViewportInfo] = useState({ width: 0, height: 0, scale: 1, offset: 0 });

  useEffect(() => {
    if (!canvasRef.current || !parentRef.current) {
      return () => {};
    }

    const newCanvas = new Canvas(canvasRef.current, {
      selectionLineWidth: 2,
      isDrawingMode: false
    });
    newCanvas.freeDrawingBrush = new PencilBrush(newCanvas);

    setToolbarMode(MODE.select);

    const handleCanvasChange = () => {
      if (!isLoadingData.current) {
        const newCanvasData = newCanvas.toDatalessJSON();
        onChange(newCanvasData);
      }
    };

    newCanvas.on('object:added', handleCanvasChange);
    newCanvas.on('object:removed', handleCanvasChange);
    newCanvas.on('object:modified', handleCanvasChange);

    newCanvas.setDimensions({ width: 0, height: 0 });
    newCanvas.renderAll();

    const onKeydown = (event: KeyboardEvent) => {
      if (!newCanvas) {
        return;
      }

      if (event.code === 'Delete' || event.code === 'Backspace') {
        const activeObjects = newCanvas.getActiveObjects();
        if (activeObjects.length && !(activeObjects[0] as Textbox).isEditing) {
          newCanvas.remove(...activeObjects);
        }
      }
    };

    document.addEventListener('keydown', onKeydown, false);
    setCanvas(newCanvas);

    return () => {
      newCanvas.off('object:added', handleCanvasChange);
      newCanvas.off('object:removed', handleCanvasChange);
      newCanvas.off('object:modified', handleCanvasChange);

      document.removeEventListener('keydown', onKeydown, false);
      newCanvas.dispose();
    };
  }, [canvasRef, parentRef, disabled, onChange]);

  useEffect(() => {
    if (!canvas || canvas.disposed) {
      return () => {};
    }

    const abortController = new AbortController();

    if (!data) {
      isLoadingData.current = true;
      canvas.clear();
      isLoadingData.current = false;
    }

    if (data && !deepEqual(data, canvas.toDatalessJSON())) {
      isLoadingData.current = true;
      (async () => {
        try {
          await canvas.loadFromJSON(data, undefined, { signal: abortController.signal });
          canvas.renderAll();
          isLoadingData.current = false;
        } catch (error) {
          if (!abortController.signal.aborted) {
            isLoadingData.current = false;
            handleError({ message: (error as Error).message, error, logger, t });
          }
        }
      })();
    }

    return () => {
      abortController.abort();
      isLoadingData.current = false;
    };
  }, [canvas, data, t]);

  useEffect(() => {
    const pixelsLeftWhenInNaturalScale = containerWidth - viewportWidth;
    const isOffByOnlyFewPixels = pixelsLeftWhenInNaturalScale >= 0 && pixelsLeftWhenInNaturalScale < 10;
    const newViewportInfo = isOffByOnlyFewPixels
      ? {
          width: viewportWidth,
          height: viewportHeight,
          scale: 1,
          offset: Math.round(pixelsLeftWhenInNaturalScale / 2)
        }
      : {
          width: Math.round(containerWidth),
          height: Math.round(containerWidth / (viewportWidth / viewportHeight)),
          scale: containerWidth / viewportWidth,
          offset: 0
        };
    setCanvasViewportInfo(newViewportInfo);
  }, [canvas, containerWidth, viewportWidth, viewportHeight]);

  useEffect(() => {
    if (canvas && !canvas.disposed) {
      canvas.setDimensions({ width: canvasViewportInfo.width, height: canvasViewportInfo.height });
      canvas.setViewportTransform([canvasViewportInfo.scale, 0, 0, canvasViewportInfo.scale, 0, 0]);
      canvas.renderAll();
    }
  }, [canvas, canvasViewportInfo]);

  // The toolbar is used only after the canvas was created
  const loadedCanvas = canvas as Canvas;

  const handleToolbarModeChange = (newToolbarMode: ToolbarMode) => {
    setToolbarMode(newToolbarMode);

    if (newToolbarMode === MODE.select) {
      loadedCanvas.isDrawingMode = false;
      loadedCanvas.discardActiveObject();
      loadedCanvas.renderAll();
    }

    if (newToolbarMode === MODE.freeDraw) {
      loadedCanvas.isDrawingMode = true;
      (loadedCanvas.freeDrawingBrush as PencilBrush).width = strokeWidth;
      (loadedCanvas.freeDrawingBrush as PencilBrush).color = strokeColor;
    }
  };

  const handleTextClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const textbox = new Textbox(t('text'), {
      fill: strokeColor,
      fontSize
    });

    loadedCanvas.centerObject(textbox);
    loadedCanvas.add(textbox);
    loadedCanvas.renderAll();
  };

  const handleLineClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const line = new Line([50, 100, 200, 100], {
      strokeWidth,
      stroke: strokeColor
    });

    loadedCanvas.centerObject(line);
    loadedCanvas.add(line);
    loadedCanvas.renderAll();
  };

  const handleArrowClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const triangle = new Triangle({
      strokeWidth,
      stroke: strokeColor,
      fill: strokeColor,
      width: 10,
      height: 15,
      left: 235,
      top: 65,
      angle: 90
    });

    const line = new Line([50, 100, 200, 100], {
      strokeWidth,
      stroke: strokeColor,
      left: 75,
      top: 70
    });

    const arrow = new Group([line, triangle]);

    loadedCanvas.centerObject(arrow);
    loadedCanvas.add(arrow);
    loadedCanvas.renderAll();
  };

  const handleRectangleClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const rectangle = new Rect({
      strokeWidth,
      stroke: strokeColor,
      fill: fillColor,
      width: 100,
      height: 100
    });

    loadedCanvas.centerObject(rectangle);
    loadedCanvas.add(rectangle);
    loadedCanvas.renderAll();
  };

  const handleCircleClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const circle = new Circle({
      strokeWidth,
      stroke: strokeColor,
      fill: fillColor,
      radius: 70
    });

    loadedCanvas.centerObject(circle);
    loadedCanvas.add(circle);
    loadedCanvas.renderAll();
  };

  const handleTriangleClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const triangle = new Triangle({
      stroke: strokeColor,
      strokeWidth,
      fill: fillColor,
      width: 100,
      height: 100
    });

    loadedCanvas.centerObject(triangle);
    loadedCanvas.add(triangle);
    loadedCanvas.renderAll();
  };

  const handleEraseClick = () => {
    setToolbarMode(MODE.select);
    loadedCanvas.isDrawingMode = false;

    const activeObjects = loadedCanvas.getActiveObjects();
    if (activeObjects.length && !(activeObjects[0] as Textbox).isEditing) {
      loadedCanvas.remove(...activeObjects);
    }
  };

  const handleFontSizeChange = (newFontSize: number) => {
    setFontSize(newFontSize);
    const activeObjects = loadedCanvas.getActiveObjects();

    if (activeObjects.length) {
      activeObjects.forEach(activeObject => {
        activeObject.set('fontSize', newFontSize);
      });
      loadedCanvas.renderAll();
      loadedCanvas.fire('object:modified');
    }
  };

  const handleStrokeWidthChange = (newStrokeWidth: number) => {
    setStrokeWidth(newStrokeWidth);
    const activeObjects = loadedCanvas.getActiveObjects();

    if (loadedCanvas.isDrawingMode) {
      (loadedCanvas.freeDrawingBrush as PencilBrush).width = newStrokeWidth;
    }

    if (activeObjects.length) {
      activeObjects.forEach(activeObject => {
        const isArrow = activeObject.type === 'group';
        if (isArrow) {
          (activeObject as Group).getObjects().forEach(arrowPart => {
            arrowPart.set('strokeWidth', newStrokeWidth);
          });
        } else if (activeObject.type !== 'textbox') {
          activeObject.set('strokeWidth', newStrokeWidth);
        }
      });
      loadedCanvas.renderAll();
      loadedCanvas.fire('object:modified');
    }
  };

  const handleStrokeColorChange = (newStrokeColor: string) => {
    setStrokeColor(newStrokeColor);
    const activeObjects = loadedCanvas.getActiveObjects();

    if (loadedCanvas.isDrawingMode) {
      (loadedCanvas.freeDrawingBrush as PencilBrush).color = newStrokeColor;
    }

    if (activeObjects.length) {
      activeObjects.forEach(activeObject => {
        const isArrow = activeObject.type === 'group';
        if (isArrow) {
          (activeObject as Group).getObjects().forEach(arrowPart => {
            arrowPart.set('stroke', newStrokeColor);
            if (arrowPart.type === 'triangle') {
              arrowPart.set('fill', newStrokeColor);
            }
          });
        } else if (activeObject.type === 'textbox') {
          activeObject.set('fill', newStrokeColor);
        } else {
          activeObject.set('stroke', newStrokeColor);
        }
      });
      loadedCanvas.renderAll();
      loadedCanvas.fire('object:modified');
    }
  };

  const handleFillColorChange = (newFillColor: string) => {
    setFillColor(newFillColor);

    const activeObjects = loadedCanvas.getActiveObjects();

    if (activeObjects.length) {
      activeObjects.forEach(activeObject => {
        if (activeObject.type !== 'textbox') {
          activeObject.set('fill', newFillColor);
        }
      });
      loadedCanvas.renderAll();
      loadedCanvas.fire('object:modified');
    }
  };

  const handleFillColorRemove = () => {
    handleFillColorChange(TRANSPARENT_FILL_COLOR);
  };

  const handleResetClick = () => {
    confirmWhiteboardReset(t, () => {
      loadedCanvas.clear();
    });
  };

  const handleExportImageClick = async () => {
    let whiteboardContentImageUrl = null;
    let mergedImagePngUrl = null;

    try {
      const targetCanvas = window.document.createElement('canvas');
      targetCanvas.width = loadedCanvas.width;
      targetCanvas.height = loadedCanvas.height;

      const withCredentials = isInternalSourceType({
        url: backgroundImageUrl ?? undefined,
        cdnRootUrl: clientConfig.cdnRootUrl
      });
      await drawImageToCanvas(backgroundImageUrl, targetCanvas, withCredentials);

      whiteboardContentImageUrl = loadedCanvas.toDataURL({ format: 'png', multiplier: 1 });
      await drawImageToCanvas(whiteboardContentImageUrl, targetCanvas);

      mergedImagePngUrl = targetCanvas.toDataURL('image/png');

      httpClient.download(mergedImagePngUrl, 'whiteboard.png');
    } catch (error) {
      handleError({ message: (error as Error).message, error, logger, t });
    } finally {
      if (whiteboardContentImageUrl) {
        URL.revokeObjectURL(whiteboardContentImageUrl);
      }
      if (mergedImagePngUrl) {
        URL.revokeObjectURL(mergedImagePngUrl);
      }
    }
  };

  return (
    <div>
      <div
        ref={dimensionsContainerRef}
        className={classNames('relative', {
          'cursor-not-allowed': disabled
        })}
        style={{ height: canvasViewportInfo.height }}
      >
        <div
          ref={parentRef}
          className={classNames(
            'absolute top-0 border bg-contain bg-center bg-no-repeat',
            { 'border-border-dark': isBorderVisible },
            { 'border-transparent': !isBorderVisible },
            { 'pointer-events-none': disabled }
          )}
          style={{
            left: canvasViewportInfo.offset,
            width: canvasViewportInfo.width,
            height: canvasViewportInfo.height,
            backgroundImage: backgroundImageUrl ? cssUrl(backgroundImageUrl) : 'none'
          }}
        >
          <canvas ref={canvasRef} />
        </div>
      </div>

      {!disabled && (
        <WhiteboardToolbar
          mode={toolbarMode}
          fontSize={fontSize}
          strokeWidth={strokeWidth}
          strokeColor={strokeColor}
          fillColor={fillColor}
          onModeChange={handleToolbarModeChange}
          onTextClick={handleTextClick}
          onLineClick={handleLineClick}
          onArrowClick={handleArrowClick}
          onRectangleClick={handleRectangleClick}
          onTriangleClick={handleTriangleClick}
          onCircleClick={handleCircleClick}
          onEraseClick={handleEraseClick}
          onFontSizeChange={handleFontSizeChange}
          onStrokeWidthChange={handleStrokeWidthChange}
          onStrokeColorChange={handleStrokeColorChange}
          onFillColorChange={handleFillColorChange}
          onFillColorRemove={handleFillColorRemove}
          onResetClick={handleResetClick}
          onExportImageClick={handleExportImageClick}
        />
      )}
    </div>
  );
}

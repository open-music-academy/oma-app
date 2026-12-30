import React, { useEffect, useRef } from 'react';
import { drawWaveform } from './audio-waveform-utils.ts';
import {
  DEFAULT_WAVEFORM_BACKGROUND_COLOR,
  DEFAULT_WAVEFORM_BASELINE_COLOR,
  DEFAULT_WAVEFORM_HEIGHT,
  DEFAULT_WAVEFORM_PEN_COLOR,
  DEFAULT_WAVEFORM_PEN_WIDTH,
  DEFAULT_WAVEFORM_SMOOTHING,
  DEFAULT_WAVEFORM_WIDTH
} from './constants.ts';

const MOUSE_EVENT_BUTTON_PRIMARY = 0;
const MOUSE_EVENT_BUTTONS_PRIMARY = 1;

type WaveformOptions = {
  width: number;
  height: number;
  penWidth: number;
  smoothing: boolean;
  penColor: string;
  baselineColor: string;
  backgroundColor: string;
};

export type WaveformApi = { clear: () => void };

class Wavedrawer implements WaveformApi {
  _canvas: HTMLCanvasElement;

  _options: WaveformOptions;

  _peaks: number[];

  constructor(element: HTMLElement, options: Partial<WaveformOptions> = {}) {
    const canvas = element.ownerDocument.createElement('canvas');
    canvas.setAttribute('style', 'display: block; cursor: crosshair;');
    element.replaceChildren(canvas);

    this._canvas = canvas;

    this._options = {
      width: DEFAULT_WAVEFORM_WIDTH,
      height: DEFAULT_WAVEFORM_HEIGHT,
      penWidth: DEFAULT_WAVEFORM_PEN_WIDTH,
      smoothing: DEFAULT_WAVEFORM_SMOOTHING,
      penColor: DEFAULT_WAVEFORM_PEN_COLOR,
      baselineColor: DEFAULT_WAVEFORM_BASELINE_COLOR,
      backgroundColor: DEFAULT_WAVEFORM_BACKGROUND_COLOR,
      ...options
    };

    this._peaks = Array.from({ length: this._options.width }, () => 0);

    this._initCanvas();
    this._draw();
  }

  setOptions(options: Partial<WaveformOptions>) {
    const newOptions = { ...this._options, ...options };
    const renderCriticalOptions = ['width', 'height', 'penColor', 'baselineColor', 'backgroundColor'] as const;
    const needsRerendering = renderCriticalOptions.some(key => newOptions[key] !== this._options[key]);

    this._options = newOptions;

    if (this._options.width !== this._peaks.length) {
      // Adjust peaks array size to changed component width
      const oldPeaks = this._peaks;
      const factor = oldPeaks.length / this._options.width;
      const mapIndex = (index: number) => Math.max(0, Math.min(oldPeaks.length - 1, Math.round(index * factor)));
      this._peaks = Array.from({ length: this._options.width }, (_, index) => oldPeaks[mapIndex(index)]);
    }

    if (needsRerendering) {
      this._canvas.width = this._options.width;
      this._canvas.height = this._options.height;
      this._draw();
    }
  }

  clear() {
    this._peaks = Array.from({ length: this._options.width }, () => 0);
    this._draw();
  }

  destroy() {
    this._canvas.onmousedown = null;
    this._canvas.onmousemove = null;
    this._canvas.remove();
  }

  _initCanvas() {
    this._canvas.width = this._options.width;
    this._canvas.height = this._options.height;
    this._canvas.onmousedown = event => {
      if (event.button === MOUSE_EVENT_BUTTON_PRIMARY) {
        this._handleUserDraw(event.offsetX, event.offsetY);
      }
    };
    this._canvas.onmousemove = event => {
      if (event.buttons === MOUSE_EVENT_BUTTONS_PRIMARY) {
        this._handleUserDraw(event.offsetX, event.offsetY);
      }
    };
  }

  _handleUserDraw(canvasX: number, canvasY: number) {
    const newPeakValue = (Math.abs(this._options.height / 2 - canvasY) * 2) / this._options.height;

    const startX = Math.round(canvasX - this._options.penWidth / 2);
    const stopX = startX + this._options.penWidth;

    for (let x = startX; x <= stopX; x += 1) {
      if (x > 0 && x < this._options.width) {
        this._peaks[x] = newPeakValue;
      }
    }

    if (this._options.smoothing) {
      if (startX > 0) {
        const oldPeakValue = this._peaks[startX - 1];
        this._peaks[startX - 1] = oldPeakValue + (newPeakValue - oldPeakValue) / 2;
      }
      if (stopX < this._options.width) {
        const oldPeakValue = this._peaks[stopX + 1];
        this._peaks[stopX + 1] = oldPeakValue + (newPeakValue - oldPeakValue) / 2;
      }
    }

    this._draw();
  }

  _draw() {
    drawWaveform({
      canvas: this._canvas,
      peaks: this._peaks,
      width: this._options.width,
      height: this._options.height,
      penColor: this._options.penColor,
      baselineColor: this._options.baselineColor,
      backgroundColor: this._options.backgroundColor
    });
  }
}

type AudioWaveformCanvasProps = Partial<WaveformOptions> & {
  apiRef?: { current: WaveformApi | null } | null;
};

function AudioWaveformCanvas({
  apiRef = null,
  backgroundColor = DEFAULT_WAVEFORM_BACKGROUND_COLOR,
  baselineColor = DEFAULT_WAVEFORM_BASELINE_COLOR,
  height = DEFAULT_WAVEFORM_HEIGHT,
  penColor = DEFAULT_WAVEFORM_PEN_COLOR,
  penWidth = DEFAULT_WAVEFORM_PEN_WIDTH,
  smoothing = DEFAULT_WAVEFORM_SMOOTHING,
  width = DEFAULT_WAVEFORM_WIDTH
}: AudioWaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavedrawerRef = useRef<Wavedrawer | null>(null);

  useEffect(() => {
    const options = { width, height, penWidth, smoothing, penColor, baselineColor, backgroundColor };
    if (wavedrawerRef.current) {
      wavedrawerRef.current.setOptions(options);
    } else {
      wavedrawerRef.current = new Wavedrawer(containerRef.current as HTMLDivElement, options);
      if (apiRef) {
        apiRef.current = wavedrawerRef.current;
      }
    }
  }, [
    containerRef,
    wavedrawerRef,
    apiRef,
    backgroundColor,
    baselineColor,
    height,
    penColor,
    penWidth,
    smoothing,
    width
  ]);

  useEffect(() => {
    return () => wavedrawerRef.current?.destroy();
  }, [wavedrawerRef]);

  return <div ref={containerRef} />;
}

export default AudioWaveformCanvas;

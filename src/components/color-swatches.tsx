import React from 'react';
import { getContrastingTextColor } from '../utils/color-utils.ts';

type ColorSwatchesProps = {
  color?: string | null;
  // Each inner list is shown as a column
  colors: string[][];
  width: number;
  onChange: (color: string) => void;
};

const CHECK_ICON_PATH = 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z';

function ColorSwatches({ color = null, colors, width, onChange }: ColorSwatchesProps) {
  const selectedColor = color?.toLowerCase();

  const renderSwatch = (swatchColor: string) => {
    const isSelected = swatchColor.toLowerCase() === selectedColor;
    return (
      <button
        key={swatchColor}
        type="button"
        title={swatchColor}
        aria-pressed={isSelected}
        className="ColorSwatches-swatch"
        style={{ backgroundColor: swatchColor, color: getContrastingTextColor(swatchColor) }}
        onClick={() => onChange(swatchColor)}
      >
        {isSelected && (
          <svg className="ColorSwatches-check" viewBox="0 0 24 24" aria-hidden="true">
            <path d={CHECK_ICON_PATH} />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div className="ColorSwatches" style={{ width }}>
      {colors.map(columnColors => (
        <div key={columnColors.join()} className="ColorSwatches-column">
          {columnColors.map(renderSwatch)}
        </div>
      ))}
    </div>
  );
}

export default ColorSwatches;

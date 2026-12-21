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
        className="m-[0_0_1px] block h-[24px] w-[40px] cursor-pointer p-[0_0_0_8px] [border:none] first:rounded-[2px_2px_0_0] last:rounded-[0_0_2px_2px] focus-visible:[outline:2px_solid_var(--oma-primary)] focus-visible:outline-offset-1"
        style={{ backgroundColor: swatchColor, color: getContrastingTextColor(swatchColor) }}
        onClick={() => onChange(swatchColor)}
      >
        {isSelected && (
          <svg className="block size-[24px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d={CHECK_ICON_PATH} />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div
      className="ColorSwatches box-border flex h-[240px] flex-wrap content-start overflow-y-scroll rounded-[2px] bg-[#fff] p-[16px_0_6px_16px] [box-shadow:0_2px_10px_rgba(0,0,0,0.12),0_2px_5px_rgba(0,0,0,0.16)]"
      style={{ width }}
    >
      {colors.map(columnColors => (
        <div key={columnColors.join()} className="mr-2.5 w-[40px] pb-2.5">
          {columnColors.map(renderSwatch)}
        </div>
      ))}
    </div>
  );
}

export default ColorSwatches;

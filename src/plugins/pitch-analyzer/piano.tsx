import React, { useState } from 'react';
import { cn } from 'cn';

const WHITE_KEYS = [
  { note: 'C', label: 'C', abcCode: 'C', pc: 0 },
  { note: 'D', label: 'D', abcCode: 'D', pc: 2 },
  { note: 'E', label: 'E', abcCode: 'E', pc: 4 },
  { note: 'F', label: 'F', abcCode: 'F', pc: 5 },
  { note: 'G', label: 'G', abcCode: 'G', pc: 7 },
  { note: 'A', label: 'A', abcCode: 'A', pc: 9 },
  { note: 'B', label: 'B', abcCode: 'B', pc: 11 }
];

const BLACK_KEYS = [
  { left: '9.8%', sharpLabel: '^C', flatLabel: '_D', pc: 1 },
  { left: '24.1%', sharpLabel: '^D', flatLabel: '_E', pc: 3 },
  { left: '52.6%', sharpLabel: '^F', flatLabel: '_G', pc: 6 },
  { left: '66.9%', sharpLabel: '^G', flatLabel: '_A', pc: 8 },
  { left: '81.2%', sharpLabel: '^A', flatLabel: '_B', pc: 10 }
];

type PianoProps = {
  // The pitch classes (0–11) of the current notes
  activePcs: Set<number>;
  onKeyPress: (abcCode: string, pc: number) => void;
};

const ADD_BLACK_KEY = '[background:linear-gradient(to_bottom,#2e7d32_0%,#1b5e20_100%)]';
const REMOVE_BLACK_KEY = '[background:linear-gradient(to_bottom,#c62828_0%,#b71c1c_100%)]';

// One octave. The key under the mouse is green if a click adds its note and red if it removes it; both halves of a
// black key (its names with sharp and flat) belong to one pitch class and light up together.
export default function Piano({ activePcs, onKeyPress }: PianoProps) {
  const [hoveredPc, setHoveredPc] = useState<number | null>(null);

  const getWhiteKeyClassName = (pc: number) => {
    if (hoveredPc !== pc) {
      return 'border-[#ccc] [background:linear-gradient(to_bottom,#fff_0%,#f5f5f5_100%)] active:[background:linear-gradient(to_bottom,#c8e6c9_0%,#a5d6a7_100%)]';
    }
    return activePcs.has(pc)
      ? 'border-[#ef9a9a] [background:linear-gradient(to_bottom,#ffcdd2_0%,#ef9a9a_100%)]'
      : 'border-[#ccc] [background:linear-gradient(to_bottom,#e8f5e9_0%,#c8e6c9_100%)]';
  };

  const renderBlackKeyHalf = (abcCode: string, pc: number, className: string, idleClassName: string) => {
    const hoveredClassName = activePcs.has(pc) ? REMOVE_BLACK_KEY : ADD_BLACK_KEY;
    return (
      <button
        type="button"
        className={cn(
          'flex h-full w-1/2 cursor-pointer items-end justify-center border-0 pb-1',
          className,
          hoveredPc === pc
            ? hoveredClassName
            : [idleClassName, 'active:[background:linear-gradient(to_bottom,#388e3c_0%,#2e7d32_100%)]']
        )}
        onMouseEnter={() => setHoveredPc(pc)}
        onMouseLeave={() => setHoveredPc(null)}
        onClick={() => onKeyPress(abcCode, pc)}
      >
        <span className="text-[8px] font-medium text-[#ddd] select-none">{abcCode}</span>
      </button>
    );
  };

  return (
    <div className="min-w-0 flex-[0_1_500px]">
      <div className="relative flex h-40 w-full">
        {WHITE_KEYS.map(key => (
          <button
            key={key.note}
            type="button"
            className={cn(
              'flex flex-1 cursor-pointer items-end justify-center rounded-b-[4px] border pb-2 transition-[border-color] duration-100 ease-[ease]',
              getWhiteKeyClassName(key.pc)
            )}
            onMouseEnter={() => setHoveredPc(key.pc)}
            onMouseLeave={() => setHoveredPc(null)}
            onClick={() => onKeyPress(key.abcCode, key.pc)}
          >
            <span className="text-[14px] font-medium text-[#666] select-none">{key.label}</span>
          </button>
        ))}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[100px]">
          {BLACK_KEYS.map(key => (
            <div
              key={key.left}
              className="pointer-events-auto absolute flex h-full w-[9%] overflow-hidden rounded-b-[4px] shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
              style={{ left: key.left }}
            >
              {renderBlackKeyHalf(
                key.sharpLabel,
                key.pc,
                'rounded-bl-[3px] border-r border-r-[#555]',
                '[background:linear-gradient(to_bottom,#333_0%,#000_100%)]'
              )}
              {renderBlackKeyHalf(
                key.flatLabel,
                key.pc,
                'rounded-br-[3px]',
                '[background:linear-gradient(to_bottom,#222_0%,#000_100%)]'
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

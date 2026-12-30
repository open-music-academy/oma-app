export const EFFECT_TYPE = {
  none: 'none',
  reveal: 'reveal',
  hover: 'hover',
  clip: 'clip'
} as const;

export const HOVER_OR_REVEAL_ACTION = {
  switch: 'switch',
  overlay: 'overlay'
} as const;

export const ORIENTATION = {
  vertical: 'vertical',
  horizontal: 'horizontal'
} as const;

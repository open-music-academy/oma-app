// antd's placement names for overlays, as the side and alignment of Radix's popper (tooltips, menus, popovers)
export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';

export type Placement =
  Side | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'leftTop' | 'leftBottom' | 'rightTop' | 'rightBottom';

const PLACEMENTS: Record<Placement, [Side, Align]> = {
  top: ['top', 'center'],
  bottom: ['bottom', 'center'],
  left: ['left', 'center'],
  right: ['right', 'center'],
  topLeft: ['top', 'start'],
  topRight: ['top', 'end'],
  bottomLeft: ['bottom', 'start'],
  bottomRight: ['bottom', 'end'],
  leftTop: ['left', 'start'],
  leftBottom: ['left', 'end'],
  rightTop: ['right', 'start'],
  rightBottom: ['right', 'end']
};

export function toSideAndAlign(placement: Placement): [Side, Align] {
  return PLACEMENTS[placement];
}

import React from 'react';
import { Icon } from '../icon.tsx';
import type { IconSvgProps } from '../icon.tsx';

export function CloseIconComponent(props: IconSvgProps) {
  return (
    <svg height="1em" style={{ enableBackground: 'new 0 0 1000 1000' }} width="1em" viewBox="0 0 1000 1000" {...props}>
      <path
        style={{
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '110',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M1503.08 664.28v686.68m343.36-343.36h-686.68"
        transform="rotate(-45 388.811 1964.644)"
      />
    </svg>
  );
}

function CloseIcon(props: IconSvgProps) {
  return <Icon component={CloseIconComponent} {...props} />;
}

export default CloseIcon;

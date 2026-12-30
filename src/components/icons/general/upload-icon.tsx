import React from 'react';
import { Icon } from '../icon.tsx';
import type { IconSvgProps } from '../icon.tsx';

export function UploadIconComponent(props: IconSvgProps) {
  return (
    <svg height="1em" style={{ enableBackground: 'new 0 0 1000 1000' }} width="1em" viewBox="0 0 1000 1000" {...props}>
      <path
        style={{
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '70',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M853.81 382.23V254.71c0-61.17-44.34-110.76-99.04-110.76H214.19c-54.7 0-99.04 49.59-99.04 110.76v127.52"
        transform="matrix(1 0 0 -1 0 1000)"
      />
      <path
        style={{
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '70',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M484.68 143.77v503.51M676.22 461.9 483.78 647.28M292.74 461.9l192.44 185.38"
        transform="matrix(1 0 0 -1 0 790.23)"
      />
    </svg>
  );
}

function UploadIcon(props: IconSvgProps) {
  return <Icon component={UploadIconComponent} {...props} />;
}

export default UploadIcon;

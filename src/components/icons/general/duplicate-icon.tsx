import React from 'react';
import { Icon } from '../icon.tsx';
import type { IconSvgProps } from '../icon.tsx';

export function DuplicateIconComponent(props: IconSvgProps) {
  return (
    <svg height="1em" style={{ enableBackground: 'new 0 0 1000 1000' }} width="1em" viewBox="0 0 1000 1000" {...props}>
      <path
        style={{
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '40',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M90.94 183.64h723.18v723.18H90.94z"
      />
      <path
        style={{
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '40',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M185.88 93.19h723.18v723.17M452.53 410.59v269.27m134.63-134.63H317.9"
      />
    </svg>
  );
}

function DuplicateIcon(props: IconSvgProps) {
  return <Icon component={DuplicateIconComponent} {...props} />;
}

export default DuplicateIcon;

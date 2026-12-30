import React from 'react';
import { Icon } from '../../components/icons/icon.tsx';
import type { IconSvgProps } from '../../components/icons/icon.tsx';

export function IframeIconComponent(props: IconSvgProps) {
  return (
    <svg height="1em" width="1em" viewBox="0 0 1000 1000" {...props}>
      <path
        style={{
          fill: 'none',
          stroke: '#666',
          strokeWidth: '90',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeMiterlimit: '10'
        }}
        d="M261.7 350.84 115.72 502.23 261.7 649.16m476.6-298.32 145.98 151.39L738.3 649.16m-182.48-356.2L433.45 707.04"
      />
    </svg>
  );
}

function IframeIcon() {
  return <Icon component={IframeIconComponent} />;
}

export default IframeIcon;

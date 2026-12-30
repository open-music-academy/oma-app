import React from 'react';
import { Icon } from '../../../components/icons/icon.tsx';
import type { IconSvgProps } from '../../../components/icons/icon.tsx';

export function StopIconComponent(props: IconSvgProps) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 1000 1000" {...props}>
      <path
        d="M787.58 847.75H212.42c-33.23 0-60.17-26.94-60.17-60.17V212.42c0-33.23 26.94-60.17 60.17-60.17h575.16c33.23 0 60.17 26.94 60.17 60.17v575.16c0 33.23-26.94 60.17-60.17 60.17z"
        style={{ fill: 'currentColor' }}
      />
    </svg>
  );
}

function StopIcon() {
  return <Icon component={StopIconComponent} />;
}

export default StopIcon;

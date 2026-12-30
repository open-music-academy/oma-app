import type { ReactNode } from 'react';
import React from 'react';
import ReactCountdownModule from 'react-countdown';
import { noop } from '../utils/noop.ts';

// The package's types describe the CommonJS module, in which the component is the property `default`
const ReactCountdown = ReactCountdownModule as unknown as typeof ReactCountdownModule.default;

type CountdownProps = {
  children: (seconds: number) => ReactNode;
  isRunning?: boolean;
  onComplete?: () => void;
  seconds: number;
};

function Countdown({ children, seconds, isRunning = true, onComplete = noop }: CountdownProps) {
  if (!isRunning) {
    return children(seconds);
  }

  return (
    <ReactCountdown
      date={Date.now() + seconds * 1000}
      precision={3}
      intervalDelay={1000}
      renderer={props => children(props.seconds)}
      onComplete={onComplete}
    />
  );
}

export default Countdown;

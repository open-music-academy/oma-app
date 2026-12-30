import React from 'react';
import { Spin } from './spin.tsx';

type SpinnerProps = {
  tip?: string | null;
};

function Spinner({ tip = null }: SpinnerProps) {
  return (
    <Spin size="large" tip={tip} className="Spinner m-[100px_auto] flex w-full justify-center">
      &nbsp;
    </Spin>
  );
}

export default Spinner;

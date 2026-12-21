import React from 'react';
import { Spin } from './spin.tsx';
import PropTypes from 'prop-types';

function Spinner({ tip = null }) {
  return (
    <Spin size="large" tip={tip} className="Spinner m-[100px_auto]! flex w-full justify-center">
      &nbsp;
    </Spin>
  );
}

Spinner.propTypes = {
  tip: PropTypes.string
};

export default Spinner;

import React from 'react';
import { Button } from 'antd';
import PropTypes from 'prop-types';
import { BackwardOutlined, CaretLeftOutlined, CaretRightOutlined, ForwardOutlined } from '@ant-design/icons';
import { noop } from '../utils/noop.ts';

function MiniPager({ currentPage = 1, totalPages = 0, onNavigate = noop }) {
  return (
    <div className="MiniPager">
      <Button type="link" className="MiniPager-item" disabled={currentPage <= 1} onClick={() => onNavigate(1)}>
        <BackwardOutlined />
      </Button>
      <Button
        type="link"
        className="MiniPager-item"
        disabled={currentPage <= 1}
        onClick={() => onNavigate(currentPage - 1)}
      >
        <CaretLeftOutlined />
      </Button>
      <span className="MiniPager-item">
        {currentPage}&nbsp;/&nbsp;{totalPages}
      </span>
      <Button
        type="link"
        className="MiniPager-item"
        disabled={currentPage >= totalPages}
        onClick={() => onNavigate(currentPage + 1)}
      >
        <CaretRightOutlined />
      </Button>
      <Button
        type="link"
        className="MiniPager-item"
        disabled={currentPage >= totalPages}
        onClick={() => onNavigate(totalPages)}
      >
        <ForwardOutlined />
      </Button>
    </div>
  );
}

MiniPager.propTypes = {
  currentPage: PropTypes.number,
  onNavigate: PropTypes.func,
  totalPages: PropTypes.number
};

export default MiniPager;

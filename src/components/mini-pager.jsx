import React from 'react';
import { Button } from 'antd';
import PropTypes from 'prop-types';
import { PlayerTrackPrevIcon, CaretLeftIcon, CaretRightIcon, PlayerTrackNextIcon } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

function MiniPager({ currentPage = 1, totalPages = 0, onNavigate = noop }) {
  return (
    <div className="MiniPager">
      <Button type="link" className="MiniPager-item" disabled={currentPage <= 1} onClick={() => onNavigate(1)}>
        <PlayerTrackPrevIcon aria-label="backward" />
      </Button>
      <Button
        type="link"
        className="MiniPager-item"
        disabled={currentPage <= 1}
        onClick={() => onNavigate(currentPage - 1)}
      >
        <CaretLeftIcon aria-label="caret-left" />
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
        <CaretRightIcon aria-label="caret-right" />
      </Button>
      <Button
        type="link"
        className="MiniPager-item"
        disabled={currentPage >= totalPages}
        onClick={() => onNavigate(totalPages)}
      >
        <PlayerTrackNextIcon aria-label="forward" />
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

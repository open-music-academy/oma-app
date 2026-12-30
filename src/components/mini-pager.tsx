import React from 'react';
import { Button } from './ui/button.tsx';
import {
  IconPlayerTrackPrevFilled,
  IconCaretLeftFilled,
  IconCaretRightFilled,
  IconPlayerTrackNextFilled
} from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

// The padding names the variable: cn does not know the theme's spacing names and would keep the Button's px-[15px]
const itemClassName = 'inline-block p-(--oma-control-spacing)';

type MiniPagerProps = {
  currentPage?: number;
  totalPages?: number;
  onNavigate?: (page: number) => void;
};

function MiniPager({ currentPage = 1, totalPages = 0, onNavigate = noop }: MiniPagerProps) {
  return (
    <div className="text-center">
      <Button
        aria-label="First page"
        variant="link"
        className={itemClassName}
        disabled={currentPage <= 1}
        onClick={() => onNavigate(1)}
      >
        <IconPlayerTrackPrevFilled />
      </Button>
      <Button
        aria-label="Previous page"
        variant="link"
        className={itemClassName}
        disabled={currentPage <= 1}
        onClick={() => onNavigate(currentPage - 1)}
      >
        <IconCaretLeftFilled />
      </Button>
      <span className={itemClassName}>
        {currentPage}&nbsp;/&nbsp;{totalPages}
      </span>
      <Button
        aria-label="Next page"
        variant="link"
        className={itemClassName}
        disabled={currentPage >= totalPages}
        onClick={() => onNavigate(currentPage + 1)}
      >
        <IconCaretRightFilled />
      </Button>
      <Button
        aria-label="Last page"
        variant="link"
        className={itemClassName}
        disabled={currentPage >= totalPages}
        onClick={() => onNavigate(totalPages)}
      >
        <IconPlayerTrackNextFilled />
      </Button>
    </div>
  );
}

export default MiniPager;

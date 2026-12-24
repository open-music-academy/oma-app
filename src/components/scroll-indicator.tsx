import { cn } from 'cn';
import React, { useState, useEffect } from 'react';
import type { MouseEvent, RefObject } from 'react';

// The arrow at the bottom of the homepage's first screen that scrolls down by a screen (less the header); it hides
// once the page is scrolled.

// Show button when within 50px of the top
const VISIBILITY_THRESOLD_IN_PX = 50;

type ScrollIndicatorProps = {
  headerRef?: RefObject<HTMLElement | null> | null;
};

function ScrollIndicator({ headerRef = null }: ScrollIndicatorProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      setIsVisible(scrollPosition < VISIBILITY_THRESOLD_IN_PX);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const headerHeight = headerRef?.current?.offsetHeight || 0;
    window.scrollTo({
      top: window.innerHeight - headerHeight,
      behavior: 'smooth'
    });
  };

  return (
    <a
      className={cn(
        'group inline-block w-full cursor-pointer [transform:scale(1)] animate-scroll-hint [transition:transform_0.3s_ease,opacity_0.5s_ease] will-change-[transform,opacity] hovered:[transform:scale(1.2)] hovered:animate-none',
        isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
      )}
      role="button"
      aria-label="Scroll down"
      onClick={handleClick}
    >
      <svg className="w-full" width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle
          className="fill-[rgba(255,255,255,0.15)] [transition:fill_0.2s_ease] group-active:fill-[rgba(255,255,255,0.3)]"
          cx="12"
          cy="12"
          r="10"
        />
        <path
          className="stroke-[rgba(255,255,255,0.7)] [transition:stroke_0.2s_ease] group-active:stroke-[rgba(255,255,255,0.9)]"
          d="M7 8L12 13L17 8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="stroke-[rgba(255,255,255,0.7)] [transition:stroke_0.2s_ease] group-active:stroke-[rgba(255,255,255,0.9)]"
          d="M7 13L12 18L17 13"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}

export default ScrollIndicator;

import PropTypes from 'prop-types';
import classNames from 'classnames';
import React, { useState, useEffect } from 'react';

// Show button when within 50px of the top
const VISIBILITY_THRESOLD_IN_PX = 50;

function ScrollIndicator({ headerRef = null }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      setIsVisible(scrollPosition < VISIBILITY_THRESOLD_IN_PX);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleClick = e => {
    e.preventDefault();
    const headerHeight = headerRef?.current?.offsetHeight || 0;
    window.scrollTo({
      top: window.innerHeight - headerHeight,
      behavior: 'smooth'
    });
  };

  return (
    <a
      className={classNames(
        'ScrollIndicator inline-block w-full [transform:scale(1)] [transition:transform_0.3s_ease,opacity_0.5s_ease] will-change-[transform,opacity] [animation:bounce_10s_ease-in-out_10s_infinite] hovered:[transform:scale(1.2)] hovered:[animation:none]',
        isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
      )}
      role="button"
      onClick={handleClick}
    >
      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle
          className="ScrollIndicator-circle fill-[rgba(255,255,255,0.15)] [transition:fill_0.2s_ease]"
          cx="12"
          cy="12"
          r="10"
        />
        <path
          className="ScrollIndicator-chevron stroke-[rgba(255,255,255,0.7)] [transition:stroke_0.2s_ease]"
          d="M7 8L12 13L17 8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="ScrollIndicator-chevron stroke-[rgba(255,255,255,0.7)] [transition:stroke_0.2s_ease]"
          d="M7 13L12 18L17 13"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}

ScrollIndicator.propTypes = {
  headerRef: PropTypes.shape({
    current: PropTypes.shape({
      offsetHeight: PropTypes.number
    })
  })
};

export default ScrollIndicator;

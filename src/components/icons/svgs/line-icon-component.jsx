import React from 'react';

function LineIconComponent(props) {
  return (
    <svg
      height="1em"
      style={{ enableBackground: 'new 0 0 24 24' }}
      width="1em"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 12l16 0" />
    </svg>
  );
}

export default LineIconComponent;

import 'react';

declare module 'react' {
  interface CSSProperties {
    // Illustrator writes this SVG 1.1 property into the drawings; React's types don't know it, browsers ignore it.
    enableBackground?: string;
  }
}

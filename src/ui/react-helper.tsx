import React, { memo } from 'react';

/**
 * @template {object} P
 * @param {React.ComponentType<P>} Component
 * @param {(props: P) => P} transformProps
 * @returns {(props: P) => React.ReactElement}
 */
export function memoAndTransformProps(Component, transformProps) {
  const MemoizedComponent = memo(Component);
  return function MemoTransformWrapper(props) {
    return <MemoizedComponent {...transformProps(props)} />;
  };
}

/**
 * @template {object} P
 * @param {React.ComponentType<P>} Component
 * @param {(props: P) => string} createMountKeyFromProps
 * @returns {(props: P) => React.ReactElement}
 */
export function remountOnPropChanges(Component, createMountKeyFromProps) {
  return function RemountWrapper(props) {
    return <Component key={createMountKeyFromProps(props)} {...props} />;
  };
}

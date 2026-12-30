import React, { memo, type ComponentType } from 'react';

export function memoAndTransformProps<P extends object>(Component: ComponentType<P>, transformProps: (props: P) => P) {
  // React's type for memoized components does not work with props that are a type parameter
  const MemoizedComponent = memo(Component) as unknown as ComponentType<P>;
  return function MemoTransformWrapper(props: P) {
    return <MemoizedComponent {...transformProps(props)} />;
  };
}

export function remountOnPropChanges<P extends object>(
  Component: ComponentType<P>,
  createMountKeyFromProps: (props: P) => string
) {
  return function RemountWrapper(props: P) {
    return <Component key={createMountKeyFromProps(props)} {...props} />;
  };
}

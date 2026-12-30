import React from 'react';
import type { ComponentProps } from 'react';
import type DragAndDropContainer from './drag-and-drop-container.tsx';

type LoadedContainer = typeof DragAndDropContainer;

let Container: LoadedContainer | null = null;

// Loads the drag and drop library. Has to be done before a LazyDragAndDropContainer is rendered: at the start of the
// server, before a page that shows one at once is hydrated, and before a page switches to a view with one.
export async function ensureDragAndDropIsLoaded() {
  Container ??= (await import('./drag-and-drop-container.tsx')).default;
}

// A DragAndDropContainer for pages that most users only read. It does not wait for the library itself, because its
// items would lose their state when they move into the loaded container.
export default function LazyDragAndDropContainer(props: ComponentProps<LoadedContainer>) {
  if (!Container) {
    throw new Error('The drag and drop library is not loaded, call ensureDragAndDropIsLoaded() first');
  }
  return <Container {...props} />;
}

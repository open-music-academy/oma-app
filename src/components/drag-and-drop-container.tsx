import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { DraggableProvidedDragHandleProps, DropResult } from '@hello-pangea/dnd';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { noop } from '../utils/noop.ts';

export type DragAndDropItemState = {
  // For the element that starts the drag
  dragHandleProps: DraggableProvidedDragHandleProps | null;
  isDragged: boolean;
  isOtherDragged: boolean;
};

export type DragAndDropItem = {
  key: string;
  render: (state: DragAndDropItemState) => ReactNode;
};

type DragAndDropContainerProps = {
  items: DragAndDropItem[];
  droppableId: string;
  onItemMove?: (fromIndex: number, toIndex: number) => void | Promise<void>;
};

function DragAndDropContainer({ items, droppableId, onItemMove = noop }: DragAndDropContainerProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = async ({ source, destination }: DropResult) => {
    setIsDragging(false);
    const toIndex = destination?.index;
    if (toIndex !== undefined && source.index !== toIndex && toIndex >= 0 && toIndex <= items.length - 1) {
      await onItemMove(source.index, toIndex);
    }
  };

  return (
    <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <Droppable droppableId={droppableId} ignoreContainerClipping>
        {droppableProvided => (
          <div ref={droppableProvided.innerRef} {...droppableProvided.droppableProps}>
            {items.map((item, index) => (
              <Draggable key={item.key} draggableId={item.key} index={index}>
                {(draggableProvided, draggableState) => (
                  <div
                    key={item.key}
                    ref={draggableProvided.innerRef}
                    {...draggableProvided.draggableProps}
                    style={{
                      userSelect: draggableState.isDragging ? 'none' : undefined,
                      ...draggableProvided.draggableProps.style
                    }}
                  >
                    {item.render({
                      dragHandleProps: draggableProvided.dragHandleProps,
                      isDragged: draggableState.isDragging,
                      isOtherDragged: !!isDragging && !draggableState.isDragging
                    })}
                  </div>
                )}
              </Draggable>
            ))}
            {droppableProvided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}

export default DragAndDropContainer;

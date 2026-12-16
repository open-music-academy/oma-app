import { classRegistry, FabricObject, Line } from 'fabric';

// Whiteboards saved before the update to fabric 7 were drawn by fabric 5. The adjustments in this file keep them
// looking the same. All modules of the whiteboard plugin get fabric's classes from here.

// fabric 7 positions new objects by their center
FabricObject.ownDefaults.originX = 'left';
FabricObject.ownDefaults.originY = 'top';

// A line's stroke does not make it longer, but since version 6 fabric includes the stroke in the length, which
// moves saved lines by half the stroke width
class WhiteboardLine extends Line {
  override _getTransformedDimensions(options: Parameters<Line['_getTransformedDimensions']>[0] = {}) {
    const addedLength = this.strokeLineCap === 'butt' ? this.strokeWidth : 0;
    return super._getTransformedDimensions({
      width: this.height === 0 ? this.width - addedLength : this.width,
      height: this.width === 0 ? this.height - addedLength : this.height,
      ...options
    });
  }
}

classRegistry.setClass(WhiteboardLine);
classRegistry.setClass(WhiteboardLine, 'line');

// Objects are drawn through a cached image as large as their bounds. The tip of an arrow with a thick stroke
// reaches beyond them and would be cut off: make the image 10 percent larger, as fabric 5 did.
const MIN_CACHE_SIDE = 256;
const CACHE_MARGIN_FACTOR = 1.1;
const getDimensionsWithoutMargin = FabricObject.prototype._getCacheCanvasDimensions;

FabricObject.prototype._getCacheCanvasDimensions = function _getCacheCanvasDimensions(this: FabricObject) {
  const dimensions = getDimensionsWithoutMargin.call(this);
  const { width, height } = dimensions;
  return width > MIN_CACHE_SIDE || height > MIN_CACHE_SIDE
    ? { ...dimensions, width: Math.ceil(width * CACHE_MARGIN_FACTOR), height: Math.ceil(height * CACHE_MARGIN_FACTOR) }
    : dimensions;
};

export { Canvas, Circle, Group, PencilBrush, Rect, Textbox, Triangle } from 'fabric';
export { WhiteboardLine as Line };

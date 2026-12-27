// Phaser Canvas strokes are centered on the path, with mitered corners.
export const stroke = 6;
export const radius = 49;
export const halfSide = 43;
export const triangle = { top: -53, base: 39, halfWidth: 48 };
const { top, base, halfWidth } = triangle;
const height = base - top;
const border = stroke / 2;
const edgeOffset = border * Math.hypot(height, halfWidth);

export function decisionHit(kind: number, dx: number, dy: number) {
  switch (kind) {
    case 0:
      return Math.hypot(dx, dy) <= radius + border;
    case 1:
      // Offset each of the three edge half-planes by half the stroke.
      return (
        dy <= base + border &&
        Math.abs(dx) * height <= (dy - top) * halfWidth + edgeOffset
      );
    case 2:
      return Math.max(Math.abs(dx), Math.abs(dy)) <= halfSide + border;
    default:
      return false;
  }
}

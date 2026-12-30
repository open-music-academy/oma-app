export function getHeightForAspectRatio(width: number, aspectRatio: string) {
  const [a, b] = aspectRatio.split(':');
  const divisor = Number.parseInt(a, 10) / Number.parseInt(b, 10);
  return Math.round(width / divisor);
}

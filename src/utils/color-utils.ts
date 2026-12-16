// Black or white, whichever is easier to read on a background with the given color ("#rrggbb")
export function getContrastingTextColor(hexColor: string) {
  const [red, green, blue] = [1, 3, 5].map(index => Number.parseInt(hexColor.slice(index, index + 2), 16));
  const brightness = (red * 299 + green * 587 + blue * 114) / 1000;
  return brightness >= 128 ? '#000000' : '#ffffff';
}

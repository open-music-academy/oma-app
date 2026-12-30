export function ensureKeyIsExcluded<T extends object>(object: T, keyToExclude: string) {
  return Object.hasOwn(object, keyToExclude)
    ? Object.fromEntries(Object.entries(object).filter(([key]) => key !== keyToExclude))
    : object;
}

export function mapObjectValues<T, U>(object: Record<string, T>, mapFunc: (value: T) => U) {
  return Object.fromEntries(Object.entries(object).map(([key, val]) => [key, mapFunc(val)]));
}

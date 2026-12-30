import { isBrowser } from '../ui/browser-helper.ts';

export function swapItemsAt<T>(items: T[], index1: number, index2: number) {
  const lastIndex = items.length - 1;
  if (index1 < 0 || index2 < 0 || index1 > lastIndex || index2 > lastIndex || index1 === index2) {
    return items;
  }

  const result = items.slice();

  const item1 = result[index1];
  const item2 = result[index2];
  result[index1] = item2;
  result[index2] = item1;
  return result;
}

export const moveItem = <T>(items: T[], fromIndex: number, toIndex: number) => {
  const result = [...items];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  return result;
};

export function insertItemAt<T>(items: T[], item: T, index: number) {
  const lastIndex = items.length - 1;

  if (index >= lastIndex + 1) {
    return [...items, item];
  }

  if (index <= 0) {
    return [item, ...items];
  }

  if (index > 0 && index <= lastIndex) {
    return [...items.slice(0, index), item, ...items.slice(index)];
  }

  return items;
}

export function removeItemAt<T>(items: T[], index: number) {
  const lastIndex = items.length - 1;
  if (index < 0 || index > lastIndex) {
    return items;
  }

  return items.filter((t, i) => i !== index);
}

export function replaceItemAt<T>(items: T[], newItem: T, index: number) {
  if (!items || index < 0 || index > items.length - 1) {
    return items;
  }

  const result = items.slice();
  result[index] = newItem;

  return result;
}

export function replaceItem<T>(items: T[], newItem: T, keyToMatch = '_id' as keyof T) {
  return items.map(item => (item[keyToMatch] === newItem[keyToMatch] ? newItem : item));
}

export function ensureIsIncluded<T>(items: T[], itemToInclude: T) {
  return items.includes(itemToInclude) ? items : [...items, itemToInclude];
}

export function ensureIsExcluded<T>(items: T[], itemToExclude: T) {
  return items.includes(itemToExclude) ? items.filter(i => i !== itemToExclude) : items;
}

export function ensureAreExcluded<T>(items: T[], itemsToExclude: T[]) {
  return items.filter(i => !itemsToExclude.includes(i));
}

export function shuffleItems<T>(items: T[]) {
  const result = items.slice();

  for (let index = result.length - 1; index > 0; index -= 1) {
    const newIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[newIndex]] = [result[newIndex], result[index]];
  }

  return result;
}

export function splitIntoChunks<T>(items: T[], maxLength: number) {
  const result: T[][] = [];

  let currentChunk: T[] = [];
  for (let i = 0; i < items.length; i += 1) {
    currentChunk.push(items[i]);
    if (currentChunk.length === maxLength || i === items.length - 1) {
      result.push(currentChunk);
      currentChunk = [];
    }
  }

  return result;
}

export function ensureIsArray<T>(items: T | T[]) {
  return Array.isArray(items) ? items : [items];
}

export function range({ from, to, step }: { from: number; to: number; step?: number }) {
  let actualStep = Math.abs(step || 1);
  actualStep = from <= to ? actualStep : -actualStep;

  const stepDecimalPlaces = actualStep.toString().split('.')[1]?.length || 0;
  const roundingCorrectionFactor = 10 ** stepDecimalPlaces;

  const multipliedFrom = from * roundingCorrectionFactor;
  const multipliedTo = to * roundingCorrectionFactor;
  const multipliedStep = actualStep * roundingCorrectionFactor;

  return Array.from({ length: Math.floor((multipliedTo - multipliedFrom) / multipliedStep) + 1 }, (_, i) => {
    return (multipliedFrom + i * multipliedStep) / roundingCorrectionFactor;
  });
}

export function ensureIsUnique<T>(items: T[], keyFunc: (item: T) => unknown = item => item) {
  const result: T[] = [];
  const consumedKeys = new Set<unknown>();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const itemKey = keyFunc(item);
    if (!consumedKeys.has(itemKey)) {
      result.push(item);
      consumedKeys.add(itemKey);
    }
  }
  return result;
}

export function getSymmetricalDifference<T>(arrayA: T[], arrayB: T[]) {
  return [...arrayA.filter(x => !arrayB.includes(x)), ...arrayB.filter(x => !arrayA.includes(x))];
}

// The methods that arrays and iterators have in common, and that return the same kind again
export type ArrayOrIterator<T> = {
  filter(predicate: (item: T) => unknown): ArrayOrIterator<T>;
  map<U>(mapper: (item: T) => U): ArrayOrIterator<U>;
};

export function processAsIteratorIfAvailable<T, U>(
  array: T[],
  func: (items: ArrayOrIterator<T>) => ArrayOrIterator<U>
): U[] {
  const gt = globalThis || (isBrowser() ? window : global);
  return typeof gt.Iterator === 'function'
    ? (func(gt.Iterator.from(array) as unknown as ArrayOrIterator<T>) as unknown as IteratorObject<U>).toArray()
    : (func(array as unknown as ArrayOrIterator<T>) as unknown as U[]);
}

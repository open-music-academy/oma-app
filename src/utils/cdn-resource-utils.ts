import { ensureIsUnique } from './array-utils.ts';

export function consolidateCdnResourcesForSaving(rawCdnResources: Iterable<unknown>) {
  return ensureIsUnique(
    [...rawCdnResources]
      .map(url => (typeof url === 'string' ? url.trim() : ''))
      .filter(url => url)
      .map(url => decodeURI(url))
  ).sort();
}

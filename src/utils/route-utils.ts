// The decoded rest of a path that a route's wildcard matched, for example "a/b" for "/docs/:documentId{/*slug}" and the
// path "/docs/123/a/b". Express passes it as a list of segments and leaves it out when there is none. A slash at the end
// of the path adds an empty segment, which does not count.
export function getRouteWildcardValue(segments?: string[]) {
  return (segments ?? []).join('/').replace(/^\/+|\/$/g, '');
}

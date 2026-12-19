// A function that does nothing: the default of optional callback props. One shared function keeps the
// identity of the default the same from render to render, as `defaultProps` did.
export function noop(): void {}

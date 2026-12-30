// unidiff ships no types: the part of its API the application uses
declare module 'unidiff' {
  type Change = { value: string; added?: boolean; removed?: boolean };

  const unidiff: {
    diffLines(oldText: string, newText: string): Change[];
    formatLines(changes: Change[], options?: { context?: number }): string;
  };

  export default unidiff;
}

import Fuse from 'fuse.js';

// A gap in the game: its expression and synonyms, and what the user has entered
export type GapTest = { expression: string; gaptext: string; gapInput: string; synonyms: string[] };
// The gaps by their index
export type GapTester = Record<number, GapTest>;
// null: the input matches neither the expression nor a synonym
export type GapResult = { match: string; input: string; isRight: boolean } | null;

const fuseOptions = {
  includeScore: true,
  includeMatches: true,
  threshold: 0.3,
  keys: ['gap'] // optional
};

const getFuseMatch = (test: Pick<GapTest, 'synonyms' | 'gapInput'>): GapResult => {
  const fuse = new Fuse(
    test.synonyms.map(gap => ({ gap })),
    fuseOptions
  );
  const result = fuse.search(test.gapInput);
  const hasResult = result.length > 0;
  return hasResult ? { match: result[0].item.gap, input: test.gapInput, isRight: true } : null;
};

const refreshResults = (tester: GapTester) => {
  const res: GapResult[] = [];
  for (let index = 0; index < Object.keys(tester).length; index += 1) {
    const test = tester[index];
    const match = getFuseMatch({ ...test, synonyms: [test.expression, ...test.synonyms] });
    res.push(match);
  }
  return res;
};

const GapManager = {
  getFuseMatch,
  refreshResults
};

export default GapManager;

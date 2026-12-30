import crypto from 'node:crypto';

// Deterministic IDs and section keys for the fixture. The app accepts alphanumeric strings of
// 15 to 30 characters; a hash of a readable name keeps them stable across runs.
export function fixtureId(name: string) {
  return `e2e${crypto.createHash('md5').update(name).digest('hex').slice(0, 19)}`;
}

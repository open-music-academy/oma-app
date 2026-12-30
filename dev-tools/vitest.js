import { execa } from 'execa';

// Runs vitest's own entry script with the current Node: the files in node_modules/.bin are shell
// scripts under pnpm, and .cmd files on Windows
function runVitest(command, ...args) {
  return execa(process.execPath, ['./node_modules/vitest/vitest.mjs', command, ...args], { stdio: 'inherit' });
}

export const vitest = {
  coverage(...args) {
    return runVitest('run', '--coverage', ...args);
  },
  // Only the specs that import a file changed since the given commit, or are changed themselves
  changed(ref, ...args) {
    return runVitest('run', '--changed', ref, '--passWithNoTests', ...args);
  },
  watch(...args) {
    return runVitest('watch', ...args);
  }
};

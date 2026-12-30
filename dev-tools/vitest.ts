import { execa } from 'execa';

// Runs vitest's own entry script with the current Node: the files in node_modules/.bin are shell
// scripts under pnpm, and .cmd files on Windows
function runVitest(command: string, ...args: string[]) {
  return execa(process.execPath, ['./node_modules/vitest/vitest.mjs', command, ...args], { stdio: 'inherit' });
}

export const vitest = {
  coverage(...args: string[]) {
    return runVitest('run', '--coverage', ...args);
  },
  // Without coverage; arguments are paths of specs or folders (default: all specs)
  run(...args: string[]) {
    return runVitest('run', '--passWithNoTests', ...args);
  },
  watch(...args: string[]) {
    return runVitest('watch', ...args);
  }
};

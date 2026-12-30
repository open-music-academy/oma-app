import { execa } from 'execa';

// Runs the TypeScript compiler's launcher script with the current Node: the files in node_modules/.bin are
// shell scripts under pnpm, and .cmd files on Windows
export const typescript = {
  // Type check (tsconfig.json); writes no files
  check(...args: string[]) {
    return execa(process.execPath, ['./node_modules/typescript/bin/tsc', '--project', '.', ...args], {
      stdio: 'inherit'
    });
  }
};

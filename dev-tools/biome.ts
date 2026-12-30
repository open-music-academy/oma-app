import { execa } from 'execa';

// Runs Biome's launcher script with the current Node: the files in node_modules/.bin are shell
// scripts under pnpm, and .cmd files on Windows
function runBiome(...args: string[]) {
  return execa(process.execPath, ['./node_modules/@biomejs/biome/bin/biome', ...args], { stdio: 'inherit' });
}

export const biome = {
  // Lint and format check (biome.json); fails on any error
  check(...args: string[]) {
    return runBiome('check', ...args);
  },
  // Applies the safe fixes and the formatting
  fix(...args: string[]) {
    return runBiome('check', '--write', ...args);
  }
};

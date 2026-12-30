import path from 'node:path';
import esbuildModule, { type BuildOptions, type Metafile } from 'esbuild';
import { promises as fs } from 'node:fs';
import { normalizedGlob } from './helpers.ts';

function printSeparator(width: number) {
  console.log('-'.repeat(width));
}

function printWithSpaceInbetween([leftCol, rightCol]: [string, string], width: number) {
  console.log(`${leftCol}${' '.repeat(width - leftCol.length - rightCol.length)}${rightCol}`);
}

function formatBytes(bytes: number) {
  const kb = bytes / 1000;
  return kb < 1000 ? `${kb.toFixed(2)} KB` : `${(kb / 1000).toFixed(2)} MB`;
}

function printMetafileTable(metafile: Metafile) {
  const fileNamesAndBytes = Object.entries(metafile.outputs)
    .filter(([name]) => name.endsWith('.js') || name.endsWith('.jsx'))
    .map(([name, { bytes }]): [string, number] => [name, bytes])
    .sort(([, bytesA], [, bytesB]) => bytesB - bytesA);

  const totalBytes = fileNamesAndBytes.reduce((sum, [, bytes]) => sum + bytes, 0);
  const formattedRows = fileNamesAndBytes.map(([name, bytes]): [string, string] => [name, formatBytes(bytes)]);
  const longestRow = formattedRows.reduce(
    (maxValue, [leftCol, rightCol]) => Math.max(maxValue, leftCol.length + rightCol.length),
    0
  );
  const tableWidth = Math.max(60, longestRow + 3);

  printWithSpaceInbetween(['FILE', 'SIZE'], tableWidth);
  printSeparator(tableWidth);
  formattedRows.forEach(row => printWithSpaceInbetween(row, tableWidth));
  printSeparator(tableWidth);
  printWithSpaceInbetween(['TOTAL', formatBytes(totalBytes)], tableWidth);
}

export const esbuild = {
  // Compiles every JavaScript and TypeScript file below inputDir one to one into outputDir (same folder
  // structure; .jsx, .ts and .tsx become .js), for running the server with plain node; copies .cjs files
  // unchanged. esbuild does not rewrite import paths when it does not bundle, so the extensions in relative
  // imports are rewritten to .js.
  async transpileDir({ inputDir, outputDir, ignore = [] }: { inputDir: string; outputDir: string; ignore?: string[] }) {
    const files = await normalizedGlob(path.join(inputDir, './**/*.{js,jsx,ts,tsx}'), {
      ignore: ['**/*.d.ts', ...ignore]
    });
    const result = await esbuildModule.build({
      entryPoints: files,
      outbase: inputDir,
      outdir: outputDir,
      bundle: false,
      platform: 'node',
      format: 'esm',
      target: ['esnext'],
      sourcemap: true,
      sourcesContent: true,
      write: false,
      logLevel: 'warning'
    });
    await Promise.all(
      result.outputFiles.map(async outputFile => {
        const content = outputFile.path.endsWith('.js')
          ? outputFile.text.replace(/(["'])(\.{1,2}\/[^"'\n]*?)\.(?:jsx|tsx?)\1/g, '$1$2.js$1')
          : outputFile.text;
        await fs.mkdir(path.dirname(outputFile.path), { recursive: true });
        await fs.writeFile(outputFile.path, content, 'utf8');
      })
    );
    const cjsFiles = await normalizedGlob(path.join(inputDir, './**/*.cjs'), { ignore });
    await Promise.all(
      cjsFiles.map(async file => {
        const target = path.resolve(outputDir, path.relative(inputDir, file));
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.copyFile(file, target);
      })
    );
    return { fileCount: files.length + cjsFiles.length };
  },
  async bundle({
    entryPoints,
    outdir,
    environment = process.env.NODE_ENV || 'development',
    minify = false,
    incremental = false,
    inject = [],
    metaFilePath = null,
    ...rest
  }: BuildOptions & {
    outdir: string;
    environment?: string;
    incremental?: boolean;
    metaFilePath?: string | null;
  }) {
    const options: BuildOptions = {
      entryPoints,
      entryNames: '[name]-[hash]',
      target: ['esnext', 'chrome95', 'firefox93', 'safari16.4', 'edge95'],
      format: 'esm',
      bundle: true,
      splitting: true,
      minify: !!minify,
      inject,
      metafile: !!metaFilePath,
      sourcemap: true,
      sourcesContent: true,
      outdir,
      define: { 'process.env.NODE_ENV': JSON.stringify(environment), ...rest.define },
      ...rest
    };

    const context = await esbuildModule.context(options);
    const buildResult = await context.rebuild();

    if (metaFilePath) {
      printMetafileTable(buildResult.metafile!);
      await fs.writeFile(metaFilePath, JSON.stringify(buildResult.metafile, null, 2), 'utf8');
    }

    if (incremental) {
      return context;
    }

    await context.dispose();
    return null;
  }
};

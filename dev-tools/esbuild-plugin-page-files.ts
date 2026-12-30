import path from 'node:path';
import type { Metafile, Plugin } from 'esbuild';
import { promises as fs } from 'node:fs';

const PAGE_FILE_PATTERN = /^src\/components\/pages\/([a-z-]+)\.[jt]sx$/;
const PLUGIN_DISPLAY_FILE_PATTERN = /^src\/plugins\/([a-z-]+)\/\1-display\.[jt]sx$/;

// All files that load with the given ones: their static imports, and the imports of those
function collectStaticImports(outputs: Metafile['outputs'], fileNames: string[]) {
  const collected = new Set<string>();
  const queue = [...fileNames];
  while (queue.length) {
    const fileName = queue.shift()!;
    if (!collected.has(fileName)) {
      collected.add(fileName);
      queue.push(
        ...outputs[fileName].imports
          .filter(({ kind, external }) => kind === 'import-statement' && !external)
          .map(({ path: importedFileName }) => importedFileName)
      );
    }
  }
  return [...collected];
}

// Writes a JSON file with the files that each page and each plugin's display need, by page name and by the name of the
// plugin's folder: the chunk (for pages also the client entry) and everything it imports statically. The server
// preloads them, so that the browser does not find them one after the other. Runs after every build, also in watch mode. Needs `metafile: true`.
export function pageFilesPlugin({ outputFile }: { outputFile: string }): Plugin {
  return {
    name: 'page-files',
    setup(build) {
      build.onEnd(async ({ metafile }) => {
        if (!metafile) {
          return;
        }
        const { outputs } = metafile;
        const entries = Object.entries(outputs).filter(([, { entryPoint }]) => entryPoint);
        const [mainFileName] = entries.find(([, { entryPoint }]) => entryPoint === 'src/main.ts')!;
        const collectByName = (pattern: RegExp, additionalFileNames: string[]) =>
          Object.fromEntries(
            entries
              .map(([fileName, { entryPoint }]) => [pattern.exec(entryPoint!)?.[1], fileName])
              .filter((entry): entry is [string, string] => !!entry[0])
              .map(([name, fileName]) => [
                name,
                collectStaticImports(outputs, [...additionalFileNames, fileName]).map(file => path.basename(file))
              ])
          );
        const pageFiles = {
          pages: collectByName(PAGE_FILE_PATTERN, [mainFileName]),
          pluginDisplays: collectByName(PLUGIN_DISPLAY_FILE_PATTERN, [])
        };
        await fs.writeFile(outputFile, JSON.stringify(pageFiles), 'utf8');
      });
    }
  };
}

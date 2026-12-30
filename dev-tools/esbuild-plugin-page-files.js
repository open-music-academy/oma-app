import path from 'node:path';
import { promises as fs } from 'node:fs';

const PAGE_FILE_PATTERN = /^src\/components\/pages\/([a-z-]+)\.[jt]sx$/;

// All files that load with the given ones: their static imports, and the imports of those
function collectStaticImports(outputs, fileNames) {
  const collected = new Set();
  const queue = [...fileNames];
  while (queue.length) {
    const fileName = queue.shift();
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

// Writes a JSON file with the files that each page needs, by page name: the client entry, the page's chunk and
// everything they import statically. The server preloads them, so that the browser does not find them one after
// the other. Runs after every build, also in watch mode. Needs `metafile: true`.
export function pageFilesPlugin({ outputFile }) {
  return {
    name: 'page-files',
    setup(build) {
      build.onEnd(async ({ metafile }) => {
        if (!metafile) {
          return;
        }
        const { outputs } = metafile;
        const entries = Object.entries(outputs).filter(([, { entryPoint }]) => entryPoint);
        const [mainFileName] = entries.find(([, { entryPoint }]) => entryPoint === 'src/main.js');
        const pageFiles = Object.fromEntries(
          entries
            .map(([fileName, { entryPoint }]) => [PAGE_FILE_PATTERN.exec(entryPoint)?.[1], fileName])
            .filter(([pageName]) => pageName)
            .map(([pageName, fileName]) => [
              pageName,
              collectStaticImports(outputs, [mainFileName, fileName]).map(name => path.basename(name))
            ])
        );
        await fs.writeFile(outputFile, JSON.stringify(pageFiles), 'utf8');
      });
    }
  };
}

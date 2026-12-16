import yaml from 'yaml';
import os from 'node:os';
import { glob } from 'glob';
import path from 'node:path';
import { promises as fs } from 'node:fs';

// Patterns put together with path.join contain backslashes on Windows, which glob takes as escape characters
export function normalizedGlob(pattern, ...args) {
  return glob(pattern.replaceAll(path.sep, '/'), ...args);
}

export function delay(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

export function isMac() {
  return os.platform() === 'darwin';
}

export function noop() {}

function sortObjectKeys(obj) {
  return Object.keys(obj)
    .sort()
    .reduce((result, key) => {
      result[key] = obj[key];
      return result;
    }, {});
}

export async function mergeYamlFilesToJson({ inputFilesPattern, outputFile }) {
  const filePaths = await normalizedGlob(inputFilesPattern);
  const translations = await Promise.all(
    filePaths.map(async filePath => {
      const fileContent = await fs.readFile(filePath, 'utf8');
      return yaml.parse(fileContent);
    })
  );

  const mergedTranslations = Object.assign({}, ...translations);
  const sortedTranslations = sortObjectKeys(mergedTranslations);

  await fs.writeFile(outputFile, `${JSON.stringify(sortedTranslations, null, 2)}\n`, 'utf8');
}

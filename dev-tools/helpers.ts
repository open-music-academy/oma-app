import yaml from 'yaml';
import os from 'node:os';
import { glob, type GlobOptionsWithFileTypesUnset } from 'glob';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';

// Patterns put together with path.join contain backslashes on Windows, which glob takes as escape characters
export function normalizedGlob(pattern: string, options: GlobOptionsWithFileTypesUnset = {}) {
  return glob(pattern.replaceAll(path.sep, '/'), options);
}

export function delay(ms: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });
}

export function isMac() {
  return os.platform() === 'darwin';
}

export function noop() {}

/** The texts by namespace, key and language, as in the YAML files */
export type Translations = Record<string, Record<string, Record<string, string>>>;

function sortObjectKeys<T>(obj: Record<string, T>) {
  return Object.keys(obj)
    .sort()
    .reduce<Record<string, T>>((result, key) => {
      result[key] = obj[key];
      return result;
    }, {});
}

export async function mergeYamlFilesToJson({
  inputFilesPattern,
  outputFile
}: {
  inputFilesPattern: string;
  outputFile: string;
}): Promise<Translations> {
  const filePaths = await normalizedGlob(inputFilesPattern);
  const translations = await Promise.all(
    filePaths.map(async filePath => {
      const fileContent = await fs.readFile(filePath, 'utf8');
      return yaml.parse(fileContent) as Translations;
    })
  );

  const mergedTranslations: Translations = Object.assign({}, ...translations);
  const sortedTranslations = sortObjectKeys(mergedTranslations);

  await fs.writeFile(outputFile, `${JSON.stringify(sortedTranslations, null, 2)}\n`, 'utf8');
  return sortedTranslations;
}

// Writes translations-[language]-[hash].json for every language: { namespace: { key: text } }
export async function writeTranslationFiles({
  translations,
  outputDir,
  ignoredNamespaces = []
}: {
  translations: Translations;
  outputDir: string;
  ignoredNamespaces?: string[];
}) {
  const translationsByLanguage: Translations = {};
  for (const [namespace, texts] of Object.entries(translations)) {
    if (!ignoredNamespaces.includes(namespace)) {
      for (const [key, textsByLanguage] of Object.entries(texts)) {
        for (const [language, text] of Object.entries(textsByLanguage)) {
          translationsByLanguage[language] ??= {};
          translationsByLanguage[language][namespace] ??= {};
          translationsByLanguage[language][namespace][key] = text;
        }
      }
    }
  }

  await fs.mkdir(outputDir, { recursive: true });
  await Promise.all(
    Object.entries(translationsByLanguage).map(async ([language, languageTranslations]) => {
      const content = JSON.stringify(languageTranslations);
      const hash = createHash('sha256').update(content).digest('hex').slice(0, 8).toUpperCase();
      await fs.writeFile(path.join(outputDir, `translations-${language}-${hash}.json`), content, 'utf8');
    })
  );
}

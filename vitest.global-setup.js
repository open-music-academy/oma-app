import fs from 'node:fs/promises';
import { mergeYamlFilesToJson } from './dev-tools/helpers.js';

// The server bootstrapper reads the translations from dist/resources.json, which only the build creates.
// Specs that bootstrap the server container need it, also in a fresh checkout, so it is built (as
// buildTranslations in dev-tools/tasks.js does) once before the specs run.
export default async function setup() {
  await fs.mkdir('dist', { recursive: true });
  await mergeYamlFilesToJson({ inputFilesPattern: './src/**/*.yml', outputFile: './dist/resources.json' });
}

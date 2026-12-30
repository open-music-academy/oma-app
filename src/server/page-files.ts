import { existsSync, readFileSync } from 'node:fs';
import { appPaths } from '../utils/app-paths.ts';
import { ensureIsUnique } from '../utils/array-utils.ts';

// Written by the build; there is none before the first build (unit tests)
const builtPageFiles = existsSync(appPaths.pageFilesFile)
  ? JSON.parse(readFileSync(appPaths.pageFilesFile, 'utf8'))
  : { pages: {}, pluginDisplays: {} };

// The folder of a plugin: 'markdown', and 'charts' for 'musikisum/educandu-plugin-charts'
const getPluginFolderName = pluginType => pluginType.replace(/^.*\/educandu-plugin-/, '');

// The types of the sections that a page shows at first (document, document input, revision, comparison)
function getSectionTypes({ doc, templateSections, documentRevision, revision, revisions }) {
  return [doc, documentRevision, revision, ...(revisions || []), { sections: templateSections }]
    .flatMap(sectionsOwner => sectionsOwner?.sections || [])
    .map(section => section.type);
}

// The client files that a page needs before it can start: its own code and the displays of the plugins on it
export function getFilesToPreload(pageName, initialState, { pages, pluginDisplays } = builtPageFiles) {
  const pluginFolderNames = ensureIsUnique(getSectionTypes(initialState).map(getPluginFolderName));
  return ensureIsUnique([
    ...(pages[pageName] || []),
    ...pluginFolderNames.flatMap(folderName => pluginDisplays[folderName] || [])
  ]);
}

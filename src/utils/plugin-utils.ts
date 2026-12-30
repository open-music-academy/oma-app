import type PluginRegistry from '../plugins/plugin-registry.js';
import { ensureIsUnique } from './array-utils.ts';

type RegisteredPlugin = NonNullable<ReturnType<PluginRegistry['getRegisteredPlugin']>>;

export function ensurePluginComponentAreLoadedForSections({
  sections,
  pluginRegistry,
  displayOnly
}: {
  sections: { type: string }[];
  pluginRegistry: PluginRegistry;
  displayOnly?: boolean;
}) {
  const neededSectionTypes = ensureIsUnique(sections.map(section => section.type));
  const neededDisplays: RegisteredPlugin[] = [];
  const neededEditors: RegisteredPlugin[] = [];

  for (const type of neededSectionTypes) {
    const plugin = pluginRegistry.getRegisteredPlugin(type);
    if (plugin) {
      if (!plugin.displayComponent) {
        neededDisplays.push(plugin);
      }
      if (!displayOnly && !plugin.editorComponent) {
        neededEditors.push(plugin);
      }
    }
  }

  return Promise.all([
    Promise.resolve(),
    ...neededDisplays.map(plugin => plugin.ensureDisplayComponentIsLoaded()),
    ...neededEditors.map(plugin => plugin.ensureEditorComponentIsLoaded())
  ]);
}

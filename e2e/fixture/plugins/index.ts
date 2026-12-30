import type { ContentContext } from './contents.ts';
import type { PublicDocumentDefinition } from '../types.ts';
import { PLUGIN_TYPES, pluginSections, pluginSlug, pluginTitle } from './contents.ts';

// One public document per enabled content plugin (key: `plugin:<type>`), created by the editor.
// They give the plugin tests and the screenshot gallery a stable page per plugin.
export function getPluginDocuments(ctx: ContentContext): PublicDocumentDefinition[] {
  return PLUGIN_TYPES.map(pluginType => ({
    key: `plugin:${pluginType}`,
    createdBy: 'editor',
    data: {
      title: pluginTitle(pluginType),
      shortDescription: `Fixture document for the ${pluginType} plugin.`,
      slug: pluginSlug(pluginType),
      language: 'en',
      tags: ['e2e', 'e2e-plugin'],
      sections: pluginSections(ctx, pluginType)
    }
  }));
}

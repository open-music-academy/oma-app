type PluginsHelpTexts = Record<string, Record<string, string>>;
type Settings = { pluginsHelpTexts?: PluginsHelpTexts; [key: string]: unknown };

// The settings every page contains. The help texts of the plugins are large and only read in the document editor, so
// pages only contain the languages in which each plugin has a help text; the dialog loads the text itself.
export function getPageSettings({ pluginsHelpTexts, ...otherSettings }: Settings) {
  const pluginsHelpLanguages = Object.fromEntries(
    Object.entries(pluginsHelpTexts ?? {})
      .map(([pluginType, texts]) => [pluginType, Object.keys(texts ?? {}).filter(language => texts[language])] as const)
      .filter(([, languages]) => languages.length)
  );
  return { ...otherSettings, pluginsHelpLanguages };
}

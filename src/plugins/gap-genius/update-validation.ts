import type { GapGeniusContent, Replacement } from './gap-genius-info.tsx';

const pluginContent: GapGeniusContent = {
  width: 100,
  text: '',
  cacheText: '',
  footnotes: false,
  showExample: false,
  showFillIns: false,
  replacements: []
};

const sanitizeReplacements = (replacements: unknown) => {
  if (!Array.isArray(replacements)) {
    return [];
  }
  const newReplacements = replacements.reduce<Replacement[]>((akku, replacement) => {
    if (typeof replacement?.index === 'number') {
      akku.push({
        index: replacement.index,
        expression: typeof replacement.expression === 'string' ? replacement.expression : '',
        gaptext: typeof replacement.gaptext === 'string' ? replacement.gaptext : '',
        list: Array.isArray(replacement.list)
          ? replacement.list.filter((item: unknown) => typeof item === 'string')
          : []
      });
    }
    return akku;
  }, []);
  return newReplacements;
};

const sanitizeContent = (loadedContent: unknown): GapGeniusContent => {
  if (!loadedContent || typeof loadedContent !== 'object') {
    return { ...pluginContent };
  }
  const storedContent = loadedContent as Record<string, unknown>;
  const updateContent: Record<string, unknown> = {};
  Object.keys(pluginContent).forEach(key => {
    if (key in storedContent) {
      updateContent[key] = key === 'replacements' ? sanitizeReplacements(storedContent[key]) : storedContent[key];
    } else {
      updateContent[key] = pluginContent[key as keyof GapGeniusContent];
    }
  });
  return updateContent as GapGeniusContent;
};

const Updater = {
  sanitizeContent
};

export default Updater;

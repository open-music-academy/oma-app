import type { ComponentType } from 'react';
import type { PluginInfo, SectionDisplayProps, SectionEditorProps } from './plugin-types.ts';

// Every plugin has its own type of content, which only the plugin itself knows
// biome-ignore lint/suspicious/noExplicitAny: see above
export type AnyPluginInfo = PluginInfo<any, any>;

class RegisteredPlugin {
  name: string;
  info: AnyPluginInfo;
  // Loaded on demand
  // biome-ignore lint/suspicious/noExplicitAny: see above
  editorComponent: ComponentType<SectionEditorProps<any>> | null;
  // biome-ignore lint/suspicious/noExplicitAny: see above
  displayComponent: ComponentType<SectionDisplayProps<any, any>> | null;

  constructor(name: string, info: AnyPluginInfo) {
    this.name = name;
    this.info = info;
    this.editorComponent = null;
    this.displayComponent = null;
  }

  async ensureDisplayComponentIsLoaded() {
    this.displayComponent = await this.info.resolveDisplayComponent();
  }

  async ensureEditorComponentIsLoaded() {
    this.editorComponent = await this.info.resolveEditorComponent();
  }
}

export default RegisteredPlugin;

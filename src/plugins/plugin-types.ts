import type { TFunction } from 'i18next';
import type { ComponentType, ReactElement } from 'react';
import type { PLUGIN_GROUP } from '../domain/constants.ts';

// The contract between the application and a plugin: the props of its two components and its info class. `Content` is
// what a section of the plugin stores (usually inferred from the schema in `validateContent`), `InputData` what a
// user's input in the section stores (plugins with `allowsInput` only).

export type PluginGroup = (typeof PLUGIN_GROUP)[keyof typeof PLUGIN_GROUP];

export type SectionContext = {
  // True while the section is shown in the editor
  isPreview: boolean;
};

export type SectionInputFile = {
  key: string;
  name: string;
  type: string;
  size: number;
  url: string;
};

export type SectionInput<InputData = unknown> = {
  data: InputData | null;
  files: SectionInputFile[];
};

export type SectionInputFileChanges = {
  // Pairs of the new file's key and the file
  addFiles?: [string, File][];
  // Keys of the files to remove
  removeFiles?: string[];
};

export type SectionDisplayProps<Content, InputData = unknown> = {
  context: SectionContext;
  content: Content;
  input: SectionInput<InputData>;
  canModifyInput: boolean;
  onInputChanged: (data: InputData | null, fileChanges?: SectionInputFileChanges) => void;
};

export type SectionEditorProps<Content> = {
  context: SectionContext;
  content: Content;
  onContentChanged: (content: Content) => void;
};

export interface PluginInfo<Content, InputData = unknown> {
  // Whether users can hand in input for a section (default: no)
  allowsInput?: boolean;
  getDisplayName(t: TFunction): string;
  getIcon(): ReactElement;
  getGroups(): PluginGroup[];
  resolveDisplayComponent(): Promise<ComponentType<SectionDisplayProps<Content, InputData>>>;
  resolveEditorComponent(): Promise<ComponentType<SectionEditorProps<Content>>>;
  getDefaultContent(t: TFunction): Content;
  // Throws a ValidationError if the content is not valid
  validateContent(content: unknown): void;
  cloneContent(content: Content): Content;
  // Removes the URLs of room media that cannot be accessed from the target room
  redactContent(content: Content, targetRoomId: string | null): Content;
  getCdnResources(content: Content): string[];
  // The text that is shown when two versions of the content are compared (default: the formatted content)
  getTextRepresentation?(content: Content): string;
}

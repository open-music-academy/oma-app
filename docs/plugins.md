# Plugins

A plugin is a section type of documents: a display, an editor, and an info class that tells the application about it. This page describes the contract; [recipes/add-a-plugin.md](recipes/add-a-plugin.md) goes through the steps for a new one.

If a change makes a statement here wrong, correct it in the same commit.

## Registration

- `src/plugins/plugin-registry.ts` lists the info classes of all plugins (`builtInPluginInfos`).
- `plugins` in `src/bootstrap/app-config.ts` enables them by type name and sets the order in which they are offered. `OMA_DISABLED_PLUGINS` turns some off for one environment. `annotation` is built in but not enabled.
- The container creates the info classes, so they can have `static dependencies` (often `GithubFlavoredMarkdown`).

## Files

In `src/plugins/<name>/`; only the specs are JavaScript.

| File | Content |
| --- | --- |
| `<name>-info.tsx` | The info class with the content schema |
| `<name>-display.tsx` | Shows the content |
| `<name>-editor.tsx` | Edits the content |
| `<name>-icon.tsx` | Icon in the plugin selector |
| `<name>.yml` | Translations. The built-in plugins use the folder name as namespace, the OMA plugins their type name |
| `<name>-info.spec.ts` | Unit tests of the info class |
| `<name>.css` | Only for what cannot be Tailwind classes, see [styling.md](styling.md) |

The file names matter: the build finds a plugin's display by its name, and the server derives the folder from the type name (`markdown` → `markdown`, `musikisum/educandu-plugin-charts` → `charts`) to preload it (`src/server/page-files.ts`).

## The info class

It implements `PluginInfo<Content, InputData>` from `src/plugins/plugin-types.ts`. A good example is `src/plugins/image/image-info.tsx`.

| Member | Purpose |
| --- | --- |
| `static typeName` | Stored in every section of the plugin. **Never change it** without a migration |
| `allowsInput` | `true` if room members can hand in input for the section |
| `getDisplayName(t)`, `getIcon()`, `getGroups()` | For the plugin selector; groups are in `PLUGIN_GROUP` |
| `resolveDisplayComponent()`, `resolveEditorComponent()` | Load the components with a dynamic `import()` |
| `getDefaultContent(t)` | The content of a new section; must pass `validateContent` |
| `validateContent(content)` | Throws a `ValidationError` if the content is not valid |
| `cloneContent(content)` | The content of a duplicated section, usually `cloneDeep`; new IDs where IDs must be unique |
| `redactContent(content, targetRoomId)` | Removes URLs of room media that readers in the target room cannot access; called when a section is copied elsewhere |
| `getCdnResources(content)` | All media files the content refers to |

- **The content type is inferred from the schema** (`export type XContent = z.infer<typeof contentSchema>`), not written a second time.
- **`validateContent` runs on every save, for all sections of the document**, not when a document is loaded. If a new schema rejects stored content, documents with it can still be read but no longer be saved. So a changed schema needs a migration of the stored content, or new properties are optional.
- **`getCdnResources` must be complete.** A file it does not name counts as unused in the media library, where it may be deleted.
- Use `couldAccessUrlFromRoom` and `isInternalSourceType` from `src/utils/source-utils.ts`, and `redactCdnResources` / `extractCdnResources` of `GithubFlavoredMarkdown` for URLs in Markdown texts.

## The components

The display gets `SectionDisplayProps`, the editor `SectionEditorProps` (`plugin-types.ts`).

- The display is rendered on the server, too: no `window` or `document` outside effects and event handlers. Libraries that need the browser are imported in an effect.
- The editor calls `onContentChanged` with the complete new content. It need not be valid while the user is typing; invalid content cannot be saved.
- Show media with `getAccessibleUrl({ url, cdnRootUrl })`: contents store portable `cdn://` URLs.
- Give the width with `contentWidthClassName(width)` (`src/components/utility-classes.ts`).

### Input

With `allowsInput`, the display also uses `input`, `canModifyInput` and `onInputChanged(data, fileChanges)`. The application stores the data in the user's document input; the plugin makes no API call. Input exists only for documents in rooms. Examples: `select-field` (simple data), `file-upload-field` (files), `whiteboard` (large data).

A section with `allowsInput` gets a colored border. A display that currently takes no input sets `data-no-input` on its outer element, which removes it.

## Loading

`RegisteredPlugin` wraps each info object and keeps its loaded components. The server loads all of them at the start. The browser loads displays before hydration for the sections on the page, and an editor when a section is first edited.

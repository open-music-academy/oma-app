# List

A list with collapsible items, created from a CSV file.

- Create a list with collapsible data from a CSV file
- Edit the CSV headers
- Change the order of columns
- Download the modified CSV file
- Search for list items

## Names

Documents store the type name: never change it. The translation namespace is the type name. The CSS classes are internal (no content uses them: Markdown is rendered without HTML, embedded HTML runs in its own frame) and are being replaced by Tailwind classes (D-078).

- Type name and translation namespace: `benewagner/educandu-plugin-list`
- CSS classes: `List-*`
- Translations: `list.yml`

## Origin

Formerly the separate repository `educandu-plugin-list` (version 2.1.8), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build. Its changelog is in [docs/history/list-changelog.md](../../../docs/history/list-changelog.md).

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

# List

A list with collapsible items, created from a CSV file.

- Create a list with collapsible data from a CSV file
- Edit the CSV headers
- Change the order of columns
- Download the modified CSV file
- Search for list items

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `benewagner/educandu-plugin-list`
- CSS classes: `List-*`
- Translations: `list.yml`

## Origin

Formerly the separate repository `educandu-plugin-list` (version 2.1.8), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build. Its changelog is in [docs/history/list-changelog.md](../../../docs/history/list-changelog.md).

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

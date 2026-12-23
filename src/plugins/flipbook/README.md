# Flipbook

Displays pages as an interactive book with a page-flip animation.

- **Image pages:** full-page images (photos, music manuscripts, scores)
- **Text pages:** Markdown text on a paper-tone background
- **Image and text pages:** `@IMG` in the text positions the image, with optional float (left or right) and size
- **ABC and text pages:** ABC notation rendered with [abcjs](https://www.abcjs.net), combined with Markdown text; `@ABC` in the text positions the notation
- **Book cover:** configurable front and back cover with title, subtitle and edition
- Drag-and-drop page reordering and a live preview in the editor

Developer notes (German, partly out of date): [CLAUDE.md](CLAUDE.md).

## Names

Documents store the type name: never change it. The translation namespace is the type name. The CSS classes are internal (no content uses them: Markdown is rendered without HTML, embedded HTML runs in its own frame) and are being replaced by Tailwind classes (D-078).

- Type name and translation namespace: `musikisum/educandu-plugin-flipbook`
- CSS classes: `EP_Musikisum_Flipbook_*`
- Translations: `flipbook.yml`

## Origin

Formerly the separate repository `educandu-plugin-flipbook` (version 1.5.0), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

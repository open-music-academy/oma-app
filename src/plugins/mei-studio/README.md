# MEI Studio

Imports MEI (Music Encoding Initiative) files and displays the notation (rendered with verovio, which needs a patch, see decision D-025), with playback and practice controls.

## Names

Documents store the type name: never change it. The translation namespace is the type name. The CSS classes are internal (no content uses them: Markdown is rendered without HTML, embedded HTML runs in its own frame) and are being replaced by Tailwind classes (D-078).

- Type name and translation namespace: `musikisum/educandu-plugin-mei-studio`
- CSS classes: `EP_Musikisum_MeiStudio_*`
- Translations: `mei-studio.yml`

## Origin

Formerly the separate repository `educandu-plugin-mei-studio` (version 1.1.3), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build. Its changelog is in [docs/history/mei-studio-changelog.md](../../../docs/history/mei-studio-changelog.md).

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

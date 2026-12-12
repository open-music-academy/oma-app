# Piano

A piano that can be played with a MIDI device or the mouse, with basic ear training:

- intervals
- chords
- note sequences

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `benewagner/educandu-plugin-piano`
- CSS classes: `Piano-*`
- Translations: `piano.yml`

## Origin

Formerly the separate repository `educandu-plugin-piano` (version 1.1.5), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build. Its changelog is in [docs/history/piano-changelog.md](../../../docs/history/piano-changelog.md).

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

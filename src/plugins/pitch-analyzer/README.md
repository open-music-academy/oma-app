# Pitch analyzer

Organizes tone input into pitch-class sets, shows the set names and further information. `examples/` holds sample files (MusicXML, JSON).

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `musikisum/educandu-plugin-pitch-analyzer`
- CSS classes: `EP_Educandu_PitchAnalyzer_*`
- Translations: `translations.yml`

## Origin

Formerly the separate repository `pitch-analyzer-plugin` (version 1.1.85), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

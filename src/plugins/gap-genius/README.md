# Gap genius

Gap texts and footnote texts ("Gap or footnote text" in the plugin menu).

Developer notes (German, partly out of date): [CLAUDE.md](CLAUDE.md).

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `musikisum/educandu-plugin-gap-genius`
- CSS classes: `EP_Educandu_Gap_Genius_*`
- Translations: `gap-genius.yml`

## Origin

Formerly the separate repository `gap-genius-plugin` (version 1.0.11), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

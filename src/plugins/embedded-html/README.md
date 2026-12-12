# Embedded HTML

Hosts a static website (HTML, CSS and JavaScript) in a sandboxed iframe.

Developer notes (German, partly out of date): [CLAUDE.md](CLAUDE.md).

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `musikisum/educandu-plugin-embedded-html`
- CSS classes: `EP_Musikisum_EmbeddedHtml_*`
- Translations: `embedded-html.yml`

## Origin

Formerly the separate repository `educandu-plugin-embedded-html` (version 1.2.1), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

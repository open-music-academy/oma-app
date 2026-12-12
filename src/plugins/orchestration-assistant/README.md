# Orchestration assistant

Information about musical instruments, orchestration and instrumentation: timbre, playing techniques, notation, ensemble combinations and common repertoire, for music theory, arranging and composition.

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `musikisum/educandu-plugin-orchestration-assistant`
- CSS classes: `EP_Educandu_Orchestration_Assistant_*`
- Translations: `orchestration-assistant.yml`

## Origin

Formerly the separate repository `orchestration-assistant-plugin` (version 1.0.6), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

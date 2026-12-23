# Progression models

Progression models for musical analysis, illustrated with music examples, for developing listening skills. The models can be combined into larger musical forms and used for practice.

## Names

Documents store the type name: never change it. The translation namespace is the type name. The CSS classes are internal (no content uses them: Markdown is rendered without HTML, embedded HTML runs in its own frame) and are being replaced by Tailwind classes (D-078).

- Type name and translation namespace: `musikisum/educandu-plugin-progression-models`
- CSS classes: `EP_Educandu_Progression_Models_*`
- Translations: `progression-models.yml`

## Origin

Formerly the separate repository `progression-models-plugin` (version 2.1.2), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

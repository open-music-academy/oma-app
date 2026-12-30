# Charts

Charts (chart.js) in two modes:

- **Chart:** a chart from data entered or uploaded in the editor
- **Voting:** a poll that readers answer (single or multiple choice), with the aggregated result shown as a chart

Developer notes (German, partly out of date): [CLAUDE.md](CLAUDE.md).

## Names

Documents store the type name: never change it. The translation namespace is the type name. The styles are Tailwind classes in the components.

- Type name and translation namespace: `musikisum/educandu-plugin-charts`
- Translations: `charts.yml`

## Origin

Formerly the separate repository `educandu-plugin-charts` (version 1.2.3), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

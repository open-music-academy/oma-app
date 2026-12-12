# Charts

Charts (chart.js) in two modes:

- **Chart:** a chart from data entered or uploaded in the editor
- **Voting:** a poll that readers answer (single or multiple choice), with the aggregated result shown as a chart

Developer notes (German, partly out of date): [CLAUDE.md](CLAUDE.md).

## Names that existing content depends on

Never change these: documents store the type name, and the CSS classes and translation namespace are used by existing content.

- Type name and translation namespace: `musikisum/educandu-plugin-charts`
- CSS classes: `EP_Musikisum_Charts_*`
- Translations: `charts.yml`

## Origin

Formerly the separate repository `educandu-plugin-charts` (version 1.2.3), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/environment-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.

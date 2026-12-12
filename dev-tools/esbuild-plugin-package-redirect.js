// Resolves a package to another installed package, but only for imports from certain files.
// Used where two parts of the app need different versions of one package, which one package.json
// cannot express: the second version is installed under an alias name
// ("gap-genius-chart.js": "npm:chart.js@4.4.8"), and this plugin sends the imports of the files that
// need it there, including the imports inside other aliased packages (decision D-033).
//
// rules: [{ importer: RegExp (tested against the importing file's path), from: 'chart.js', to: 'gap-genius-chart.js' }]
// Subpath imports follow ('chart.js/helpers' → 'gap-genius-chart.js/helpers').
export function packageRedirectPlugin(rules) {
  return {
    name: 'package-redirect',
    setup(build) {
      for (const { importer, from, to } of rules) {
        const filter = new RegExp(`^${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(/.*)?$`);
        build.onResolve({ filter }, async args => {
          if (args.pluginData?.packageRedirect || !importer.test(args.importer)) {
            // esbuild resolves the import as usual
            return null;
          }
          const result = await build.resolve(to + args.path.slice(from.length), {
            kind: args.kind,
            importer: args.importer,
            resolveDir: args.resolveDir,
            pluginData: { packageRedirect: true }
          });
          if (result.errors.length) {
            return { errors: result.errors };
          }
          return { path: result.path, external: result.external, sideEffects: result.sideEffects };
        });
      }
    }
  };
}

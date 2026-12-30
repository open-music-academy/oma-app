import type { Plugin } from 'esbuild';

// esbuild plugin that sends the imports of a package that certain files make to another package or another file of it.
// Example: react-pdf imports "pdfjs-dist", but the application ships the build for older browsers.
//
// rules: [{ importer: RegExp (tested against the importing file's path), from: 'pdfjs-dist', to: 'pdfjs-dist/legacy/build/pdf.mjs' }]
// Subpath imports follow ('a/helpers' → 'b/helpers').
export function packageRedirectPlugin(rules: { importer: RegExp; from: string; to: string }[]): Plugin {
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

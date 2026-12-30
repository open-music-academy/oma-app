import type { Plugin } from 'esbuild';
import { promises as fs } from 'node:fs';

// verovio's WASM loader (dist/verovio-module.mjs) contains a Node.js-only branch with
// `await import("node:module")`, which esbuild cannot resolve when it bundles for the browser.
// The mei-studio plugin used to patch the file in node_modules with a postinstall script. This
// esbuild plugin makes the same replacement at bundle time, so the bundle stays identical and
// node_modules is not changed (decision D-025). The build fails if the snippet is missing, because
// then verovio has changed and the bundle would break or differ.
const ORIGINAL_SNIPPET = 'await import("node:module")';
const PATCHED_SNIPPET = 'await import(["node","module"].join(":"))';

export function verovioNodeModuleImportPlugin(): Plugin {
  return {
    name: 'verovio-node-module-import',
    setup(build) {
      build.onLoad({ filter: /[\\/]verovio[\\/]dist[\\/]verovio-module\.mjs$/ }, async args => {
        const contents = await fs.readFile(args.path, 'utf8');
        if (contents.includes(ORIGINAL_SNIPPET)) {
          return { contents: contents.replace(ORIGINAL_SNIPPET, PATCHED_SNIPPET), loader: 'js' };
        }
        // node_modules patched by the former postinstall script of the mei-studio package
        if (contents.includes(PATCHED_SNIPPET)) {
          return { contents, loader: 'js' };
        }
        throw new Error(
          `verovio-node-module-import: '${ORIGINAL_SNIPPET}' not found in ${args.path}; verovio has changed, check the patch (D-025)`
        );
      });
    }
  };
}

// The development tasks of oma-app (formerly the gulpfile): build, development server, lint, tests, e2e,
// Docker services. "node dev-tools/run.ts <task> [--args]" runs one; the package.json scripts name them.
import path from 'node:path';
import { glob } from 'glob';
import selfsigned from 'selfsigned';
import NodeGraceful from 'node-graceful';
import { promises as fs, watch } from 'node:fs';
import { spawn } from 'node:child_process';
import realFavicon from 'gulp-real-favicon';
import type { BuildContext } from 'esbuild';
import { cliArgs } from './cli.ts';
import { tailwind } from './tailwind.ts';
import { addShadcnComponents } from './shadcn.ts';
import { biome } from './biome.ts';
import { vitest } from './vitest.ts';
import { esbuild } from './esbuild.ts';
import { getEnvAsString } from './env.ts';
import { typescript } from './typescript.ts';
import { compressFiles } from './compression.ts';
import { mergeYamlFilesToJson, writeTranslationFiles } from './helpers.ts';
import { MongoContainer } from './mongo-container.ts';
import { MinioContainer } from './minio-container.ts';
import { MaildevContainer } from './maildev-container.ts';
import { runInteractiveMigrations } from './migrations.ts';
import { TunnelProxyContainer } from './tunnel-proxy-container.ts';
import { verovioNodeModuleImportPlugin } from './esbuild-plugin-verovio.ts';
import { pageFilesPlugin } from './esbuild-plugin-page-files.ts';
import { packageRedirectPlugin } from './esbuild-plugin-package-redirect.ts';
import { LoadBalancedNodeProcessGroup } from './load-balanced-node-process-group.ts';
import { NodeProcess, SERVER_SOURCE_NODE_ARGS } from './node-process.ts';

// The import is the CommonJS module itself, its types describe a default export
const Graceful = NodeGraceful as unknown as (typeof NodeGraceful)['default'];

let currentApp: NodeProcess | LoadBalancedNodeProcessGroup | null = null;
let isInWatchMode = false;
let currentCdnProxy: NodeProcess | null = null;
let currentAppBuildContext: BuildContext | null = null;
let currentE2eProcess: { exited: Promise<number | null> } | null = null;
let currentE2eEnvironment: { stop: () => Promise<unknown> } | null = null;

process.env.NODE_ENV ||= 'development';

// Development settings of the OMA app (from oma-web's gulpfile)
const omaEnv = {
  OMA_APP_ROOT_URL: 'http://localhost:3000',
  OMA_WEB_CONNECTION_STRING:
    'mongodb://root:rootpw@localhost:27017/dev-educandu-db?replicaSet=educandurs&authSource=admin',
  OMA_CDN_ENDPOINT: 'http://localhost:9000',
  OMA_CDN_REGION: 'eu-central-1',
  OMA_CDN_ACCESS_KEY: 'UVDXF41PYEAX0PXD8826',
  OMA_CDN_SECRET_KEY: 'SXtajmM3uahrQ1ALECh3Z3iKT76s2s5GBJlbQMZx',
  OMA_CDN_BUCKET_NAME: 'dev-educandu-cdn',
  OMA_CDN_ROOT_URL: 'http://localhost:9000/dev-educandu-cdn',
  OMA_ALLOWED_LICENSES: 'CC0-1.0,CC-BY-4.0,CC-BY-SA-4.0,CC-BY-NC-4.0,CC-BY-NC-SA-4.0,CC-BY-ND-4.0,CC-BY-NC-ND-4.0,MIT',
  OMA_SESSION_SECRET: 'd4340515fa834498b3ab1aba1e4d9013',
  OMA_SESSION_COOKIE_DOMAIN: 'localhost',
  OMA_SESSION_COOKIE_NAME: 'SESSION_ID_OMA_LOCAL',
  OMA_CONSENT_COOKIE_NAME_PREFIX: 'CONSENT_OMA_LOCAL',
  OMA_UPLOAD_LIABILITY_COOKIE_NAME: 'UPLOAD_LIABILITY_OMA_LOCAL',
  OMA_ANNOUNCEMENT_COOKIE_NAME_PREFIX: 'ANNOUNCEMENT_OMA_LOCAL',
  OMA_X_ROOMS_AUTH_SECRET: 'F3BCBB69EC8442E79AE3D0EA9647AA96',
  OMA_EMAIL_SENDER_ADDRESS: 'educandu-test-app@test.com',
  OMA_SMTP_OPTIONS: 'smtp://127.0.0.1:8025/?ignoreTLS=true',
  OMA_INITIAL_USER: JSON.stringify({ displayName: 'test', password: 'test', email: 'test@test.com' }),
  OMA_EXPOSE_ERROR_DETAILS: true.toString(),
  OMA_SKIP_MAINTENANCE: false.toString(),
  OMA_AMB_API_KEY: 'ABEE12673E7044D89F5D908893BABE77',
  OMA_SAML_AUTH_DECRYPTION: process.env.TUNNEL_WEBSITE_SAML_AUTH_DECRYPTION || '',
  OMA_SAML_IDENTITY_PROVIDER_KEYS: 'hfmutm, hfmn, samltest',
  OMA_TRUST_PROXY: true.toString()
};

const mongoContainer = new MongoContainer({
  port: 27017,
  rootUser: 'root',
  rootPassword: 'rootpw',
  replicaSetName: 'educandurs'
});

// The unit tests' own MongoDB, with its data in RAM: every database spec creates its own database, and
// creating the collections and indexes takes 0.1 s there instead of 2.4 s on a disk
const mongoTestContainer = new MongoContainer({
  name: 'mongo-test',
  port: 27018,
  rootUser: 'root',
  rootPassword: 'rootpw',
  replicaSetName: 'educandurs',
  tmpfs: ['/data/db']
});

const minioContainer = new MinioContainer({
  port: 9000,
  accessKey: 'UVDXF41PYEAX0PXD8826',
  secretKey: 'SXtajmM3uahrQ1ALECh3Z3iKT76s2s5GBJlbQMZx',
  initialBuckets: ['dev-educandu-cdn']
});

const maildevContainer = new MaildevContainer({
  smtpPort: 8025,
  frontendPort: 8000
});

Graceful.on('exit', async () => {
  await currentAppBuildContext?.dispose();
  await currentApp?.waitForExit();
  await currentCdnProxy?.waitForExit();
  await currentE2eProcess?.exited;
  await currentE2eEnvironment?.stop();
});

type Task = () => unknown;

// Runs tasks one after the other, or all at the same time
const series =
  (...tasks: Task[]) =>
  async () => {
    for (const task of tasks) {
      await task();
    }
  };
const parallel =
  (...tasks: Task[]) =>
  () =>
    Promise.all(tasks.map(task => task()));

async function deleteFiles(...patterns: string[]) {
  const paths = await glob(patterns);
  await Promise.all(paths.map(filePath => fs.rm(filePath, { recursive: true, force: true })));
}

export async function clean() {
  await deleteFiles('dist', 'coverage');
}

export async function cleanCss() {
  await deleteFiles('dist/client/**/*.{css,css.br,css.gz,css.map,css.map.br,css.map.gz}');
}

export async function cleanJs() {
  await deleteFiles('dist/client/**/*.{js,js.br,js.gz,js.map,js.map.br,js.map.gz}');
}

// Biome: lint rules and formatting of the JavaScript and TypeScript files (biome.json)
export async function lint() {
  await biome.check();
}

export async function fix() {
  await biome.fix();
}

// TypeScript: checks the .ts and .tsx files (tsconfig.json)
export async function typecheck() {
  await typescript.check();
}

export async function test() {
  await mongoTestUp();
  await vitest.coverage();
}

export async function testWatch() {
  await mongoTestUp();
  await vitest.watch();
}

// Fast feedback while working: lint, type check and unit tests at the same time; all three report, even if one fails.
// With paths ("pnpm check src/plugins/charts"), only the specs there run. Vitest's own selection (--changed) is no
// help: most specs import the whole server, so finding and running the affected ones takes longer than running all.
export async function check() {
  await mongoTestUp();
  const paths = process.argv.slice(3).filter(arg => !arg.startsWith('-'));
  const results = await Promise.allSettled([lint(), typecheck(), vitest.run(...paths)]);
  const failedNames = ['lint', 'type check', 'unit tests'].filter((_, index) => results[index].status === 'rejected');
  if (failedNames.length) {
    throw new Error(`Failed: ${failedNames.join(', ')} (see the output above)`);
  }
}

// The translations of all src/**/*.yml files, merged into one file that the server reads at startup
// All translations in one file for the server, and a file with a hashed name for each language for the browser
export async function buildTranslations() {
  await fs.mkdir('dist', { recursive: true });
  const translations = await mergeYamlFilesToJson({
    inputFilesPattern: './src/**/*.yml',
    outputFile: './dist/resources.json'
  });
  await deleteFiles('dist/client/translations-*.{json,json.br,json.gz}');
  await writeTranslationFiles({
    translations,
    outputDir: './dist/client',
    // E-mails are written on the server only
    ignoredNamespaces: ['mailService']
  });
}

// Adds shadcn/ui components: "pnpm ui:add button tooltip" (see shadcn.ts)
export function uiAdd() {
  const args = process.argv.slice(3);
  return addShadcnComponents(
    args.filter(arg => !arg.startsWith('-')),
    { overwrite: args.includes('--overwrite') }
  );
}

// Tailwind CSS with shadcn/ui (tailwind-[hash].css); its classes are in the files that src/tailwind.css names
export async function buildCss() {
  await tailwind.compile({
    inputFile: './src/tailwind.css',
    outputFile: './dist/client/tailwind-[hash].css',
    minify: true
  });
}

// The client bundle; the metafile (bundle contents, for comparisons) goes next to dist/client/, not into it
export async function buildJs() {
  if (currentAppBuildContext) {
    await currentAppBuildContext.rebuild();
  } else {
    currentAppBuildContext = await esbuild.bundle({
      entryPoints: ['./src/main.ts'],
      outdir: './dist/client',
      minify: true,
      incremental: isInWatchMode,
      inject: ['./src/polyfills.ts'],
      metaFilePath: './dist/.meta.json',
      plugins: [
        verovioNodeModuleImportPlugin(),
        pageFilesPlugin({ outputFile: './dist/page-files.json' }),
        packageRedirectPlugin([
          // pdf.js' build for older browsers, matching the worker that PdfJsApiController serves
          {
            importer: /[\\/]node_modules[\\/]react-pdf[\\/]/,
            from: 'pdfjs-dist',
            to: 'pdfjs-dist/legacy/build/pdf.mjs'
          }
        ])
      ]
    });
  }
}

// The server, compiled file by file into dist/server/ for running it with plain node ("pnpm start", Docker
// image, e2e tests); the development server runs the sources with tsx instead
export async function buildServer() {
  await deleteFiles('dist/server');
  const { fileCount } = await esbuild.transpileDir({
    inputDir: 'src',
    outputDir: 'dist/server',
    ignore: ['src/**/*.spec.{ts,tsx}', 'src/test-helper.ts', 'src/test-setup.ts', 'src/test-types.ts']
  });
  console.log(`Compiled the server: ${fileCount} files into dist/server/`);
}

// Builds the application: client bundle and CSS (dist/client/), translations (dist/resources.json) and the
// server (dist/server/). Pre-compressing the files is a separate task for the Docker image (decision D-027).
export const build = parallel(buildJs, buildCss, buildTranslations, buildServer);

// Pre-compresses the client build and the static files (brotli and gzip), for the Docker image;
// files that already have compressed variants (some are committed in src/static) are skipped
export async function compress() {
  await compressFiles({ sourceDir: ['./dist/client', './src/static'] });
}

export function faviconGenerate() {
  return new Promise<void>(resolve => {
    realFavicon.generateFavicon(
      {
        masterPicture: 'src/favicon/favicon.png',
        dest: 'src/static',
        iconsPath: '/',
        design: {
          ios: {
            pictureAspect: 'backgroundAndMargin',
            backgroundColor: '#ffffff',
            margin: '14%',
            assets: {
              ios6AndPriorIcons: false,
              ios7AndLaterIcons: false,
              precomposedIcons: false,
              declareOnlyDefaultIcon: true
            },
            appName: 'Open Music Academy'
          },
          desktopBrowser: {},
          windows: {
            pictureAspect: 'noChange',
            backgroundColor: '#2b5797',
            onConflict: 'override',
            assets: {
              windows80Ie10Tile: false,
              windows10Ie11EdgeTiles: {
                small: false,
                medium: true,
                big: false,
                rectangle: false
              }
            },
            appName: 'Open Music Academy'
          },
          androidChrome: {
            pictureAspect: 'backgroundAndMargin',
            margin: '17%',
            backgroundColor: '#ffffff',
            themeColor: '#ffffff',
            manifest: {
              name: 'Open Music Academy',
              display: 'standalone',
              orientation: 'notSet',
              onConflict: 'override',
              declared: true
            },
            assets: {
              legacyIcon: false,
              lowResolutionIcons: false
            }
          },
          safariPinnedTab: {
            pictureAspect: 'blackAndWhite',
            threshold: 71.09375,
            themeColor: '#5bbad5'
          }
        },
        settings: {
          scalingAlgorithm: 'Mitchell',
          errorOnImageTooSmall: true,
          readmeFile: false,
          htmlCodeFile: false,
          usePathAsIs: false
        },
        versioning: {
          paramName: 'v',
          paramValue: 'cakfaagbe'
        },
        markupFile: 'src/favicon/favicon-data.json'
      },
      async () => {
        const faviconData = await fs.readFile('src/favicon/favicon-data.json', 'utf8');
        const faviconDataPrettified = JSON.stringify(JSON.parse(faviconData), null, 2);
        await fs.writeFile('src/favicon/favicon-data.json', faviconDataPrettified, 'utf8');
        resolve();
      }
    );
  });
}

// Known bug B-007 (issues.md): the comma operator makes faviconData the string 'utf8', so this task
// cannot work. Kept as in oma-web until the bugs are re-assessed (decision D-018).
export async function faviconCheckUpdate() {
  // @ts-expect-error: the left side of the comma has no effect (B-007)
  // biome-ignore lint/complexity/noCommaOperator: known bug B-007, kept until the bugs are re-assessed (D-018)
  const faviconData = await ('src/favicon/favicon-data.json', 'utf8');
  const currentVersion = JSON.parse(faviconData).version;
  await new Promise(resolve => {
    realFavicon.checkForUpdates(currentVersion, resolve);
  });
}

export async function maildevUp() {
  await maildevContainer.ensureIsRunning();
}

export async function maildevDown() {
  await maildevContainer.ensureIsRemoved();
}

export async function mongoUp() {
  await mongoContainer.ensureIsRunning();
}

export async function mongoDown() {
  await mongoContainer.ensureIsRemoved();
}

export async function mongoTestUp() {
  await mongoTestContainer.ensureIsRunning();
  await mongoTestContainer.waitUntilReady();
}

export async function mongoTestDown() {
  await mongoTestContainer.ensureIsRemoved();
}

export async function minioUp() {
  await minioContainer.ensureIsRunning();
}

export async function minioDown() {
  await minioContainer.ensureIsRemoved();
}

export async function createSamlCertificate() {
  const { domain, days, dir } = cliArgs;
  const outputDirectory = dir || './certificates';
  const attributes = [{ name: 'commonName', value: domain! }];
  const notAfterDate = new Date();
  notAfterDate.setDate(notAfterDate.getDate() + (days || 100 * 365));
  const pems = await selfsigned.generate(attributes, { notAfterDate });

  console.log(pems);

  const decryptionJson = JSON.stringify({ pvk: pems.private, cert: pems.cert });

  await fs.mkdir(outputDirectory, { recursive: true });

  await Promise.all([
    fs.writeFile(`${outputDirectory}/${domain}.crt`, pems.cert, 'utf8'),
    fs.writeFile(`${outputDirectory}/${domain}.pub`, pems.public, 'utf8'),
    fs.writeFile(`${outputDirectory}/${domain}.key`, pems.private, 'utf8'),
    fs.writeFile(`${outputDirectory}/${domain}-saml-auth-decryption.json`, decryptionJson, 'utf8')
  ]);
}

export async function startServer() {
  const { instances, tunnel } = cliArgs;

  const tunnelToken = tunnel ? getEnvAsString('TUNNEL_TOKEN') : null;
  const tunnelWebsiteDomain = tunnel ? getEnvAsString('TUNNEL_WEBSITE_DOMAIN') : null;
  const tunnelWebsiteCdnDomain = tunnel ? getEnvAsString('TUNNEL_WEBSITE_CDN_DOMAIN') : null;

  if (tunnel) {
    console.log('Opening tunnel connections');
    const websiteTunnel = new TunnelProxyContainer({
      name: 'oma-web-tunnel',
      tunnelToken: tunnelToken!,
      tunnelDomain: tunnelWebsiteDomain!,
      localPort: 3000
    });

    const websiteCdnTunnel = new TunnelProxyContainer({
      name: 'oma-web-cdn-tunnel',
      tunnelToken: tunnelToken!,
      tunnelDomain: tunnelWebsiteCdnDomain!,
      localPort: 10000
    });

    await Promise.all([websiteTunnel.ensureIsRunning(), websiteCdnTunnel.ensureIsRunning()]);

    Graceful.on('exit', async () => {
      console.log('Closing tunnel connections');
      await Promise.all([websiteTunnel.ensureIsRemoved(), websiteCdnTunnel.ensureIsRemoved()]);
    });
  }

  const finalOmaEnv = {
    NODE_ENV: process.env.NODE_ENV,
    ...omaEnv,
    OMA_CDN_ROOT_URL: tunnel ? `https://${tunnelWebsiteCdnDomain}` : 'http://localhost:10000',
    OMA_SESSION_COOKIE_DOMAIN: tunnel ? tunnelWebsiteDomain! : omaEnv.OMA_SESSION_COOKIE_DOMAIN,
    OMA_SAML_AUTH_DECRYPTION: tunnel ? omaEnv.OMA_SAML_AUTH_DECRYPTION : '',
    OMA_SAML_IDENTITY_PROVIDER_KEYS: tunnel ? omaEnv.OMA_SAML_IDENTITY_PROVIDER_KEYS : ''
  };

  currentCdnProxy = new NodeProcess({
    script: 'node_modules/@educandu/rooms-auth-lambda/src/dev-server/run.js',
    env: {
      NODE_ENV: process.env.NODE_ENV,
      PORT: 10000,
      WEBSITE_BASE_URL: tunnel ? `https://${tunnelWebsiteDomain}` : 'http://localhost:3000',
      CDN_BASE_URL: 'http://localhost:9000/dev-educandu-cdn',
      SESSION_COOKIE_NAME: omaEnv.OMA_SESSION_COOKIE_NAME,
      X_ROOMS_AUTH_SECRET: omaEnv.OMA_X_ROOMS_AUTH_SECRET
    }
  });

  if (instances && instances > 1) {
    currentApp = new LoadBalancedNodeProcessGroup({
      script: 'src/index.ts',
      nodeArgs: SERVER_SOURCE_NODE_ARGS,
      loadBalancerPort: 3000,
      getNodeProcessPort: index => 4000 + index,
      instanceCount: instances,
      getInstanceEnv: index => ({
        ...finalOmaEnv,
        OMA_PORT: (4000 + index).toString()
      })
    });
  } else {
    currentApp = new NodeProcess({
      script: 'src/index.ts',
      nodeArgs: SERVER_SOURCE_NODE_ARGS,
      env: {
        ...finalOmaEnv,
        OMA_PORT: (3000).toString()
      }
    });
  }

  await Promise.all([currentCdnProxy.start(), currentApp.start()]);
}

export async function restartServer() {
  await currentApp!.restart({
    OMA_SKIP_MAINTENANCE: true.toString()
  });
}

export async function migrate() {
  await runInteractiveMigrations({
    migrationsDirectory: 'migrations',
    migrationFileNamePattern: /^educandu-\d{4}-\d{2}-\d{2}-.*(?<!\.spec)(?<!\.specs)(?<!\.test)\.(js|ts)$/
  });
}

export const up = parallel(mongoUp, minioUp, maildevUp);

export const down = parallel(mongoDown, mongoTestDown, minioDown, maildevDown);

// Client, CSS and translations; the development server runs the sources, so it needs no compiled server
const buildForDevelopment = parallel(buildJs, buildCss, buildTranslations);

export const serve = series(clean, parallel(up, buildForDevelopment), startServer);

// Nothing gets published or deployed before the cutover: GitHub workflows may only lint, test and build.
// This check scans all workflows and local actions in .github/ and catches publishing steps that come in
// with imported repositories (decision D-021). GitHub only reads workflows from the root .github folder,
// so a .github folder anywhere else (left over from an imported repository) is an error as well.
const FORBIDDEN_WORKFLOW_PATTERNS = [
  /\b(npm|yarn|pnpm) publish\b/,
  /\bdocker push\b/,
  // docker/build-push-action and "docker build": only "push: false" is allowed, no expression either
  // ("push:" without a value on its line is the workflow trigger)
  /^[ \t]*push:[ \t]+(?!false\b)\S/m,
  /\s--push\b/,
  /\bpush=true\b/,
  /\btype=registry\b/,
  /docker\/login-action/,
  /id-token:\s*write/,
  /codecov/i
];

export async function verifyWorkflows() {
  const fileNames = await fs.readdir('.github', { recursive: true });
  const violations: string[] = [];
  for (const fileName of fileNames.filter(name => /\.ya?ml$/.test(name))) {
    const content = await fs.readFile(`.github/${fileName}`, 'utf8');
    for (const pattern of FORBIDDEN_WORKFLOW_PATTERNS) {
      if (pattern.test(content)) {
        violations.push(`.github/${fileName}: ${pattern}`);
      }
    }
  }
  const nestedGithubFolders = await glob('**/.github/', {
    dot: true,
    ignore: ['.github/**', '**/node_modules/**', '.git/**']
  });
  for (const folder of nestedGithubFolders) {
    violations.push(`${folder}: .github folders are only allowed at the repository root`);
  }
  if (violations.length) {
    throw new Error(`Workflows and actions must not publish or deploy anything (D-021):\n${violations.join('\n')}`);
  }
}

export const verify = series(verifyWorkflows, lint, typecheck, test, build);

// End-to-end tests (Playwright), see e2e/README.md. Arguments for all e2e tasks:
//   --spec <path>   only test files whose path matches (e.g. --spec rooms), can be repeated
//   --grep <text>   only tests whose title matches
//   --workers <n>   number of parallel workers
//   --external      use the environment started by "pnpm e2e:serve" instead of starting one
async function runPlaywright({ args, env = {} }: { args: string[]; env?: Record<string, string> }) {
  const { spec, grep, workers, external } = cliArgs;
  const grepArgs = grep ? ['--grep', grep] : [];
  const workerArgs = workers ? ['--workers', workers] : [];
  const specArgs = spec ?? [];
  // The global settings tests depend on all other tests (they run last). For a filtered run, that
  // dependency would pull in the whole suite, so it is skipped.
  const noDepsArgs = args[0] === 'test' && (grep || spec) ? ['--no-deps'] : [];
  const fullArgs = [
    'node_modules/@playwright/test/cli.js',
    ...args,
    ...grepArgs,
    ...workerArgs,
    ...noDepsArgs,
    ...specArgs
  ];
  const fullEnv: NodeJS.ProcessEnv = { ...process.env, ...env };
  if (external) {
    fullEnv.E2E_EXTERNAL_SERVER = '1';
  }

  const child = spawn(process.execPath, fullArgs, { env: fullEnv, stdio: 'inherit' });
  const exited = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', resolve);
  });
  currentE2eProcess = { exited };

  const code = await exited;
  currentE2eProcess = null;
  if (code !== 0) {
    throw new Error(`Playwright exited with code ${code}`);
  }
}

const e2eConfigArgs = ['test', '-c', 'e2e/playwright.config.ts'];

export function runE2eTests() {
  return runPlaywright({ args: e2eConfigArgs });
}

function runE2eUi() {
  return runPlaywright({ args: [...e2eConfigArgs, '--ui'] });
}

function runE2eDebug() {
  return runPlaywright({ args: [...e2eConfigArgs, '--debug'] });
}

function runE2eGallery() {
  return runPlaywright({ args: e2eConfigArgs, env: { E2E_GALLERY: '1' } });
}

function runE2eGalleryUpdate() {
  return runPlaywright({ args: [...e2eConfigArgs, '--update-snapshots=all'], env: { E2E_GALLERY: '1' } });
}

function runE2eStyles() {
  return runPlaywright({ args: e2eConfigArgs, env: { E2E_STYLES: '1' } });
}

function runE2eStylesUpdate() {
  return runPlaywright({ args: e2eConfigArgs, env: { E2E_STYLES: '1', E2E_STYLES_UPDATE: '1' } });
}

async function startE2eEnvironment() {
  const { startEnvironment } = await import('../e2e/harness/environment.ts');
  const stop = await startEnvironment({ log: (message: string) => console.log(`[e2e] ${message}`) });
  currentE2eEnvironment = { stop };
  console.log('[e2e] Environment is running. Run e2e tasks with --external in another terminal; Ctrl+C stops it.');
}

// Headless run of the whole suite (or a part of it), also used in CI (CI=1 enables retries)
export const e2e = series(up, runE2eTests);

// Playwright UI mode: test tree, watch mode, step-by-step snapshots of every action
export const e2eUi = series(up, runE2eUi);

// Visible browser with the Playwright Inspector, pauses before every action; best with --grep or --spec
export const e2eDebug = series(up, runE2eDebug);

// Starts the test environment and keeps it running until Ctrl+C
export const e2eServe = series(up, startE2eEnvironment);

// Screenshots of all pages and plugins, compared with the baseline in e2e/.baseline/gallery/
export const e2eGallery = series(up, runE2eGallery);

// Takes the screenshots as the new baseline
export const e2eGalleryUpdate = series(up, runE2eGalleryUpdate);

// Computed styles of all pages and plugins at three widths, at rest, hovered and focused, compared with the baseline
// in e2e/.baseline/styles/ (Phase 5b)
export const e2eStyles = series(up, runE2eStyles);

// Reads the computed styles as the new baseline
export const e2eStylesUpdate = series(up, runE2eStylesUpdate);

// HTML report of the last run, including traces of failed tests
export function e2eReport() {
  return runPlaywright({ args: ['show-report', 'e2e/.state/report'] });
}

// Watches src/ (Node's recursive fs.watch) and runs a task when files with one of the extensions change;
// changes within a short time are collected into one run, and a run never overlaps the previous one
function watchSources(extensions: string[], task: Task) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<unknown> = Promise.resolve();
  watch('src', { recursive: true }, (eventType, fileName) => {
    if (!fileName || !extensions.includes(path.extname(fileName))) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = running.then(task).catch(error => console.error(error));
    }, 200);
  });
}

// Development: builds, starts the services and the server, then rebuilds and restarts on changes. The
// server reads the translations at startup, so it restarts after they change as well.
export async function dev() {
  isInWatchMode = true;
  await serve();
  watchSources(['.js', '.jsx', '.ts', '.tsx', '.json'], series(cleanJs, buildJs, cleanCss, buildCss, restartServer));
  watchSources(['.css'], series(cleanCss, buildCss, restartServer));
  watchSources(['.yml'], series(buildTranslations, restartServer));
}

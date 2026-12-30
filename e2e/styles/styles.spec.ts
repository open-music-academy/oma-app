import type { CDPSession, Page } from '@playwright/test';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, authStateOf } from '../support/test.ts';
import {
  ANONYMOUS,
  MOBILE,
  PLUGIN_TYPES,
  getPages,
  openGapGeniusEvaluation,
  openMobileNavigation,
  openPluginEditor,
  pluginDocUrls,
  prepareViewPage,
  settleView,
  shortName,
  waitUntilPluginReady
} from '../support/views.ts';

// Compares the computed styles of every element in the gallery's views with a baseline (Phase 5b, D-074): at three
// widths, at rest, with :hover forced on all elements and with :focus, :focus-visible and :focus-within forced on all
// elements. `pnpm e2e:styles:update` takes the baseline (e2e/.baseline/styles/, git-ignored), `pnpm e2e:styles`
// compares and fails on any difference, naming the element, the state and the property. See e2e/README.md.

const e2eDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baselineDir = path.resolve(e2eDir, '.baseline/styles');
const reportDir = path.resolve(e2eDir, '.state/styles');
const UPDATE = !!process.env.E2E_STYLES_UPDATE;

type Values = Record<string, string>;
type ElementStyles = { hint: string; values: Values };
type BaseStyles = { properties: string[]; common: Values; elements: Record<string, ElementStyles> };
type StateChange = { hint?: string; values: Values; added?: true; removed?: true };
type StateName = 'hover' | 'focus';
type StateStyles = Record<string, StateChange>;
type View = { base: BaseStyles; states: Record<StateName, StateStyles> };
type HintOf = (key: string) => string;

declare global {
  interface Window {
    __omaStyleBase: Map<string, string[]>;
  }
}

const WIDTHS: [name: string, options: Partial<typeof MOBILE>][] = [
  ['desktop', { viewport: { width: 1280, height: 720 } }],
  ['tablet', { viewport: { width: 800, height: 1000 } }],
  ['phone', MOBILE]
];

// Properties left out: custom properties (Tailwind's --tw-* helpers differ from LESS without any visible effect) and
// the logical properties, which repeat the physical ones in horizontal writing.
const EXCLUDED_PROPERTIES = [
  /^--/,
  /^(block|inline)-size$/,
  /-(block|inline)(-|$)/,
  /^border-(start|end)-(start|end)-radius$/
];

const STATES: [name: StateName, pseudoClasses: string[]][] = [
  ['hover', ['hover']],
  ['focus', ['focus', 'focus-visible', 'focus-within']]
];

type CaptureOptions = { skipSelector?: string };

// The statistics tables show the top entries by request count, and the counts depend on the order in which the views
// are visited (as in the gallery). Their rows are left out.
function captureOptionsOf(name: string): CaptureOptions {
  return name.startsWith('page-statistics-') ? { skipSelector: 'table tbody' } : {};
}

// --- In the page ---------------------------------------------------------------------------------------------------

// Finishes running transitions and stops endless animations at their start, so the values do not depend on timing
function settleAnimations() {
  document.body.getBoundingClientRect();
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY) {
      animation.pause();
      animation.currentTime = 0;
    } else {
      try {
        animation.finish();
      } catch {
        animation.cancel();
      }
    }
  }
}

// Reads the computed styles of all elements and of their ::before, ::after and ::placeholder. "base" returns, per
// element path, only the values that differ from the most common value of each property in the view; a state returns
// only the values that differ from the base read before it.
function readStyles({
  mode,
  excluded,
  skipSelector
}: {
  mode: 'base' | StateName;
  excluded: string[];
} & CaptureOptions): BaseStyles | StateStyles {
  const excludedPatterns = excluded.map(source => new RegExp(source));
  const properties = [...getComputedStyle(document.documentElement)].filter(
    name => !excludedPatterns.some(pattern => pattern.test(name))
  );
  const skippedTags = new Set(['HEAD', 'SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'IFRAME']);
  const skipped = new Set<Element>(skipSelector ? document.querySelectorAll(skipSelector) : []);

  // Generated IDs in URLs (media file names) differ between runs, as in the gallery's content normalizer
  const generatedId = /(?<![A-Za-z0-9])[1-9A-HJ-NP-Za-km-z]{22}(?![A-Za-z0-9])/g;
  const normalize = (value: string) => (value.includes('url(') ? value.replace(generatedId, 'E2EFIXEDID') : value);

  const rows: { key: string; hint: string; values: string[] }[] = [];
  const readRow = (key: string, hint: string, style: CSSStyleDeclaration) => {
    rows.push({ key, hint, values: properties.map(name => normalize(style.getPropertyValue(name))) });
  };
  const visit = (element: Element, elementPath: string) => {
    const hint = [element.localName, ...[...element.classList].slice(0, 3)].join('.');
    readRow(elementPath, hint, getComputedStyle(element));
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(element, pseudo);
      if (style.content !== 'none' && style.content !== 'normal') {
        readRow(elementPath + pseudo, hint + pseudo, style);
      }
    }
    if ((element.localName === 'input' || element.localName === 'textarea') && element.hasAttribute('placeholder')) {
      readRow(`${elementPath}::placeholder`, `${hint}::placeholder`, getComputedStyle(element, '::placeholder'));
    }
    const counts: Record<string, number> = {};
    for (const child of element.children) {
      const tag = child.localName;
      counts[tag] = (counts[tag] ?? -1) + 1;
      if (!skippedTags.has(child.tagName.toUpperCase()) && !skipped.has(child)) {
        visit(child, `${elementPath}>${tag}:${counts[tag]}`);
      }
    }
  };
  visit(document.documentElement, 'html');

  if (mode === 'base') {
    const common: Values = {};
    properties.forEach((name, index) => {
      const counts = new Map<string, number>();
      for (const row of rows) {
        counts.set(row.values[index], (counts.get(row.values[index]) ?? 0) + 1);
      }
      common[name] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    });
    const elements: BaseStyles['elements'] = {};
    window.__omaStyleBase = new Map();
    for (const row of rows) {
      const values: Values = {};
      properties.forEach((name, index) => {
        if (row.values[index] !== common[name]) {
          values[name] = row.values[index];
        }
      });
      elements[row.key] = { hint: row.hint, values };
      window.__omaStyleBase.set(row.key, row.values);
    }
    return { properties, common, elements };
  }

  const changes: StateStyles = {};
  for (const row of rows) {
    const base = window.__omaStyleBase.get(row.key);
    const values: Values = {};
    properties.forEach((name, index) => {
      if (!base || row.values[index] !== base[index]) {
        values[name] = row.values[index];
      }
    });
    if (Object.keys(values).length) {
      changes[row.key] = { hint: row.hint, values, ...(base ? {} : { added: true }) };
    }
  }
  const readKeys = new Set(rows.map(row => row.key));
  for (const key of window.__omaStyleBase.keys()) {
    if (!readKeys.has(key)) {
      changes[key] = { values: {}, removed: true };
    }
  }
  return changes;
}

// --- In the test ---------------------------------------------------------------------------------------------------

async function forcePseudoClasses(client: CDPSession, pseudoClasses: string[]) {
  const { root } = await client.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await client.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '*' });
  await Promise.all(
    nodeIds.map(nodeId => client.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: pseudoClasses }))
  );
}

async function readView(page: Page, options: CaptureOptions): Promise<View> {
  const excluded = EXCLUDED_PROPERTIES.map(pattern => pattern.source);
  const client = await page.context().newCDPSession(page);
  await client.send('DOM.enable');
  await client.send('CSS.enable');

  await page.evaluate(settleAnimations);
  const base = (await page.evaluate(readStyles, { mode: 'base' as const, excluded, ...options })) as BaseStyles;
  const states = {} as View['states'];
  for (const [state, pseudoClasses] of STATES) {
    await forcePseudoClasses(client, pseudoClasses);
    await page.evaluate(settleAnimations);
    states[state] = (await page.evaluate(readStyles, { mode: state, excluded, ...options })) as StateStyles;
    await forcePseudoClasses(client, []);
    await page.evaluate(settleAnimations);
  }
  await client.detach();
  return { base, states };
}

// LESS's autoprefixer added the properties of the old flexbox (-webkit-box-align and so on) next to the new ones; they
// only take effect with display: -webkit-box (line clamping), so elsewhere they are not compared.
const OLD_FLEXBOX_PROPERTY = /^-webkit-box-/;
const OLD_FLEXBOX_DISPLAY = /^-webkit-(inline-)?box$/;

function isCompared(property: string, ...displays: (string | undefined)[]) {
  return !OLD_FLEXBOX_PROPERTY.test(property) || displays.some(display => OLD_FLEXBOX_DISPLAY.test(display ?? ''));
}

// color-mix() (the former LESS fade()) computes to color(srgb r g b / a), LESS's colors to rgb() and rgba(). Both are
// compared as rgba() with whole channels and the alpha rounded to three places.
const RGB_COLOR = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g;
const SRGB_COLOR = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/g;

function canonicalColor(red: string | number, green: string | number, blue: string | number, alpha?: string) {
  const channels = [red, green, blue].map(channel => Math.round(Number(channel)));
  return `rgba(${channels.join(', ')}, ${Math.round(Number(alpha ?? 1) * 1000) / 1000})`;
}

function normalizeColors(value: string | undefined) {
  return value
    ?.replace(RGB_COLOR, (_, red, green, blue, alpha) => canonicalColor(red, green, blue, alpha))
    .replace(SRGB_COLOR, (_, red, green, blue, alpha) =>
      canonicalColor(Number(red) * 255, Number(green) * 255, Number(blue) * 255, alpha)
    );
}

function isSameValue(expected: string | undefined, actual: string | undefined) {
  return expected === actual || normalizeColors(expected) === normalizeColors(actual);
}

// Splits a computed list value ("a, b(c, d), e") at its top-level commas
function splitList(value: string) {
  const items: string[] = [];
  let depth = 0;
  let current = '';
  for (const character of value) {
    if (character === '(') {
      depth += 1;
    } else if (character === ')') {
      depth -= 1;
    }
    if (character === ',' && depth === 0) {
      items.push(current.trim());
      current = '';
    } else {
      current += character;
    }
  }
  return [...items, current.trim()];
}

const TRANSITION_LISTS = [
  'transition-property',
  'transition-duration',
  'transition-delay',
  'transition-timing-function',
  'transition-behavior'
];

// Makes values that LESS and Tailwind write differently, but that behave the same, equal: LESS's autoprefixer added
// prefixed properties (-webkit-transform, -webkit-box-shadow) to transition lists, and 0% and 0px are the same
// background position. Without an outline style the outline's width does not matter (clean-css, which minified the
// LESS output, turned outline: none into outline: 0).
function normalizeValues(values: Values) {
  const normalized: Record<string, string | undefined> = { ...values };
  if (values['outline-style'] === 'none') {
    normalized['outline-width'] = '(no outline)';
  }
  const transitioned = splitList(values['transition-property'] ?? '');
  const kept = transitioned.map(name => !/^-(webkit|moz|ms)-/.test(name));
  if (kept.includes(false)) {
    for (const property of TRANSITION_LISTS) {
      const items = splitList(values[property] ?? '');
      normalized[property] = items.filter((_, index) => kept[index % kept.length] ?? true).join(', ');
    }
  }
  // Tailwind's minifier writes the side directions of gradients as angles; the LESS minifier wrote a color stop
  // at 0% as 0 (0px)
  normalized['background-image'] = values['background-image']
    ?.replaceAll('gradient(to top,', 'gradient(0deg,')
    .replaceAll('gradient(to right,', 'gradient(90deg,')
    .replaceAll('gradient(to bottom,', 'gradient(180deg,')
    .replaceAll('gradient(to left,', 'gradient(270deg,')
    .replace(/(\)) 0px([,)])/g, '$1 0%$2');
  for (const property of ['background-position', 'background-position-x', 'background-position-y']) {
    normalized[property] = values[property]?.replace(/(^|[\s,])0%/g, '$10px');
  }
  return normalized;
}

// The values of an element in a state ('base', 'hover', 'focus'): null if the element is not there
function valuesOf(view: View, state: 'base' | StateName, key: string) {
  const element = view.base.elements[key];
  if (!element) {
    return null;
  }
  const change = state === 'base' ? null : view.states[state]?.[key];
  if (change?.removed) {
    return null;
  }
  return normalizeValues({ ...view.base.common, ...element.values, ...change?.values });
}

function differingProperties(
  expectedValues: ReturnType<typeof normalizeValues>,
  actualValues: ReturnType<typeof normalizeValues>,
  candidates: Set<string>
) {
  return [...candidates].filter(
    property =>
      !isSameValue(expectedValues[property], actualValues[property])
      && isCompared(property, expectedValues.display, actualValues.display)
  );
}

// The differences at rest; also returns the elements and properties that differ
function compareBase(expected: View, actual: View, hintOf: HintOf) {
  const differences: string[] = [];
  const differing = new Set<string>();
  const keys = new Set([...Object.keys(expected.base.elements), ...Object.keys(actual.base.elements)]);
  for (const key of keys) {
    const expectedValues = valuesOf(expected, 'base', key);
    const actualValues = valuesOf(actual, 'base', key);
    if (expectedValues && actualValues) {
      const candidates = new Set([...Object.keys(expectedValues), ...Object.keys(actualValues)]);
      for (const property of differingProperties(expectedValues, actualValues, candidates)) {
        differences.push(
          `[base] ${key} (${hintOf(key)}) ${property}: ${expectedValues[property]} → ${actualValues[property]}`
        );
        differing.add(`${key} ${property}`);
      }
    } else {
      differences.push(`[base] ${key} (${hintOf(key)}): ${expectedValues ? 'missing' : 'added'}`);
      differing.add(key);
    }
  }
  return { differences, differing };
}

// The differences of one state; values that already differ at rest are not repeated
function compareState(expected: View, actual: View, state: StateName, differingBase: Set<string>, hintOf: HintOf) {
  const differences: string[] = [];
  const keys = new Set([...Object.keys(expected.states[state]), ...Object.keys(actual.states[state])]);
  for (const key of [...keys].filter(candidate => !differingBase.has(candidate))) {
    const expectedValues = valuesOf(expected, state, key);
    const actualValues = valuesOf(actual, state, key);
    if (!expectedValues !== !actualValues) {
      differences.push(`[${state}] ${key} (${hintOf(key)}): present in one read only`);
    } else if (expectedValues && actualValues) {
      const candidates = new Set([
        ...Object.keys(expected.states[state][key]?.values ?? {}),
        ...Object.keys(actual.states[state][key]?.values ?? {})
      ]);
      const properties = differingProperties(expectedValues, actualValues, candidates).filter(
        property => !differingBase.has(`${key} ${property}`)
      );
      for (const property of properties) {
        differences.push(
          `[${state}] ${key} (${hintOf(key)}) ${property}: ${expectedValues[property]} → ${actualValues[property]}`
        );
      }
    }
  }
  return differences;
}

// The differences between two reads of a view, as lines "[state] path (hint) property: expected → actual"
function compareViews(expected: View, actual: View) {
  const hintOf = (key: string) => actual.base.elements[key]?.hint ?? expected.base.elements[key]?.hint ?? '';
  const { differences, differing } = compareBase(expected, actual, hintOf);
  for (const [state] of STATES) {
    differences.push(...compareState(expected, actual, state, differing, hintOf));
  }
  return differences;
}

const MAX_LISTED = 40;

async function check(page: Page, id: string) {
  await settleView(page);
  const view = await readView(page, captureOptionsOf(id.replace(/^[a-z]+-/, '')));
  const baselineFile = path.resolve(baselineDir, `${id}.json.gz`);

  if (UPDATE) {
    await fs.mkdir(baselineDir, { recursive: true });
    await fs.writeFile(baselineFile, gzipSync(JSON.stringify(view)));
    return;
  }

  const expected = JSON.parse(
    gunzipSync(
      await fs.readFile(baselineFile).catch(() => {
        throw new Error(`No baseline for ${id}: take one with "pnpm e2e:styles:update" on main`);
      })
    ).toString()
  ) as View;
  const differences = compareViews(expected, view);
  if (differences.length) {
    await fs.mkdir(reportDir, { recursive: true });
    await fs.writeFile(path.resolve(reportDir, `${id}.txt`), `${differences.join('\n')}\n`);
    const listed = differences.slice(0, MAX_LISTED).join('\n');
    const more = differences.length > MAX_LISTED ? `\n… and ${differences.length - MAX_LISTED} more` : '';
    throw new Error(
      `${differences.length} style differences in ${id} (all in e2e/.state/styles/${id}.txt):\n${listed}${more}`
    );
  }
}

// The comparison checks styles, not behavior: known console errors should not stop it.
test.use({ allowedErrors: [/.*/] });

test.beforeEach(async ({ page }) => {
  await prepareViewPage(page);
});

for (const [width, options] of WIDTHS) {
  test.describe(`Styles ${width}`, () => {
    test.use(options);

    for (const [name, userKey, url] of getPages()) {
      test.describe(name, () => {
        test.use({ storageState: userKey ? authStateOf(userKey) : ANONYMOUS });
        test(`${width} page ${name}`, async ({ page }) => {
          await page.goto(url);
          await check(page, `${width}-page-${name}`);
        });
      });
    }

    test.describe('plugins', () => {
      test.use({ storageState: authStateOf('editor') });

      for (const pluginType of PLUGIN_TYPES) {
        test(`${width} plugin ${shortName(pluginType)}`, async ({ page }) => {
          await page.goto(pluginDocUrls(pluginType).displayUrl);
          await waitUntilPluginReady(page, pluginType);
          await check(page, `${width}-plugin-${shortName(pluginType)}-display`);

          await openPluginEditor(page, pluginType);
          await check(page, `${width}-plugin-${shortName(pluginType)}-editor`);
        });
      }

      test(`${width} plugin gap-genius evaluation`, async ({ page }) => {
        await openGapGeniusEvaluation(page);
        await check(page, `${width}-plugin-gap-genius-evaluation`);
      });
    });

    if (width === 'phone') {
      test.describe('navigation', () => {
        test.use({ storageState: authStateOf('user') });
        test('phone mobile navigation drawer', async ({ page }) => {
          await openMobileNavigation(page);
          await check(page, 'phone-mobile-navigation');
        });
      });
    }
  });
}

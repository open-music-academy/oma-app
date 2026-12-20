// OMA's design values are defined once, as the custom properties "--oma-*" in src/styles/theme.css (D-058). The
// LESS build and the server's antd theme read them from there and hand them to LESS as variables "@oma-*".

const designValuePattern = /^\s*--oma-([a-z0-9-]+)\s*:\s*([^;]+?)\s*;/gm;

// The design values of a theme.css text, by name without the "--oma-" prefix
export function parseDesignValues(cssText: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [, name, value] of cssText.matchAll(designValuePattern)) {
    if (name in values) {
      throw new Error(`The design value --oma-${name} is defined more than once`);
    }
    values[name] = value;
  }
  return values;
}

// The design values as LESS variables, for the "globalVars" option of LESS ({ 'oma-primary': '#6D8BB1' })
export function toLessGlobalVars(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [`oma-${name}`, value]));
}

// The design values as LESS variable declarations, to put in front of a LESS text
export function toLessDeclarations(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([name, value]) => `@oma-${name}: ${value};\n`)
    .join('');
}

const ESCAPE_CHAR_MAP: Record<string, string> = {
  '"': '\\"',
  '\\': '\\\\',
  '\n': '\\A'
};

const ESCAPE_REGEXP = new RegExp(`[${Object.keys(ESCAPE_CHAR_MAP).join('|')}]`, 'g');

export function cssEscape(value: string) {
  return value.replace(ESCAPE_REGEXP, x => ESCAPE_CHAR_MAP[x]);
}

export function cssQuote(value: string) {
  return `"${cssEscape(value)}"`;
}

export function cssUrl(value: string) {
  return `url(${cssQuote(value)})`;
}

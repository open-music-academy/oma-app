export function extractStyles(html: string) {
  const styles: string[] = [];
  for (const [, content] of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    if (content.trim()) {
      styles.push(content.trim());
    }
  }
  return styles.join('\n');
}

export function extractInlineScripts(html: string) {
  const scripts: string[] = [];
  for (const [, content] of html.matchAll(/<script(?![^>]*\bsrc\b)[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (content.trim()) {
      scripts.push(content.trim());
    }
  }
  return scripts.join('\n');
}

export function stripExtractedTags(html: string) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>\s*/gi, '')
    .replace(/<script(?![^>]*\bsrc\b)[^>]*>[\s\S]*?<\/script>\s*/gi, '');
}

export function extractBodyContent(html: string) {
  const match = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return match ? match[1].trim() : html;
}

export function stripLocalExternalTags(html: string) {
  return html
    .replace(/<link[^>]+href=["'](?!https?:|\/\/|cdn:\/\/)([^"']+)["'][^>]*>\s*/gi, '')
    .replace(/<script[^>]+src=["'](?!https?:|\/\/|cdn:\/\/)([^"']+)["'][^>]*><\/script>\s*/gi, '');
}

export function hasScrollbarIssues(css: string) {
  return /overflow(-[xy])?\s*:\s*(auto|scroll)/i.test(css);
}

export function fixScrollbarIssues(css: string) {
  return css.replace(/overflow(-[xy])?\s*:\s*(auto|scroll)/gi, (_, axis) => `overflow${axis || ''}: hidden`);
}

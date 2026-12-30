import version from './version.ts';
import { getDefaultContent } from './default-content.ts';
import type { PitchAnalyzerContent } from './pitch-analyzer-info.tsx';

function parseVersion(str: string | undefined) {
  if (!str) {
    return { major: 0, minor: 0 };
  }
  const parts = str.split('.').map(Number);
  return { major: parts[0] || 0, minor: parts[1] || 0 };
}

function needsMigration(contentVersion: string | undefined) {
  const stored = parseVersion(contentVersion);
  return stored.major !== version.MAJOR || stored.minor !== version.MINOR;
}

export function upgradeContent(content: PitchAnalyzerContent): PitchAnalyzerContent {
  if (!needsMigration(content?.version)) {
    return content;
  }
  const defaults: Record<string, unknown> = getDefaultContent();
  const upgraded: Record<string, unknown> = {};
  for (const key of Object.keys(defaults)) {
    upgraded[key] = key in content ? content[key] : defaults[key];
  }
  upgraded.version = version.toString();
  return upgraded as PitchAnalyzerContent;
}

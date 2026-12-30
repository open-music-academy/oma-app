import version from './version.ts';
import type { OrchestrationAssistantContent } from './orchestration-assistant-info.tsx';

export function getDefaultContent(): Required<Omit<OrchestrationAssistantContent, 'before' | 'after'>> {
  return {
    _v: version.toString(),
    width: 100,
    from: 1,
    to: 50,
    instrumentsSelection: [],
    customInstrumentsCache: []
  };
}

import type { ClientDocumentRevision } from '../../ui/client-types.ts';
import React from 'react';
import PageTemplate from '../page-template.tsx';
import CreditsFooter from '../credits-footer.tsx';
import SectionsDisplay from '../sections-display.tsx';
import PluginRegistry from '../../plugins/plugin-registry.ts';
import { ensurePluginComponentAreLoadedForSections } from '../../utils/plugin-utils.ts';

type RevisionProps = {
  initialState: { revision: ClientDocumentRevision };
};

class RevisionPreloader {
  static dependencies = [PluginRegistry];

  pluginRegistry: PluginRegistry;

  constructor(pluginRegistry: PluginRegistry) {
    this.pluginRegistry = pluginRegistry;
  }

  preload({ initialState }: RevisionProps & { request: unknown }) {
    return ensurePluginComponentAreLoadedForSections({
      sections: initialState.revision.sections,
      pluginRegistry: this.pluginRegistry,
      displayOnly: true
    });
  }
}

function Revision({ initialState }: RevisionProps) {
  const { revision } = initialState;

  return (
    <PageTemplate>
      <div className="RevisionPage">
        <SectionsDisplay sections={revision.sections} />
        <CreditsFooter revision={revision} />
      </div>
    </PageTemplate>
  );
}

Revision.clientPreloader = RevisionPreloader;

export default Revision;

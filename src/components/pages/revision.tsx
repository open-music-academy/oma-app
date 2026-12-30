import React from 'react';
import PropTypes from 'prop-types';
import PageTemplate from '../page-template.tsx';
import CreditsFooter from '../credits-footer.tsx';
import SectionsDisplay from '../sections-display.tsx';
import PluginRegistry from '../../plugins/plugin-registry.ts';
import { documentRevisionShape } from '../../ui/default-prop-types.js';
import { ensurePluginComponentAreLoadedForSections } from '../../utils/plugin-utils.ts';

class RevisionPreloader {
  static dependencies = [PluginRegistry];

  constructor(pluginRegistry) {
    this.pluginRegistry = pluginRegistry;
  }

  preload({ initialState }) {
    return ensurePluginComponentAreLoadedForSections({
      sections: initialState.revision.sections,
      pluginRegistry: this.pluginRegistry,
      displayOnly: true
    });
  }
}

function Revision({ initialState }) {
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

Revision.propTypes = {
  initialState: PropTypes.shape({
    revision: documentRevisionShape.isRequired
  }).isRequired
};

Revision.clientPreloader = RevisionPreloader;

export default Revision;

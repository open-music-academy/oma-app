import type { ClientDocumentInput, ClientDocumentRevision } from '../../ui/client-types.ts';
import React from 'react';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import { ALERT_TYPE } from '../custom-alert.tsx';
import CreditsFooter from '../credits-footer.tsx';
import SectionsDisplay from '../sections-display.tsx';
import { useDateFormat } from '../locale-context.tsx';
import PluginRegistry from '../../plugins/plugin-registry.ts';
import { ensurePluginComponentAreLoadedForSections } from '../../utils/plugin-utils.ts';

type DocumentInputProps = {
  initialState: { documentInput: ClientDocumentInput; documentRevision: ClientDocumentRevision };
};

class DocumentInputPreloader {
  static dependencies = [PluginRegistry];

  pluginRegistry: PluginRegistry;

  constructor(pluginRegistry: PluginRegistry) {
    this.pluginRegistry = pluginRegistry;
  }

  preload({ initialState }: DocumentInputProps & { request: unknown }) {
    return ensurePluginComponentAreLoadedForSections({
      sections: initialState.documentRevision.sections,
      pluginRegistry: this.pluginRegistry,
      displayOnly: true
    });
  }
}

function DocumentInput({ initialState }: DocumentInputProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentInput');
  const { documentInput, documentRevision } = initialState;

  const userUrl = routes.getUserProfileUrl(documentInput.createdBy._id);
  const documentUrl = routes.getDocUrl({ id: documentInput.documentId });

  const alerts = [
    {
      message: (
        <Markdown>
          {t('alertMarkdown', {
            userName: documentInput.createdBy.displayName,
            userUrl,
            date: formatDate(documentInput.createdOn),
            documentTitle: documentInput.documentTitle,
            documentUrl
          })}
        </Markdown>
      ),
      type: ALERT_TYPE.info
    }
  ];

  return (
    <PageTemplate alerts={alerts}>
      <div>
        <SectionsDisplay documentInput={documentInput} sections={documentRevision.sections} />
        <CreditsFooter revision={documentRevision} />
      </div>
    </PageTemplate>
  );
}

DocumentInput.clientPreloader = DocumentInputPreloader;

export default DocumentInput;

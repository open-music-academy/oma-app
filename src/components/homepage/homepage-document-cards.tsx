import { useTranslation } from 'react-i18next';
import DocumentCard from '../document-card.tsx';
import type { ComponentProps } from 'react';
import React, { useEffect, useId, useState } from 'react';
import { useService } from '../container-context.js';
import { useSettings } from '../settings-context.js';
import DocumentApiClient from '../../api-clients/document-api-client.js';

// The documents chosen for the homepage, as tiles, three in a row.

type HomepageDocument = NonNullable<ComponentProps<typeof DocumentCard>['doc']> & { _id: string };

function HomepageDocumentCards() {
  const settings = useSettings();
  const { t } = useTranslation('homepageDocumentCards');
  const documentApiClient = useService(DocumentApiClient);

  const [documents, setDocuments] = useState<HomepageDocument[]>([]);
  const headlineId = useId();

  useEffect(() => {
    (async () => {
      const response = await documentApiClient.getHomepageDocuments();
      setDocuments(response.documents);
    })();
  }, [settings, documentApiClient]);

  if (!documents.length) {
    return null;
  }

  return (
    <div role="region" aria-labelledby={headlineId} className="grid grid-flow-row place-items-center gap-[50px]">
      <div id={headlineId} className="text-center font-light text-(length:--oma-heading-1-size) leading-[160%]">
        {t('headline')}
      </div>
      <div className="mt-[-25px] ml-[-25px] flex flex-row flex-wrap items-start justify-center *:mt-[25px] *:ml-[25px] phone:mt-[-15px] phone:ml-[-15px] phone:flex-col phone:items-center phone:*:mt-[15px] phone:*:ml-[15px]">
        {documents.map(doc => (
          <DocumentCard doc={doc} key={doc._id} perRow={3} />
        ))}
      </div>
    </div>
  );
}

export default HomepageDocumentCards;

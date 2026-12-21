import { useTranslation } from 'react-i18next';
import DocumentCard from '../document-card.jsx';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.js';
import { useSettings } from '../settings-context.js';
import DocumentApiClient from '../../api-clients/document-api-client.js';

function HomepageDocumentCards() {
  const settings = useSettings();
  const { t } = useTranslation('homepageDocumentCards');
  const documentApiClient = useService(DocumentApiClient);

  const [documents, setDocuments] = useState([]);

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
    <div className="HomepageDocumentCards grid grid-flow-row place-items-center gap-[50px]">
      <div className="text-center font-light text-(length:--oma-heading-1-size) leading-[160%]">{t('headline')}</div>
      <div className="HomepageDocumentCards-cards flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! justify-center">
        {documents.map(doc => (
          <DocumentCard doc={doc} key={doc._id} />
        ))}
      </div>
    </div>
  );
}

export default HomepageDocumentCards;

import type { ChangeEvent, MouseEvent } from 'react';
import type { ClientDocumentCategory, ClientRequest } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import Spinner from '../spinner.tsx';
import { TAB } from './constants.ts';
import Markdown from '../markdown.tsx';
import EmptyState from '../empty-state.tsx';
import routes from '../../utils/routes.ts';
import FilterInput from '../filter-input.tsx';
import { useTranslation } from 'react-i18next';
import { IconCategory2, IconPlus } from '../icons/icons.tsx';
import { Collapse } from '../collapse.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { useRequest } from '../request-context.ts';
import EditIcon from '../icons/general/edit-icon.tsx';
import { useService } from '../container-context.ts';
import { useDateFormat } from '../locale-context.tsx';
import DocumentSelector from '../document-selector.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { useDebouncedFetchingState } from '../../ui/hooks.ts';
import DocumentCategoryDisplay from '../document-category-display.tsx';
import { confirmDocumentCategoryDelete } from '../confirmation-dialogs.tsx';
import DocumentCategoryMetadataModal from './document-category-metadata-modal.tsx';
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import DocumentCategoryApiClient from '../../api-clients/document-category-api-client.ts';
import { ensureIsExcluded, ensureIsIncluded, replaceItem } from '../../utils/array-utils.ts';
import { dangerActionButtonClassName } from '../utility-classes.ts';

type CategoryDocument = NonNullable<ClientDocumentCategory['documents']>[number];

function getDefaultMetadataModalState() {
  return {
    isOpen: false,
    isEditing: false,
    initialDocumentCategory: {
      name: '',
      iconUrl: '',
      description: ''
    }
  };
}

const getSanitizedQueryFromRequest = (request: ClientRequest) => {
  const query = request.query.tab === TAB.documentCategories ? request.query : {};
  return { filter: (query.filter || '').trim() };
};

function ContentManagementDocumentCategoriesTab() {
  const request = useRequest();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('contentManagementDocumentCategoriesTab');
  const documentCategoryApiClient = useService(DocumentCategoryApiClient);

  const [allDocumentCategories, setAllDocumentCategories] = useState<ClientDocumentCategory[]>([]);
  const [fetchingData, setFetchingData] = useDebouncedFetchingState(true);
  const [displayedDocumentCategories, setDisplayedDocumentCategories] = useState<ClientDocumentCategory[]>([]);
  const [metadataModalState, setMetadataModalState] = useState(getDefaultMetadataModalState());

  const requestQuery = useMemo(() => getSanitizedQueryFromRequest(request), [request]);

  const [filter, setFilter] = useState(requestQuery.filter);

  const fetchData = useCallback(async () => {
    try {
      setFetchingData(true);
      const documentCategoryApiResponse = await documentCategoryApiClient.getDocumentCategories();
      setAllDocumentCategories(documentCategoryApiResponse.documentCategories);
    } finally {
      setFetchingData(false);
    }
  }, [setFetchingData, documentCategoryApiClient]);

  useEffect(() => {
    const queryParams = { filter };
    history.replaceState(null, '', routes.getContentManagementUrl(TAB.documentCategories, queryParams));
  }, [filter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const sanitizedFilter = filter.trim().toLowerCase();

    const filteredAndSortedCategories = allDocumentCategories
      .filter(documentCategory => !sanitizedFilter || documentCategory.name.toLowerCase().includes(sanitizedFilter))
      .sort(by(documentCategory => documentCategory.createdOn, 'desc'));

    setDisplayedDocumentCategories(filteredAndSortedCategories);
  }, [allDocumentCategories, filter]);

  const handleFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newFilter = event.target.value;
    setFilter(newFilter);
  };

  const handleCreateDocumentCategoryClick = () => {
    setMetadataModalState({ ...getDefaultMetadataModalState(), isOpen: true });
  };

  const handleMetadataModalSave = (savedDocumentCategory: ClientDocumentCategory) => {
    const newDocumentCategories = metadataModalState.isEditing
      ? replaceItem(allDocumentCategories, savedDocumentCategory)
      : [...allDocumentCategories, savedDocumentCategory];

    setAllDocumentCategories(newDocumentCategories);
    setMetadataModalState({ ...getDefaultMetadataModalState() });
  };

  const handleMetadataModalClose = () => {
    setMetadataModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleDocumentCategoryEditClick = (event: MouseEvent, documentCategory: ClientDocumentCategory) => {
    event.stopPropagation();
    setMetadataModalState(prev => ({
      ...prev,
      initialDocumentCategory: documentCategory,
      isEditing: true,
      isOpen: true
    }));
  };

  const handleDocumentCategoryDeleteClick = (event: MouseEvent, documentCategory: ClientDocumentCategory) => {
    event.stopPropagation();

    confirmDocumentCategoryDelete(t, documentCategory.name, async () => {
      await documentCategoryApiClient.deleteDocumentCategory({ documentCategoryId: documentCategory._id });
      const newDocumentCategories = ensureIsExcluded(allDocumentCategories, documentCategory);
      setAllDocumentCategories(newDocumentCategories);
    });
  };

  const handleDocumentSelectorButtonClick = async (documentCategory: ClientDocumentCategory, documentId: string) => {
    const apiResponse = await documentCategoryApiClient.updateDocumentCategoryDocuments({
      documentCategoryId: documentCategory._id,
      documentIds: ensureIsIncluded([...documentCategory.documentIds], documentId)
    });

    const newDocumentCategories = replaceItem(allDocumentCategories, apiResponse.documentCategory);
    setAllDocumentCategories(newDocumentCategories);
  };

  const handleRemoveDocumentClick = async (documentCategory: ClientDocumentCategory, documentId: string) => {
    const apiResponse = await documentCategoryApiClient.updateDocumentCategoryDocuments({
      documentCategoryId: documentCategory._id,
      documentIds: ensureIsExcluded([...documentCategory.documentIds], documentId)
    });

    const newDocumentCategories = replaceItem(allDocumentCategories, apiResponse.documentCategory);
    setAllDocumentCategories(newDocumentCategories);
  };

  const renderDocument = (documentCategory: ClientDocumentCategory, doc: CategoryDocument) => {
    const url = routes.getDocUrl({ id: doc._id, slug: doc.slug });
    return (
      <div
        key={doc._id}
        className="ContentManagementDocumentCategoriesTab-categoryDocument grid grid-cols-[1fr_auto] items-center gap-control-wide p-2.5 hovered:rounded-md hovered:bg-background-light"
      >
        <div key={doc._id} className="truncate pr-2.5">
          <a href={url}>{doc.title}</a>
        </div>
        <Tooltip title={t('removeDocumentTooltip', { name: documentCategory.name })}>
          <Button
            variant="ghost"
            size="icon-sm"
            className={dangerActionButtonClassName}
            onClick={() => handleRemoveDocumentClick(documentCategory, doc._id)}
          >
            <DeleteIcon />
          </Button>
        </Tooltip>
      </div>
    );
  };

  const renderDocuments = (documentCategory: ClientDocumentCategory) => {
    return (
      <div>
        {documentCategory.documents!.map(doc => renderDocument(documentCategory, doc))}
        <div className="p-2.5">
          <DocumentSelector
            useSelectButton
            selectButtonText={t('common:addDocument')}
            onSelectButtonClick={documentId => handleDocumentSelectorButtonClick(documentCategory, documentId)}
          />
        </div>
      </div>
    );
  };

  const renderDocumentCategory = (documentCategory: ClientDocumentCategory) => {
    const label = <DocumentCategoryDisplay documentCategory={documentCategory} />;

    const extra = (
      <div className="grid auto-cols-max grid-flow-col items-center gap-control">
        <Button
          variant="outline"
          title={t('common:edit')}
          onClick={event => handleDocumentCategoryEditClick(event, documentCategory)}
          size="icon"
        >
          <EditIcon />
        </Button>
        <Button
          variant="destructive"
          title={t('common:delete')}
          onClick={event => handleDocumentCategoryDeleteClick(event, documentCategory)}
          size="icon"
        >
          <DeleteIcon />
        </Button>
      </div>
    );

    return (
      <Collapse
        key={documentCategory._id}
        headerAlign="center"
        className="ContentManagementDocumentCategoriesTab-categoryCollapse not-first:mt-2.5"
        items={[
          {
            label,
            extra,
            key: documentCategory._id,
            className: 'ContentManagementDocumentCategoriesTab-categoryPanel',
            children: (
              <div className="ContentManagementDocumentCategoriesTab-categoryDetails">
                {!!documentCategory.description && (
                  <div className="mb-[calc(2*var(--oma-content-padding))]">
                    <Markdown>{documentCategory.description}</Markdown>
                  </div>
                )}

                <div className="mb-content font-bold">{t('common:documentCategoryDocumentListHeader')}</div>
                {renderDocuments(documentCategory)}

                <div className="mt-[calc(3*var(--oma-content-padding))] flex justify-between text-(length:--oma-font-size-sm) text-foreground-secondary">
                  <div>
                    <div>
                      <span>{`${t('common:createdOnDateBy', { date: formatDate(documentCategory.createdOn) })} `}</span>
                      <a href={routes.getUserProfileUrl(documentCategory.createdBy._id)}>
                        {documentCategory.createdBy.displayName}
                      </a>
                    </div>
                    <div>
                      <span>{`${t('common:updatedOnDateBy', { date: formatDate(documentCategory.updatedOn) })} `}</span>
                      <a href={routes.getUserProfileUrl(documentCategory.updatedBy._id)}>
                        {documentCategory.updatedBy.displayName}
                      </a>
                    </div>
                  </div>
                  <DocumentCategoryDisplay bordered asLink documentCategory={documentCategory} />
                </div>
              </div>
            )
          }
        ]}
      />
    );
  };

  const showEmptyState = !allDocumentCategories.length;

  return (
    <div className="ContentManagementDocumentCategoriesTab">
      {!!fetchingData && <Spinner />}

      {!fetchingData && !!showEmptyState && (
        <EmptyState
          icon={<IconCategory2 />}
          title={t('emptyStateTitle')}
          subtitle={t('emptyStateSubtitle')}
          button={{
            icon: <IconPlus />,
            text: t('emptyStateButton'),
            onClick: handleCreateDocumentCategoryClick
          }}
        />
      )}

      {!fetchingData && !showEmptyState && (
        <Fragment>
          <div className="mb-10 grid grid-cols-[2fr_1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(1,auto)]">
            <FilterInput
              size="large"
              className="w-full"
              value={filter}
              onChange={handleFilterChange}
              placeholder={t('filterPlaceholder')}
            />
            <div />
            <Button onClick={handleCreateDocumentCategoryClick}>
              <IconPlus />
              {t('common:create')}
            </Button>
          </div>
          <div className="min-h-[50px]">{displayedDocumentCategories.map(renderDocumentCategory)}</div>
        </Fragment>
      )}

      <DocumentCategoryMetadataModal
        {...metadataModalState}
        onSave={handleMetadataModalSave}
        onClose={handleMetadataModalClose}
      />
    </div>
  );
}

export default ContentManagementDocumentCategoriesTab;

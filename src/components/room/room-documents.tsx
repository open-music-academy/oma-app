import type { DragAndDropItemState } from '../drag-and-drop-container.tsx';
import type { ComponentProps } from 'react';
import type { ClientDocument, ClientRoomDocumentMetadata } from '../../ui/client-types.ts';
import classNames from 'classnames';
import EmptyState from '../empty-state.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import IconFile from '../icons/general/file-icon.tsx';
import { IconWorldUpload, IconPlus } from '../icons/icons.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import MoveUpIcon from '../icons/general/move-up-icon.tsx';
import MoveDownIcon from '../icons/general/move-down-icon.tsx';
import DuplicateIcon from '../icons/general/duplicate-icon.tsx';
import DragAndDropContainer from '../drag-and-drop-container.tsx';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { DOC_VIEW_QUERY_PARAM } from '../../domain/constants.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import DocumentMetadataModal from '../lazy-document-metadata-modal.tsx';
import { useSetRoomMediaContext } from '../room-media-context.tsx';
import { confirmDocumentDelete } from '../confirmation-dialogs.tsx';
import DocumentApiClient from '../../api-clients/document-api-client.ts';
import React, { Fragment, useCallback, useId, useRef, useState } from 'react';
import { DOCUMENT_METADATA_MODAL_MODE } from '../document-metadata-modal-utils.ts';
import { ensureIsExcluded, moveItem, swapItemsAt } from '../../utils/array-utils.ts';
import { actionButtonClassName, dangerActionButtonClassName } from '../utility-classes.ts';

function getDocumentsByRoomDictatedOrder(roomDocumentIds: string[], documents: ClientRoomDocumentMetadata[]) {
  return roomDocumentIds.map(documentId => documents.find(doc => doc._id === documentId)!).filter(doc => doc);
}

type MetadataModalState = Omit<ComponentProps<typeof DocumentMetadataModal>, 'onSave' | 'onClose'>;

type RoomDocumentsProps = {
  roomId: string;
  canManageDocuments: boolean;
  canDeleteDocuments: boolean;
  canPublishDocuments: boolean;
  canManageDraftDocuments: boolean;
  initialRoomDocumentIds: string[];
  initialRoomDocuments: ClientRoomDocumentMetadata[];
};

export default function RoomDocuments({
  roomId,
  initialRoomDocumentIds,
  initialRoomDocuments,
  canManageDocuments,
  canDeleteDocuments,
  canPublishDocuments,
  canManageDraftDocuments
}: RoomDocumentsProps) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('roomDocuments');
  const setRoomMediaContext = useSetRoomMediaContext()!;
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);

  const getDocumentMetadataModalStateForCreateMode = useCallback((): MetadataModalState => {
    return {
      isOpen: false,
      mode: DOCUMENT_METADATA_MODAL_MODE.create,
      allowMultipleInCreateMode: true,
      allowDraftInRoomContext: !!canManageDraftDocuments,
      initialDocumentMetadata: { roomId }
    };
  }, [roomId, canManageDraftDocuments]);

  const [roomDocumentIds, setRoomDocumentIds] = useState(initialRoomDocumentIds);
  const [roomDocuments, setRoomDocuments] = useState(
    getDocumentsByRoomDictatedOrder(initialRoomDocumentIds, initialRoomDocuments)
  );
  const [documentMetadataModalState, setDocumentMetadataModalState] = useState(
    getDocumentMetadataModalStateForCreateMode()
  );

  const handleNewDocumentClick = () => {
    setDocumentMetadataModalState({
      ...getDocumentMetadataModalStateForCreateMode(),
      isOpen: true
    });
  };

  const handleCloneDocumentClick = (documentToClone: ClientRoomDocumentMetadata) => {
    setDocumentMetadataModalState({
      isOpen: true,
      mode: DOCUMENT_METADATA_MODAL_MODE.clone,
      documentToClone,
      allowDraftInRoomContext: !!canManageDraftDocuments,
      initialDocumentMetadata: {
        ...documentToClone,
        title: `${documentToClone.title} ${t('common:copyTitleSuffix')}`,
        slug: documentToClone.slug ? `${documentToClone.slug}-${t('common:copySlugSuffix')}` : '',
        tags: [...documentToClone.tags]
      }
    });
  };

  const handlePublishDocumentClick = (documentToPublish: ClientRoomDocumentMetadata) => {
    setDocumentMetadataModalState({
      isOpen: true,
      mode: DOCUMENT_METADATA_MODAL_MODE.publish,
      initialDocumentMetadata: {
        ...documentToPublish,
        roomId: null,
        roomContext: null
      }
    });
  };

  const handleDocumentMetadataModalSave = async (newDocuments: ClientDocument[], templateDocumentId: string | null) => {
    const clonedOrTemplateDocumentId =
      (documentMetadataModalState as { cloneDocumentId?: string }).cloneDocumentId || templateDocumentId;
    const shouldNavigateToCreatedDocument = newDocuments.length === 1;

    if (shouldNavigateToCreatedDocument) {
      const shouldSeeDocumentInEditMode = documentMetadataModalState.mode !== DOCUMENT_METADATA_MODAL_MODE.publish;

      window.location.href = routes.getDocUrl({
        id: newDocuments[0]._id,
        slug: newDocuments[0].slug,
        view: shouldSeeDocumentInEditMode ? DOC_VIEW_QUERY_PARAM.edit : null,
        templateDocumentId: clonedOrTemplateDocumentId
      });
    } else {
      const response = await roomApiClient.getRoom({ roomId });
      const newRoomDocumentIds = response.room.documents;

      setRoomDocumentIds(newRoomDocumentIds);
      setRoomDocuments(
        getDocumentsByRoomDictatedOrder(newRoomDocumentIds, [
          ...roomDocuments,
          ...(newDocuments as ClientRoomDocumentMetadata[])
        ])
      );
      setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));
      toast.success(t('common:changesSavedSuccessfully'));
    }
  };

  const handleDocumentMetadataModalCancel = () => {
    setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleDeleteDocumentClick = (doc: ClientRoomDocumentMetadata) => {
    confirmDocumentDelete(t, doc.title, async () => {
      await documentApiClient.hardDeletePrivateDocument(doc._id);

      const response = await roomApiClient.getRoom({ roomId });
      const newRoomDocumentIds = response.room.documents;

      const singleRoomMediaOverview = await roomApiClient.getSingleRoomMediaOverview({ roomId });
      setRoomMediaContext(oldContext => ({ ...oldContext!, singleRoomMediaOverview }));

      setRoomDocumentIds(newRoomDocumentIds);
      setRoomDocuments(getDocumentsByRoomDictatedOrder(newRoomDocumentIds, ensureIsExcluded(roomDocuments, doc)));
    });
  };

  const handleDocumentMoveUp = async (movedDocIndex: number) => {
    const idsOfVisibleDocumentsAbove = roomDocumentIds.filter((docId, docIndex) => {
      if (docIndex >= movedDocIndex) {
        return false;
      }

      const documentIsNotDraft = !roomDocuments.find(d => d._id === docId)!.roomContext!.draft;
      return canManageDraftDocuments || documentIsNotDraft;
    });

    const indexOfClosestVisibleDocumentAbove = roomDocumentIds.indexOf(idsOfVisibleDocumentsAbove.slice(-1)[0]);
    const reorderedDocumentIds = swapItemsAt(roomDocumentIds, movedDocIndex, indexOfClosestVisibleDocumentAbove);

    const response = await roomApiClient.updateRoomDocumentsOrder({ roomId, documentIds: reorderedDocumentIds });
    const newRoomDocumentIds = response.room.documents;

    setRoomDocumentIds(newRoomDocumentIds);
    setRoomDocuments(getDocumentsByRoomDictatedOrder(newRoomDocumentIds, roomDocuments));
    toast.success(t('common:changesSavedSuccessfully'));
  };

  const handleDocumentMoveDown = async (movedDocIndex: number) => {
    const idsOfVisibleDocumentsBelow = roomDocumentIds.filter((docId, docIndex) => {
      if (docIndex <= movedDocIndex) {
        return false;
      }

      const documentIsNotDraft = !roomDocuments.find(d => d._id === docId)!.roomContext!.draft;
      return canManageDraftDocuments || documentIsNotDraft;
    });
    const indexOfClosestVisibleDocumentBelow = roomDocumentIds.indexOf(idsOfVisibleDocumentsBelow[0]);
    const reorderedDocumentIds = swapItemsAt(roomDocumentIds, movedDocIndex, indexOfClosestVisibleDocumentBelow);

    const response = await roomApiClient.updateRoomDocumentsOrder({ roomId, documentIds: reorderedDocumentIds });
    const newRoomDocumentIds = response.room.documents;

    setRoomDocumentIds(newRoomDocumentIds);
    setRoomDocuments(getDocumentsByRoomDictatedOrder(newRoomDocumentIds, roomDocuments));
    toast.success(t('common:changesSavedSuccessfully'));
  };

  const handleDocumentMove = async (fromIndex: number, toIndex: number) => {
    const reorderedDocumentIds = moveItem(roomDocumentIds, fromIndex, toIndex);
    const clientSideDocumentsReordered = reorderedDocumentIds.map(_id => roomDocuments.find(doc => doc._id === _id)!);
    setRoomDocuments(clientSideDocumentsReordered);

    const response = await roomApiClient.updateRoomDocumentsOrder({ roomId, documentIds: reorderedDocumentIds });

    const newRoomDocumentIds = response.room.documents;
    const serverSideDocumentsReordered = getDocumentsByRoomDictatedOrder(newRoomDocumentIds, roomDocuments);

    setRoomDocumentIds(newRoomDocumentIds);
    setRoomDocuments(serverSideDocumentsReordered);
    toast.success(t('common:changesSavedSuccessfully'));
  };

  const handleActionButtonClick = (
    doc: ClientRoomDocumentMetadata,
    docIndex: number,
    actionButton: { key: string }
  ) => {
    switch (actionButton.key) {
      case 'clone':
        return handleCloneDocumentClick(doc);
      case 'publish':
        return handlePublishDocumentClick(doc);
      case 'delete':
        return handleDeleteDocumentClick(doc);
      case 'moveUp':
        return handleDocumentMoveUp(docIndex);
      case 'moveDown':
        return handleDocumentMoveDown(docIndex);
      default:
        return null;
    }
  };

  const renderCreateDocumentButton = () => {
    return (
      <Button
        className="RoomDocuments-createDocumentButton mb-[20px] ml-auto flex"
        onClick={() => handleNewDocumentClick()}
      >
        <IconPlus />
        {t('common:createDocument')}
      </Button>
    );
  };

  const renderDocumentActionButtons = ({
    doc,
    docIndex,
    docs
  }: {
    doc: ClientRoomDocumentMetadata;
    docIndex: number;
    docs: ClientRoomDocumentMetadata[];
  }) => {
    const firstVisibleDocument = canManageDraftDocuments ? docs[0] : docs.filter(d => !d.roomContext!.draft)[0];
    const lastVisibleDocument = canManageDraftDocuments
      ? docs.slice(-1)[0]
      : docs.filter(d => !d.roomContext!.draft).slice(-1)[0];

    const actionButtons = [
      {
        key: 'moveUp',
        title: null,
        icon: <MoveUpIcon />,
        disabled: doc._id === firstVisibleDocument?._id,
        rendered: true
      },
      {
        key: 'moveDown',
        title: null,
        icon: <MoveDownIcon />,
        disabled: doc._id === lastVisibleDocument?._id,
        rendered: true
      },
      {
        key: 'publish',
        title: t('common:publish'),
        icon: (
          <div className="text-foreground">
            <IconWorldUpload size="1.1em" stroke={1} />
          </div>
        ),
        rendered: canPublishDocuments
      },
      {
        key: 'clone',
        title: t('common:duplicate'),
        icon: <DuplicateIcon />,
        rendered: true
      },
      {
        key: 'delete',
        title: t('common:delete'),
        icon: <DeleteIcon />,
        danger: true,
        rendered: canDeleteDocuments
      }
    ].filter(actionButton => actionButton.rendered);

    return actionButtons.map(actionButton => (
      <div key={actionButton.key}>
        <Tooltip title={actionButton.title}>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={actionButton.disabled}
            className={actionButton.danger ? dangerActionButtonClassName : actionButtonClassName}
            onClick={() => handleActionButtonClick(doc, docIndex, actionButton)}
          >
            {actionButton.icon}
          </Button>
        </Tooltip>
      </div>
    ));
  };

  const renderNonDraftDocumentsAsReadOnly = () => {
    const sortedNonDraftDocuments = getDocumentsByRoomDictatedOrder(roomDocumentIds, roomDocuments).filter(
      doc => !doc.roomContext!.draft
    );

    if (!sortedNonDraftDocuments.length) {
      return null;
    }

    return (
      <div>
        {sortedNonDraftDocuments.map(doc => {
          const url = routes.getDocUrl({ id: doc._id, slug: doc.slug });

          return (
            <div key={doc._id} className="grid grid-cols-[1fr_auto] items-center gap-control-wide rounded-md p-2.5">
              <div className="truncate pr-2.5">
                <a href={url}>{doc.title}</a>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDocumentAsManageable = ({
    doc,
    docIndex,
    dragHandleProps,
    isDragged,
    isOtherDragged
  }: { doc: ClientRoomDocumentMetadata; docIndex: number } & DragAndDropItemState) => {
    const url = routes.getDocUrl({ id: doc._id, slug: doc.slug });
    const isHidden = !canManageDraftDocuments && !!doc.roomContext!.draft;
    const actionButtons = renderDocumentActionButtons({ doc, docIndex, docs: roomDocuments });

    const classes = classNames(
      'grid-cols-[1fr_auto] items-center gap-control-wide rounded-md p-2.5',
      isHidden ? 'hidden' : 'grid',
      isDragged && 'bg-background-light',
      isOtherDragged ? 'opacity-60 hovered:bg-inherit' : 'hovered:bg-background-light'
    );

    return (
      <div key={doc._id} className={classes} {...dragHandleProps}>
        <div className="truncate pr-2.5">
          <a href={url}>{doc.title}</a>
        </div>
        <div className="flex items-center">
          {!!doc.roomContext!.draft && (
            <div className="mr-2.5 rounded-md bg-background-base px-2 py-[2px] text-(length:--oma-font-size-sm) italic">
              {t('common:draft')}
            </div>
          )}
          {actionButtons}
        </div>
      </div>
    );
  };

  const renderDocumentsAsManageable = () => {
    const draggableItems = roomDocuments.map((doc, docIndex: number) => ({
      key: doc._id,
      render: ({ dragHandleProps, isDragged, isOtherDragged }: DragAndDropItemState) => {
        return renderDocumentAsManageable({ doc, docIndex, dragHandleProps, isDragged, isOtherDragged });
      }
    }));

    return (
      <DragAndDropContainer
        droppableId={droppableIdRef.current}
        items={draggableItems}
        onItemMove={handleDocumentMove}
      />
    );
  };

  const noDocuments = !roomDocuments.length;
  const noNonDraftDocuments = !roomDocuments.filter(r => !r.roomContext!.draft).length;
  const showEmptyState = noDocuments || (!canManageDocuments && noNonDraftDocuments);

  return (
    <section className="RoomDocuments">
      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('headline')}
      </div>
      {!canManageDocuments && renderNonDraftDocumentsAsReadOnly()}

      {!!canManageDocuments && (
        <Fragment>
          {!!showEmptyState && (
            <EmptyState
              icon={<IconFile />}
              title={t('emptyStateTitle')}
              subtitle={t('emptyStateSubtitle')}
              button={{
                text: t('common:createDocument'),
                icon: <IconPlus />,
                onClick: () => handleNewDocumentClick()
              }}
            />
          )}

          {!showEmptyState && (
            <Fragment>
              {renderCreateDocumentButton()}
              {renderDocumentsAsManageable()}
            </Fragment>
          )}

          <DocumentMetadataModal
            {...documentMetadataModalState}
            onSave={handleDocumentMetadataModalSave}
            onClose={handleDocumentMetadataModalCancel}
          />
        </Fragment>
      )}
    </section>
  );
}

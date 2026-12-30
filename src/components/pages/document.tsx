import classNames from 'classnames';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import { useUser } from '../user-context.jsx';
import JsFocusHeader from '../focus-header.jsx';
import RatingDialog from '../rating-dialog.jsx';
import JsPageTemplate from '../page-template.jsx';
import uniqueId from '../../utils/unique-id.ts';
import { ALERT_TYPE } from '../custom-alert.tsx';
import JsCreditsFooter from '../credits-footer.jsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { useRequest } from '../request-context.js';
import DocumentRating from '../document-rating.tsx';
import JsFavoriteToggle from '../favorite-toggle.jsx';
import EditIcon from '../icons/general/edit-icon.tsx';
import SaveIcon from '../icons/general/save-icon.tsx';
import { useService } from '../container-context.js';
import JsSectionsDisplay from '../sections-display.jsx';
import { useBeforeunload } from 'react-beforeunload';
import { Trans, useTranslation } from 'react-i18next';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import UploadIcon from '../icons/general/upload-icon.tsx';
import HistoryIcon from '../icons/general/history-icon.tsx';
import CommentIcon from '../icons/general/comment-icon.tsx';
import PluginRegistry from '../../plugins/plugin-registry.ts';
import DocumentInputsPanel from '../document-inputs-panel.tsx';
import DuplicateIcon from '../icons/general/duplicate-icon.tsx';
import DocumentCommentsPanel from '../document-comments-panel.jsx';
import { ensureDragAndDropIsLoaded } from '../lazy-drag-and-drop-container.tsx';
import DocumentMetadataModal from '../lazy-document-metadata-modal.tsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import DocumentVersionHistory from '../document-version-history.tsx';
import { RoomMediaContextProvider as JsRoomMediaContextProvider } from '../room-media-context.jsx';
import NeverScrollingTextArea from '../never-scrolling-text-area.tsx';
import DocumentCategoryDisplay from '../document-category-display.jsx';
import { handleApiError, handleError } from '../../ui/error-helper.ts';
import DocumentApiClient from '../../api-clients/document-api-client.ts';
import { useDebouncedFetchingState, useIsMounted } from '../../ui/hooks.ts';
import permissions, { hasUserPermission } from '../../domain/permissions.ts';
import { isRoomOwnerOrInvitedCollaborator, type RoomWithMembers } from '../../utils/room-utils.ts';
import {
  IconTextCaption,
  IconWorldUpload,
  IconSettings,
  IconArrowLeft,
  IconArrowRight,
  IconCloud,
  IconCloudUpload,
  IconEye,
  IconShieldCheck,
  IconLoader2
} from '../icons/icons.tsx';
import { DOCUMENT_METADATA_MODAL_MODE } from '../document-metadata-modal-utils.js';
import { ensureKeyIsExcluded, mapObjectValues } from '../../utils/object-utils.ts';
import DocumentInputApiClient from '../../api-clients/document-input-api-client.ts';
import { Form, FormItem } from '../form.tsx';
import { Breadcrumb } from '../breadcrumb.tsx';
import { FloatButton } from '../float-button.tsx';
import { Modal } from '../modal.tsx';
import { toast } from 'sonner';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { ButtonGroup } from '../button-group.tsx';
import DocumentCommentApiClient from '../../api-clients/document-comment-api-client.ts';
import { ensurePluginComponentAreLoadedForSections } from '../../utils/plugin-utils.ts';
import { createDocumentInputUploadedFileName } from '../../utils/document-input-utils.ts';
import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ComponentType, CSSProperties, ReactNode, RefObject } from 'react';
import type { TFunction } from 'i18next';
import { supportsClipboardPaste, tryBringElementIntoView } from '../../ui/browser-helper.ts';
import { maxDocumentRevisionCreatedBecauseLength } from '../../domain/validation-constants.ts';
import { DOC_VIEW_QUERY_PARAM, FAVORITE_TYPE, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../domain/constants.ts';
import {
  ensureIsExcluded,
  ensureIsIncluded,
  insertItemAt,
  moveItem,
  removeItemAt,
  replaceItemAt
} from '../../utils/array-utils.ts';
import {
  createClipboardTextForSection,
  createNewSectionFromClipboardText,
  redactSectionContent
} from '../../services/section-helper.ts';
import {
  confirmDiscardUnsavedChanges,
  confirmDocumentRevisionRestoration,
  confirmSectionDelete,
  confirmSectionHardDelete
} from '../confirmation-dialogs.jsx';
import {
  canEditDocument,
  canRestoreDocumentRevisions,
  findCurrentlyWorkedOnSectionKey,
  getDocumentRevisionVersionInfo,
  getEditDocRestrictionTooltip,
  getFavoriteActionTooltip,
  tryBringSectionIntoView
} from '../../utils/document-utils.ts';
import { modalBodyClassName, modalClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

type UserRef = { _id: string; displayName: string };

type Section = { key: string; revision?: string; type: string; content: unknown };

type DocumentData = {
  _id: string;
  revision: string;
  title: string;
  slug: string;
  shortDescription: string;
  language: string;
  tags: string[];
  sections: Section[];
  publicContext?: {
    archived?: boolean;
    archiveRedirectionDocumentId?: string | null;
    verified?: boolean;
    review?: string;
  } | null;
  roomContext?: { draft?: boolean; inputSubmittingDisabled?: boolean } | null;
};

type DocumentRevision = DocumentData & { documentId: string; order: number; createdOn: string; createdBy: UserRef };

type DocumentInput = { _id: string; documentRevisionId: string; createdOn: string; createdBy: UserRef };

type DocumentCategory = { _id: string; name: string };

type DocumentRatingData = { averageRatingValue: number | null; ratingsCount: number };

type Room = RoomWithMembers & { _id: string; slug: string; name: string };

type PageUser = { _id: string; displayName: string } | null;

type PendingFile = { key: string; name: string; size: number; type: string; url: string };

type PendingSectionInput = { data: unknown; files: PendingFile[]; comments: unknown[] };

type PendingDocumentInput = {
  sections: Record<string, PendingSectionInput>;
  pendingFileMap: Record<string, File>;
  pendingFilesSize: number;
};

type FileOperations = { removeFiles?: string[]; addFiles?: [string, File][] };

type FixedPosition = { top: number; right: number | 'unset'; left: number | 'unset' };

type PageAlert = { message: ReactNode; type?: string };

type DocumentMetadataModalState = {
  isOpen: boolean;
  mode: string;
  allowDraftInRoomContext?: boolean;
  documentToClone?: DocumentData;
  initialDocumentMetadata: Record<string, unknown>;
};

type InitialState = {
  doc: DocumentData;
  documentCategories: DocumentCategory[];
  documentRating: DocumentRatingData | null;
  templateSections?: Section[];
  room: Room | null;
  roomMediaContext?: unknown;
};

// JavaScript modules whose inferred types are too narrow (their optional props and arguments)
const PageTemplate = JsPageTemplate as unknown as ComponentType<{
  alerts: PageAlert[];
  focusHeader: ReactNode;
  headerRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}>;
const FocusHeader = JsFocusHeader as unknown as ComponentType<{
  title: string;
  onClose: () => boolean | void;
  children?: ReactNode;
}>;
const FavoriteToggle = JsFavoriteToggle as unknown as ComponentType<{
  type: string;
  id: string;
  useTooltip?: boolean;
  disabled?: boolean;
}>;
const RoomMediaContextProvider = JsRoomMediaContextProvider as unknown as ComponentType<{
  context: unknown;
  children: ReactNode;
}>;
const SectionsDisplay = JsSectionsDisplay as unknown as ComponentType<{
  documentInput: DocumentInput | PendingDocumentInput;
  sections: Section[];
  pendingSectionKeys: string[];
  editedSectionKeys: string[];
  canEdit: boolean;
  canModifyInputs: boolean;
  canHardDelete: boolean;
  canCopyToClipboard: boolean;
  onPendingSectionApply: (index: number) => void;
  onPendingSectionDiscard: (index: number) => void;
  onSectionContentChange: (index: number, newContent: unknown) => void;
  onSectionInputChange: (sectionKey: string, newData: unknown, fileOperations?: FileOperations) => void;
  onSectionCopyToClipboard: (index: number) => Promise<void>;
  onSectionPasteFromClipboard: (index: number) => Promise<boolean>;
  onSectionMove: (sourceIndex: number, destinationIndex: number) => void;
  onSectionInsert: (pluginType: string, index: number) => void;
  onSectionDuplicate: (index: number) => void;
  onSectionDelete: (index: number) => void;
  onSectionHardDelete: (index: number) => void;
  onSectionEditEnter: (index: number) => void;
  onSectionEditLeave: (index: number) => void;
}>;
const CreditsFooter = JsCreditsFooter as unknown as ComponentType<{
  doc: DocumentData | null;
  revision: DocumentRevision | null;
}>;
const getDocUrl = routes.getDocUrl as unknown as (args: {
  id: string;
  slug?: string;
  view?: string | null;
  templateDocumentId?: string | null;
}) => string;

const VIEW = {
  display: 'display',
  edit: DOC_VIEW_QUERY_PARAM.edit,
  inputs: DOC_VIEW_QUERY_PARAM.inputs,
  history: DOC_VIEW_QUERY_PARAM.history,
  comments: DOC_VIEW_QUERY_PARAM.comments
};

const DATA_ATTRIBUTE_DOCUMENT_CATEGORY_ID = 'data-document-category-id';

const createPendingSectionInput = (): PendingSectionInput => ({ data: null, files: [], comments: [] });

const createPendingDocumentInput = (sections: Section[]): PendingDocumentInput => {
  return {
    sections: Object.fromEntries(sections.map(section => [section.key, createPendingSectionInput()])),
    pendingFileMap: {},
    pendingFilesSize: 0
  };
};

function createPageAlerts({
  doc,
  docRevision,
  view,
  hasPendingTemplateSectionKeys,
  handleApplyAllPendingSections,
  handleUnarchiveClick,
  t
}: {
  doc: DocumentData;
  docRevision?: DocumentRevision | null;
  view: string;
  hasPendingTemplateSectionKeys: boolean;
  handleApplyAllPendingSections: () => void;
  handleUnarchiveClick?: () => void;
  t: TFunction;
}) {
  const alerts: PageAlert[] = [];
  const review = docRevision ? docRevision.publicContext?.review : doc.publicContext?.review;

  if (view === VIEW.edit && hasPendingTemplateSectionKeys) {
    alerts.push({
      message: (
        <div className="-mt-2.5 -ml-2.5 flex flex-wrap items-center justify-between *:mt-2.5 *:ml-2.5">
          <Markdown>{t('proposedSectionsAlertMarkdown')}</Markdown>
          <Button variant="outline" onClick={handleApplyAllPendingSections}>
            {t('applyAll')}
          </Button>
        </div>
      )
    });
  }

  if ((view === VIEW.display || view === VIEW.comments) && doc.publicContext?.archived) {
    const documentUrl = doc.publicContext.archiveRedirectionDocumentId
      ? getDocUrl({ id: doc.publicContext.archiveRedirectionDocumentId })
      : null;

    const redirectMarkdown = doc.publicContext.archiveRedirectionDocumentId ? (
      <Markdown>{` ${t('archiveAlertRedirectMarkdown', { documentUrl })}`}</Markdown>
    ) : null;

    alerts.push({
      message: (
        <div className="-mt-2.5 -ml-2.5 flex flex-wrap items-center justify-between *:mt-2.5 *:ml-2.5">
          <div>
            {t('archiveAlert')}
            {redirectMarkdown}{' '}
          </div>
          <Button variant="outline" onClick={handleUnarchiveClick}>
            {t('unarchive')}
          </Button>
        </div>
      ),
      type: ALERT_TYPE.warning
    });
  }

  if (review) {
    alerts.push({ message: review, type: ALERT_TYPE.warning });
  }

  return alerts;
}

function isRoomDocumentViewedByRoomOwner({ room, user }: { room: Room | null; user: PageUser }) {
  return !!room && room.ownedBy === user?._id;
}

function getDocumentMetadataModalStateForUpdateMode({
  doc,
  room,
  user
}: {
  doc: DocumentData;
  room: Room | null;
  user: PageUser;
}): DocumentMetadataModalState {
  return {
    isOpen: false,
    mode: DOCUMENT_METADATA_MODAL_MODE.update,
    allowDraftInRoomContext: isRoomDocumentViewedByRoomOwner({ room, user }),
    initialDocumentMetadata: { ...doc }
  };
}

const determineInitialViewState = (request: { query: Record<string, string | undefined> }) => {
  const requestView = Object.values(VIEW).find(v => v === request.query.view);
  if (!requestView) {
    return { preSetView: null, view: VIEW.display };
  }

  return { preSetView: requestView, view: requestView };
};

class DocumentPreloader {
  static dependencies = [PluginRegistry];

  pluginRegistry: PluginRegistry;

  constructor(pluginRegistry: PluginRegistry) {
    this.pluginRegistry = pluginRegistry;
  }

  preload({
    initialState,
    request
  }: {
    initialState: InitialState & { templateSections: Section[] };
    request: { query: Record<string, string | undefined> };
  }) {
    const startsInEditMode = determineInitialViewState(request).view === VIEW.edit;
    return Promise.all([
      startsInEditMode ? ensureDragAndDropIsLoaded() : null,
      ensurePluginComponentAreLoadedForSections({
        sections: [...initialState.doc.sections, ...initialState.templateSections],
        pluginRegistry: this.pluginRegistry,
        displayOnly: !startsInEditMode
      })
    ]);
  }
}

function Document({ initialState }: { initialState: InitialState }) {
  const user = useUser() as PageUser;
  const pageRef = useRef<HTMLDivElement>(null);
  const request = useRequest();
  const headerRef = useRef<HTMLDivElement>(null);
  const isMounted = useIsMounted();
  const commentsSectionRef = useRef<HTMLElement>(null);
  const { t } = useTranslation('document');
  const pluginRegistry = useService(PluginRegistry);
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);
  const documentInputApiClient = useSessionAwareApiClient(DocumentInputApiClient);
  const documentCommentApiClient = useSessionAwareApiClient(DocumentCommentApiClient);

  const { documentCategories, room } = initialState;

  const getInitialSections = () =>
    initialState.templateSections?.length ? initialState.templateSections : initialState.doc.sections;

  const userCanEdit = hasUserPermission(user, permissions.CREATE_CONTENT);
  const userCanEditDocument = canEditDocument({ user, doc: initialState.doc, room });
  const userCanHardDelete = hasUserPermission(user, permissions.DELETE_PUBLIC_CONTENT);
  const userCanRestoreDocumentRevisions = canRestoreDocumentRevisions({ user, doc: initialState.doc, room });

  const userCanManageInputs = !!room;
  const userCanPublishDocument = isRoomDocumentViewedByRoomOwner({ room, user });
  const userIsRoomOwnerOrInvitedCollaborator = !!room && isRoomOwnerOrInvitedCollaborator({ room, userId: user?._id });

  const favoriteActionTooltip = getFavoriteActionTooltip({ t, user, doc: initialState.doc });
  const editDocRestrictionTooltip = getEditDocRestrictionTooltip({ t, user, doc: initialState.doc, room });

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [doc, setDoc] = useState(initialState.doc);
  const [lastViewInfo, setLastViewInfo] = useState<{ view: string; sectionKeyToScrollTo: string | null } | null>(null);
  const [documentInputs, setDocumentInputs] = useState<DocumentInput[]>([]);
  const [documentComments, setDocumentComments] = useState<unknown[]>([]);
  const [editedSectionKeys, setEditedSectionKeys] = useState<string[]>([]);
  const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
  const [isSidePanelMinimized, setIsSidePanelMinimized] = useState(false);
  const [sidePanelPositionInPx, setSidePanelPositionInPx] = useState<{ top: number; height: number } | null>(null);
  const [selectedDocumentInput, setSelectedDocumentInput] = useState<DocumentInput | null>(null);
  const [revisionCreatedBecause, setRevisionCreatedBecause] = useState('');
  const [view, setView] = useState(determineInitialViewState(request).view);
  const [hasPendingInputChanges, setHasPendingInputChanges] = useState(false);
  const [currentDocumentRevisions, setCurrentDocumentRevisions] = useState<DocumentRevision[]>([]);
  const [inputsPanelPositionInPx, setInputsPanelPositionInPx] = useState<FixedPosition | null>(null);
  const [isExtendedSaveModelOpen, setIsExtendedSaveModalOpen] = useState(false);
  const [isCurrentInputSubmitted, setIsCurrentInputSubmitted] = useState(false);
  const [actionsPanelPositionInPx, setActionsPanelPositionInPx] = useState<FixedPosition | null>(null);
  const [verifiedBadgePositionInPx, setVerifiedBadgePositionInPx] = useState<FixedPosition | null>(null);
  const [documentRating, setDocumentRating] = useState(initialState.documentRating);
  const [initialDocumentInputsFetched, setInitialDocumentInputsFetched] = useState(false);
  const [inputsSelectedDocumentRevision, setInputsSelectedDocumentRevision] = useState<DocumentRevision | null>(null);
  const [fetchingDocumentInputs, setFetchingDocumentInputs] = useDebouncedFetchingState(true);
  const [preSetView, setPreSetView] = useState(determineInitialViewState(request).preSetView);
  const [initialDocumentCommentsFetched, setInitialDocumentCommentsFetched] = useState(false);
  const [historySelectedDocumentRevision, setHistorySelectedDocumentRevision] = useState<DocumentRevision | null>(null);
  const [initialDocumentRevisionsFetched, setInitialDocumentRevisionsFetched] = useState(false);
  const [fetchingInitialComments, setFetchingInitialComments] = useDebouncedFetchingState(true);
  const [currentSections, setCurrentSections] = useState<Section[]>(() => cloneDeep(getInitialSections()));
  const [pendingDocumentInput, setPendingDocumentInput] = useState(() =>
    createPendingDocumentInput(getInitialSections())
  );
  const [pendingTemplateSectionKeys, setPendingTemplateSectionKeys] = useState<string[]>(
    (initialState.templateSections || []).map(s => s.key)
  );
  const [documentMetadataModalState, setDocumentMetadataModalState] = useState<DocumentMetadataModalState>(
    getDocumentMetadataModalStateForUpdateMode({ doc, room, user })
  );

  const handleApplyAllPendingSections = () => {
    setPendingTemplateSectionKeys([]);
    setIsDirty(true);
  };

  const handleUnarchiveClick = useCallback(async () => {
    const documentMetadata = {
      title: doc.title,
      slug: doc.slug,
      shortDescription: doc.shortDescription,
      language: doc.language,
      tags: doc.tags,
      publicContext: {
        ...doc.publicContext,
        archived: false,
        archiveRedirectionDocumentId: null
      },
      roomContext: doc.roomContext
    };

    await documentApiClient.updateDocumentMetadata({
      documentId: doc._id,
      metadata: documentMetadata as Parameters<DocumentApiClient['updateDocumentMetadata']>[0]['metadata']
    });

    window.location.href = getDocUrl({ id: doc._id, slug: doc.slug });
  }, [doc, documentApiClient]);

  const [alerts, setAlerts] = useState(
    createPageAlerts({
      t,
      doc,
      view,
      hasPendingTemplateSectionKeys: !!pendingTemplateSectionKeys.length,
      handleApplyAllPendingSections: handleUnarchiveClick
    })
  );

  const isVerifiedDocument = useMemo(() => doc.publicContext?.verified, [doc.publicContext]);

  const focusHeaderHistoryInfo = useMemo(() => {
    if (!historySelectedDocumentRevision) {
      return null;
    }

    const versionInfo = getDocumentRevisionVersionInfo(currentDocumentRevisions, historySelectedDocumentRevision._id);
    return versionInfo.isLatestVersion
      ? t('latestHistoryVersion')
      : t('historyVersion', { version: versionInfo.version });
  }, [currentDocumentRevisions, historySelectedDocumentRevision, t]);

  const focusHeaderInputInfo = useMemo(() => {
    if (!selectedDocumentInput) {
      return null;
    }

    const index = documentInputs.findIndex(input => input._id === selectedDocumentInput._id);
    return {
      count: documentInputs.length - index,
      userId: selectedDocumentInput.createdBy._id,
      userDisplayName: selectedDocumentInput.createdBy.displayName
    };
  }, [selectedDocumentInput, documentInputs]);

  useBeforeunload((event: BeforeUnloadEvent) => {
    if (isDirty) {
      event.preventDefault();
    }
  });

  const switchView = (newView: string, sectionsToDisplay: Section[]) => {
    const shouldPreserveInputs = [view, newView].includes(VIEW.inputs);

    setLastViewInfo({ view, sectionKeyToScrollTo: findCurrentlyWorkedOnSectionKey() });
    setPreSetView(null);
    setView(newView);
    setCurrentSections(sectionsToDisplay);

    if (!shouldPreserveInputs) {
      setPendingDocumentInput(createPendingDocumentInput(sectionsToDisplay));
      setHasPendingInputChanges(false);
    }
  };

  const revisionToShow = historySelectedDocumentRevision || inputsSelectedDocumentRevision || null;
  const documentToShow = revisionToShow ? null : doc;
  const shownDocument = (documentToShow || revisionToShow) as DocumentData;
  const titleToShow = shownDocument.title;
  const inputSubmittingDisabled = shownDocument.roomContext?.inputSubmittingDisabled || false;

  const ensureActionsPanelPosition = useCallback(() => {
    if (view !== VIEW.display) {
      return;
    }

    const windowWidth = Math.min(window.innerWidth, window.outerWidth);
    const pageBoundingRect = (pageRef.current as HTMLDivElement).getBoundingClientRect();

    const fixedItemsLeftOffset = 40;
    const reservedFixedItemsWidth = 40;
    const left = pageBoundingRect.left + pageBoundingRect.width + fixedItemsLeftOffset;

    const fixedItemsPosition: FixedPosition = {
      top: 130,
      right: left + reservedFixedItemsWidth >= windowWidth ? 0 : 'unset',
      left: left + reservedFixedItemsWidth >= windowWidth ? 'unset' : left
    };

    const actionsPanelTopOffset = isVerifiedDocument ? 50 : 0;
    const actualItemsPosition = {
      ...fixedItemsPosition,
      top: fixedItemsPosition.top + actionsPanelTopOffset
    };

    setVerifiedBadgePositionInPx(fixedItemsPosition);
    setActionsPanelPositionInPx(actualItemsPosition);
  }, [view, isVerifiedDocument, pageRef]);

  const ensureInputsPanelPosition = useCallback(() => {
    if (view !== VIEW.display || !actionsPanelPositionInPx) {
      return;
    }

    const topOffset = userCanPublishDocument ? 260 : 220;

    const position = {
      top: actionsPanelPositionInPx.top + topOffset,
      right: actionsPanelPositionInPx.right,
      left: actionsPanelPositionInPx.left
    };

    setInputsPanelPositionInPx(position);
  }, [view, actionsPanelPositionInPx, userCanPublishDocument]);

  const ensureSidePanelPosition = useCallback(() => {
    if (view !== VIEW.history && view !== VIEW.inputs) {
      return;
    }

    const headerBoundingRect = (headerRef.current as HTMLDivElement).getBoundingClientRect();

    const verticalPadding = 10;
    const top = headerBoundingRect.height + verticalPadding;
    const height = window.innerHeight - top - verticalPadding;

    setSidePanelPositionInPx({ top, height });
  }, [view, headerRef]);

  useEffect(() => {
    ensureActionsPanelPosition();
    window.addEventListener('resize', ensureActionsPanelPosition);

    return () => window.removeEventListener('resize', ensureActionsPanelPosition);
  }, [ensureActionsPanelPosition]);

  useEffect(() => {
    ensureInputsPanelPosition();
    window.addEventListener('resize', ensureInputsPanelPosition);

    return () => window.removeEventListener('resize', ensureInputsPanelPosition);
  }, [ensureInputsPanelPosition]);

  useEffect(() => {
    ensureSidePanelPosition();
    window.addEventListener('resize', ensureSidePanelPosition);

    return () => window.removeEventListener('resize', ensureSidePanelPosition);
  }, [ensureSidePanelPosition]);

  useEffect(() => {
    if (view !== VIEW.comments && lastViewInfo?.view !== VIEW.comments && lastViewInfo?.sectionKeyToScrollTo) {
      const { sectionKeyToScrollTo } = lastViewInfo;
      setTimeout(() => tryBringSectionIntoView(sectionKeyToScrollTo), 500);
    }

    if (view === VIEW.comments) {
      setTimeout(() => commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [view, lastViewInfo, commentsSectionRef]);

  const fetchDataForCommentsView = useCallback(async () => {
    try {
      const response = await documentCommentApiClient.getAllDocumentComments({ documentId: doc._id });
      setFetchingInitialComments(false);
      setDocumentComments(response.documentComments);
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  }, [setFetchingInitialComments, doc, documentCommentApiClient, t]);

  const fetchDataForHistoryView = useCallback(async () => {
    try {
      const { documentRevisions } = await documentApiClient.getDocumentRevisions(doc._id);
      const latestDocumentRevision = documentRevisions[documentRevisions.length - 1];

      setCurrentDocumentRevisions(documentRevisions);
      setHistorySelectedDocumentRevision(latestDocumentRevision);
      setHasPendingInputChanges(false);
      setPendingDocumentInput(createPendingDocumentInput(latestDocumentRevision.sections));
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  }, [doc._id, t, documentApiClient]);

  const fetchDataForInputsView = useCallback(async () => {
    try {
      setFetchingDocumentInputs(true);
      const response = userIsRoomOwnerOrInvitedCollaborator
        ? await documentInputApiClient.getDocumentInputsByDocumentId(doc._id)
        : await documentInputApiClient.getDocumentInputsByDocumentIdAndUserId({
            documentId: doc._id,
            createdByUserId: user?._id as string
          });

      const { documentRevisions } = await documentApiClient.getDocumentRevisions(doc._id);

      setDocumentInputs(response.documentInputs);
      setCurrentDocumentRevisions(documentRevisions);
    } catch (error) {
      handleApiError({ error, t, logger });
    } finally {
      setFetchingDocumentInputs(false);
    }
  }, [
    doc._id,
    t,
    user,
    userIsRoomOwnerOrInvitedCollaborator,
    documentInputApiClient,
    documentApiClient,
    setFetchingDocumentInputs
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  useEffect(() => {
    setAlerts(
      createPageAlerts({
        t,
        doc,
        view,
        docRevision: historySelectedDocumentRevision,
        hasPendingTemplateSectionKeys: !!pendingTemplateSectionKeys.length,
        handleApplyAllPendingSections,
        handleUnarchiveClick
      })
    );
  }, [doc, historySelectedDocumentRevision, view, pendingTemplateSectionKeys, handleUnarchiveClick, t]);

  useEffect(() => {
    if (preSetView === VIEW.history && !initialDocumentRevisionsFetched) {
      (async () => {
        await fetchDataForHistoryView();
        setInitialDocumentRevisionsFetched(true);
      })();
    }

    if (preSetView === VIEW.comments && !initialDocumentCommentsFetched) {
      (async () => {
        await fetchDataForCommentsView();
        setInitialDocumentCommentsFetched(true);
      })();
    }

    if (preSetView === VIEW.inputs && !initialDocumentInputsFetched) {
      (async () => {
        await fetchDataForInputsView();
        setInitialDocumentInputsFetched(true);
      })();
    }
  }, [
    preSetView,
    doc._id,
    fetchDataForHistoryView,
    fetchDataForCommentsView,
    fetchDataForInputsView,
    initialDocumentRevisionsFetched,
    initialDocumentCommentsFetched,
    initialDocumentInputsFetched
  ]);

  useEffect(() => {
    const viewQueryValue = view === VIEW.display ? null : view;
    history.replaceState(null, '', getDocUrl({ id: doc._id, slug: doc.slug, view: viewQueryValue }));
  }, [user, doc._id, doc.slug, view]);

  const handleEditMetadataOpen = () => {
    setDocumentMetadataModalState({
      ...getDocumentMetadataModalStateForUpdateMode({ doc, room, user }),
      isOpen: true
    });
  };

  const handleExtendedSaveModalOpen = () => {
    setIsExtendedSaveModalOpen(true);
  };

  const handleExtendedSaveModalCancel = () => {
    setIsExtendedSaveModalOpen(false);
  };

  const handleExtendedSaveModalSave = () => {
    handleEditSave({ isExtendedSave: true });
    setIsExtendedSaveModalOpen(false);
  };

  const handleDocumentCloneClick = () => {
    setDocumentMetadataModalState({
      isOpen: true,
      mode: DOCUMENT_METADATA_MODAL_MODE.clone,
      documentToClone: doc,
      allowDraftInRoomContext: isRoomDocumentViewedByRoomOwner({ room, user }),
      initialDocumentMetadata: {
        ...doc,
        title: `${doc.title} ${t('common:copyTitleSuffix')}`,
        slug: doc.slug ? `${doc.slug}-${t('common:copySlugSuffix')}` : '',
        tags: [...doc.tags]
      }
    });
  };

  const handleDocumentPublishClick = () => {
    setDocumentMetadataModalState({
      isOpen: true,
      mode: DOCUMENT_METADATA_MODAL_MODE.publish,
      initialDocumentMetadata: {
        ...doc,
        roomId: null,
        roomContext: null
      }
    });
  };

  const handleDocumentMetadataModalSave = (updatedDocuments: DocumentData[]) => {
    setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));

    if (documentMetadataModalState.mode === DOCUMENT_METADATA_MODAL_MODE.update) {
      if (!doc.publicContext?.archived && updatedDocuments[0].publicContext?.archived) {
        window.location.href = getDocUrl({
          id: updatedDocuments[0]._id,
          slug: updatedDocuments[0].slug
        });
      } else {
        setDoc(updatedDocuments[0]);
        toast.success(t('common:changesSavedSuccessfully'));
      }
    }

    if (documentMetadataModalState.mode === DOCUMENT_METADATA_MODAL_MODE.clone) {
      window.location.href = getDocUrl({
        id: updatedDocuments[0]._id,
        slug: updatedDocuments[0].slug,
        view: DOC_VIEW_QUERY_PARAM.edit,
        templateDocumentId: doc._id
      });
    }

    if (documentMetadataModalState.mode === DOCUMENT_METADATA_MODAL_MODE.publish) {
      window.location.href = getDocUrl({
        id: updatedDocuments[0]._id,
        slug: updatedDocuments[0].slug,
        view: null,
        templateDocumentId: null
      });
    }
  };

  const handleDocumentMetadataModalClose = () => {
    setDocumentMetadataModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleDocumentCategoryClick = (documentCategory: DocumentCategory) => {
    tryBringElementIntoView(`[${DATA_ATTRIBUTE_DOCUMENT_CATEGORY_ID}="${documentCategory._id}"]`);
  };

  const handleDocumentRatingClick = () => {
    setIsRatingDialogOpen(true);
  };

  const handleDocumentRatingChange = (updatedDocumentRating: DocumentRatingData) => {
    setDocumentRating(updatedDocumentRating);
  };

  const handleRatingDialogClose = () => {
    setIsRatingDialogOpen(false);
  };

  const handleEditOpen = async () => {
    try {
      await ensureDragAndDropIsLoaded();
      switchView(VIEW.edit, cloneDeep(doc.sections));
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleRevisionCreatedBecauseChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const { value } = event.target;
    setRevisionCreatedBecause(value);
  };

  const handleEditSave = async ({ isExtendedSave = false }: { isExtendedSave?: boolean } = {}) => {
    try {
      setIsSaving(true);
      const updatedDoc: DocumentData = await documentApiClient.updateDocumentSections({
        documentId: doc._id,
        sections: currentSections
          .filter(s => !pendingTemplateSectionKeys.includes(s.key))
          .map(s => ({
            key: s.key,
            type: s.type,
            content: s.content as Record<string, unknown> | null
          })),
        revisionCreatedBecause: isExtendedSave ? revisionCreatedBecause.trim() : ''
      });

      const currentSectionKeys = currentSections.map(s => s.key);
      if (updatedDoc.sections.some(s => !currentSectionKeys.includes(s.key))) {
        throw new Error('Updated sections do not match existing sections');
      }

      const newPendingTemplateSectionKeys: string[] = [];
      const mergedSections = currentSections.map(currentSection => {
        const updatedSection = updatedDoc.sections.find(s => s.key === currentSection.key);
        if (updatedSection) {
          return updatedSection;
        }

        newPendingTemplateSectionKeys.push(currentSection.key);
        return currentSection;
      });
      const newCurrentSections = cloneDeep(mergedSections);

      setIsDirty(false);
      setDoc(updatedDoc);
      setCurrentSections(newCurrentSections);
      setHasPendingInputChanges(false);
      setPendingDocumentInput(createPendingDocumentInput(newCurrentSections));
      setPendingTemplateSectionKeys(newPendingTemplateSectionKeys);
      setRevisionCreatedBecause('');
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditClose = () => {
    const exitEditMode = () => {
      setIsDirty(false);
      switchView(VIEW.display, doc.sections);
      setEditedSectionKeys([]);
      setPendingTemplateSectionKeys([]);
      setRevisionCreatedBecause('');
    };

    if (isDirty) {
      confirmDiscardUnsavedChanges(t, exitEditMode);
    } else {
      exitEditMode();
    }
  };

  const handleDocumentCommentsOpen = async () => {
    setFetchingInitialComments(true);
    switchView(VIEW.comments, doc.sections);
    await fetchDataForCommentsView();
  };

  const handleDocumentCommentsClose = () => {
    switchView(VIEW.display, doc.sections);
    setDocumentComments([]);
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return true;
  };

  const handleHistoryOpen = async () => {
    try {
      const { documentRevisions } = await documentApiClient.getDocumentRevisions(doc._id);
      const latestDocumentRevision = documentRevisions[documentRevisions.length - 1];

      setCurrentDocumentRevisions(documentRevisions);
      setHistorySelectedDocumentRevision(latestDocumentRevision);
      setIsSidePanelMinimized(false);
      switchView(VIEW.history, latestDocumentRevision.sections);
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  };

  const handleHistoryClose = () => {
    setCurrentDocumentRevisions([]);
    setHistorySelectedDocumentRevision(null);
    switchView(VIEW.display, doc.sections);
    return true;
  };

  const handleInputsOpen = async () => {
    await fetchDataForInputsView();
    setIsSidePanelMinimized(false);
    setIsCurrentInputSubmitted(false);
    switchView(VIEW.inputs, doc.sections);
  };

  const handleInputsClose = () => {
    setDocumentInputs([]);
    setSelectedDocumentInput(null);
    setCurrentDocumentRevisions([]);
    setIsCurrentInputSubmitted(false);
    setInputsSelectedDocumentRevision(null);
    switchView(VIEW.display, doc.sections);
    return true;
  };

  const handleSectionInputChange = useCallback(
    (sectionKey: string, newData: unknown, fileOperations?: FileOperations) => {
      setPendingDocumentInput(oldDocumentInput => {
        let newFiles = [...oldDocumentInput.sections[sectionKey].files];
        const newFileMap = { ...oldDocumentInput.pendingFileMap };
        for (const fileKey of fileOperations?.removeFiles || []) {
          const fileToDelete = newFiles.find(x => x.key === fileKey);
          if (fileToDelete) {
            newFiles = newFiles.filter(x => x !== fileToDelete);
            delete newFileMap[createDocumentInputUploadedFileName(sectionKey, fileToDelete.key)];
          }
        }
        for (const [fileKey, fileObject] of fileOperations?.addFiles || []) {
          const file: PendingFile = {
            key: fileKey,
            name: fileObject.name,
            size: fileObject.size,
            type: fileObject.type || 'application/octet-stream',
            url: URL.createObjectURL(fileObject)
          };
          newFiles.push(file);
          newFileMap[createDocumentInputUploadedFileName(sectionKey, fileKey)] = fileObject;
        }
        return {
          ...oldDocumentInput,
          sections: {
            ...oldDocumentInput.sections,
            [sectionKey]: {
              ...oldDocumentInput.sections[sectionKey],
              data: newData,
              files: newFiles
            }
          },
          pendingFileMap: newFileMap,
          pendingFilesSize: Object.values(newFileMap).reduce((accu, file) => accu + file.size, 0)
        };
      });
      setHasPendingInputChanges(true);
    },
    []
  );

  const handleSectionContentChange = useCallback(
    (index: number, newContent: unknown) => {
      const modifiedSection = {
        ...currentSections[index],
        content: newContent
      };

      const newSections = replaceItemAt(currentSections, modifiedSection, index);
      setCurrentSections(newSections);
      setIsDirty(true);
    },
    [currentSections]
  );

  const handleSectionMove = useCallback(
    (sourceIndex: number, destinationIndex: number) => {
      const reorderedSections = moveItem(currentSections, sourceIndex, destinationIndex);
      setCurrentSections(reorderedSections);
      setIsDirty(true);
    },
    [currentSections]
  );

  const handleSectionInsert = useCallback(
    (pluginType: string, index: number) => {
      const plugin = pluginRegistry.getRegisteredPlugin(pluginType);
      const newSection = {
        key: uniqueId.create(),
        type: plugin.name,
        content: plugin.info.getDefaultContent(t)
      };
      const newSections = insertItemAt(currentSections, newSection, index);
      setCurrentSections(newSections);
      setEditedSectionKeys(keys => ensureIsIncluded(keys, newSection.key));
      setPendingDocumentInput(oldInputs => ({
        ...oldInputs,
        sections: { ...oldInputs.sections, [newSection.key]: createPendingSectionInput() }
      }));
      setIsDirty(true);
    },
    [currentSections, pluginRegistry, t]
  );

  const handleSectionDuplicate = useCallback(
    (index: number) => {
      const originalSection = currentSections[index];
      const duplicatedSection = cloneDeep(originalSection);
      duplicatedSection.key = uniqueId.create();

      const expandedSections = insertItemAt(currentSections, duplicatedSection, index + 1);
      setCurrentSections(expandedSections);
      setPendingDocumentInput(oldInputs => ({
        ...oldInputs,
        sections: { ...oldInputs.sections, [duplicatedSection.key]: createPendingSectionInput() }
      }));
      setIsDirty(true);
      setEditedSectionKeys(keys => ensureIsIncluded(keys, duplicatedSection.key));
    },
    [currentSections]
  );

  const handleSectionCopyToClipboard = useCallback(
    async (index: number) => {
      const originalSection = currentSections[index];
      const clipboardText = createClipboardTextForSection(originalSection, request.hostInfo.origin);
      try {
        await window.navigator.clipboard.writeText(clipboardText);
        toast.success(t('common:sectionCopiedToClipboard'));
      } catch (error) {
        handleError({ message: t('common:copySectionToClipboardError'), error, logger, t, duration: 30 });
      }
    },
    [currentSections, request, t]
  );

  const handleSectionPasteFromClipboard = useCallback(
    async (index: number) => {
      if (!supportsClipboardPaste()) {
        toast.error(t('common:clipboardPasteNotSupported'), { duration: 10000 });
        return false;
      }

      try {
        const targetRoomId = room?._id || null;
        const clipboardText = await window.navigator.clipboard.readText();
        const newSection = createNewSectionFromClipboardText(clipboardText, request.hostInfo.origin);
        if (!newSection) {
          throw new Error('The clipboard holds no section');
        }
        const plugin = pluginRegistry.getRegisteredPlugin(newSection.type);
        if (!plugin) {
          throw new Error(`Plugin '${newSection.type}' is not a registered plugin`);
        }

        const redactedSection = redactSectionContent({ section: newSection, pluginRegistry, targetRoomId });
        const newSections = insertItemAt(currentSections, redactedSection, index);
        setCurrentSections(newSections);
        setPendingDocumentInput(oldInputs => ({
          ...oldInputs,
          sections: { ...oldInputs.sections, [redactedSection.key]: createPendingSectionInput() }
        }));
        setIsDirty(true);
        return true;
      } catch (error) {
        handleError({ message: t('common:pasteSectionFromClipboardError'), error, logger, t, duration: 30 });
        return false;
      }
    },
    [currentSections, pluginRegistry, request, room, t]
  );

  const handleSectionDelete = useCallback(
    (index: number) => {
      confirmSectionDelete(t, () => {
        const section = currentSections[index];
        const reducedSections = removeItemAt(currentSections, index);
        setEditedSectionKeys(keys => ensureIsExcluded(keys, section.key));
        setCurrentSections(reducedSections);
        setPendingDocumentInput(oldInputs => ({
          ...oldInputs,
          sections: ensureKeyIsExcluded(oldInputs.sections, section.key)
        }));
        setIsDirty(true);
      });
    },
    [currentSections, t]
  );

  const handleSectionEditEnter = useCallback(
    (index: number) => {
      const section = currentSections[index];
      setEditedSectionKeys(keys => ensureIsIncluded(keys, section.key));
      setPendingDocumentInput(oldInputs => ({
        ...oldInputs,
        sections: { ...oldInputs.sections, [section.key]: createPendingSectionInput() }
      }));
    },
    [currentSections]
  );

  const handleSectionEditLeave = useCallback(
    (index: number) => {
      const section = currentSections[index];
      setEditedSectionKeys(keys => ensureIsExcluded(keys, section.key));
    },
    [currentSections]
  );

  const handlePendingSectionApply = useCallback(
    (index: number) => {
      const appliedSectionKey = currentSections[index].key;
      setPendingTemplateSectionKeys(prevKeys => ensureIsExcluded(prevKeys, appliedSectionKey));
      setIsDirty(true);
    },
    [currentSections]
  );

  const handlePendingSectionDiscard = useCallback(
    (index: number) => {
      const discardedSection = currentSections[index];
      setCurrentSections(prevSections => ensureIsExcluded(prevSections, discardedSection));
      setPendingDocumentInput(oldInputs => ({
        ...oldInputs,
        sections: ensureKeyIsExcluded(oldInputs.sections, discardedSection.key)
      }));
      setIsDirty(true);
    },
    [currentSections]
  );

  const handleSidePanelToggleClick = () => {
    setIsSidePanelMinimized(!isSidePanelMinimized);
  };

  const handleViewDocumentRevisionClick = (documentRevisionId: string) => {
    const documentRevisionToView = currentDocumentRevisions.find(r => r._id === documentRevisionId) as DocumentRevision;
    setHistorySelectedDocumentRevision(documentRevisionToView);
    setCurrentSections(documentRevisionToView.sections);
    setHasPendingInputChanges(false);
    setPendingDocumentInput(createPendingDocumentInput(documentRevisionToView.sections));
  };

  const handleRestoreDocumentRevisionClick = ({
    documentRevisionId,
    documentId
  }: {
    documentRevisionId: string;
    documentId: string;
  }) => {
    confirmDocumentRevisionRestoration(
      t,
      historySelectedDocumentRevision,
      async ({ revisionRestoredBecause }: { revisionRestoredBecause: string }) => {
        try {
          const { document: updatedDoc, documentRevisions } = await documentApiClient.restoreDocumentRevision({
            documentId,
            revisionId: documentRevisionId,
            revisionRestoredBecause
          });
          const latestDocumentRevision = documentRevisions[documentRevisions.length - 1];

          setDoc(updatedDoc);
          setCurrentSections(updatedDoc.sections);
          setCurrentDocumentRevisions(documentRevisions);
          setHistorySelectedDocumentRevision(latestDocumentRevision);
          setHasPendingInputChanges(false);
          setPendingDocumentInput(createPendingDocumentInput(latestDocumentRevision.sections));
        } catch (error) {
          handleApiError({ error, logger, t });
          throw error;
        }
      }
    );
  };

  const hardDeleteSection = useCallback(
    async ({
      revisionId,
      section,
      reason,
      deleteAllRevisions
    }: {
      revisionId: string;
      section: Section;
      reason: string;
      deleteAllRevisions: boolean;
    }) => {
      const documentId = doc._id;
      const sectionKey = section.key;
      const sectionRevision = section.revision;

      try {
        const { document: updatedDoc } = await documentApiClient.hardDeleteSection({
          documentId,
          sectionKey,
          sectionRevision: sectionRevision!,
          reason,
          deleteAllRevisions
        });

        setDoc(updatedDoc);
        setCurrentSections(updatedDoc.sections);

        const { documentRevisions } = await documentApiClient.getDocumentRevisions(documentId);
        const latestDocumentRevision = documentRevisions[documentRevisions.length - 1];
        const newSelectedDocumentRevision =
          documentRevisions.find((r: DocumentRevision) => r._id === revisionId) || latestDocumentRevision;

        setCurrentDocumentRevisions(documentRevisions);
        setHistorySelectedDocumentRevision(newSelectedDocumentRevision);

        const currentlyVisibleSections =
          view === VIEW.history ? newSelectedDocumentRevision.sections : updatedDoc.sections;
        setPendingDocumentInput(createPendingDocumentInput(currentlyVisibleSections));
        setHasPendingInputChanges(false);
      } catch (error) {
        handleApiError({ error, logger, t });
      }
    },
    [view, doc, documentApiClient, t]
  );

  const handleSectionHardDelete = useCallback(
    (index: number) => {
      confirmSectionHardDelete(
        t,
        async ({ reason, deleteAllRevisions }: { reason: string; deleteAllRevisions: boolean }) => {
          const selectedRevision = historySelectedDocumentRevision as DocumentRevision;
          const revisionId = selectedRevision._id;
          const section = selectedRevision.sections[index];
          await hardDeleteSection({ revisionId, section, reason, deleteAllRevisions });
        }
      );
    },
    [hardDeleteSection, historySelectedDocumentRevision, t]
  );

  const handleDocumentCommentPostClick = async ({ topic, text }: { topic: string; text: string }) => {
    try {
      await documentCommentApiClient.addDocumentComment({ documentId: doc._id, topic, text });
      await fetchDataForCommentsView();
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleDocumentCommentsTopicChangeClick = async ({
    oldTopic,
    newTopic
  }: {
    oldTopic: string;
    newTopic: string;
  }) => {
    try {
      await documentCommentApiClient.updateDocumentCommentsTopic({ documentId: doc._id, oldTopic, newTopic });
      await fetchDataForCommentsView();
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleDocumentCommentDeleteClick = async (documentCommentId: string) => {
    try {
      await documentCommentApiClient.deleteDocumentComment({ documentCommentId });
      await fetchDataForCommentsView();
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleViewDocumentInputClick = useCallback(
    (inputId: string) => {
      const newSelectedInput = documentInputs.find(x => x._id === inputId) as DocumentInput;
      setSelectedDocumentInput(newSelectedInput);
      const revision = currentDocumentRevisions.find(
        x => x._id === newSelectedInput.documentRevisionId
      ) as DocumentRevision;
      setInputsSelectedDocumentRevision(revision);
      setCurrentSections(revision.sections);
      setPendingDocumentInput(createPendingDocumentInput(revision.sections));
      setHasPendingInputChanges(false);
    },
    [documentInputs, currentDocumentRevisions]
  );

  const handleDeleteDocumentInputClick = async (inputId: string) => {
    try {
      await documentInputApiClient.hardDeleteDocumentInput(inputId);
      await fetchDataForInputsView();
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleInputSubmit = async () => {
    let isSubmitted: boolean;
    try {
      await documentInputApiClient.createDocumentInput({
        ...pendingDocumentInput,
        documentId: doc._id,
        documentRevisionId: doc.revision,
        sections: mapObjectValues(pendingDocumentInput.sections, (oldSectionInput: PendingSectionInput) => ({
          ...oldSectionInput,
          files: oldSectionInput.files.map(file => ({
            ...file,
            url: '<unset>'
          }))
        })) as Parameters<DocumentInputApiClient['createDocumentInput']>[0]['sections']
      });
      isSubmitted = true;
    } catch (error) {
      handleApiError({ error, logger, t });
      isSubmitted = false;
    }

    if (isSubmitted) {
      await fetchDataForInputsView();
      setIsCurrentInputSubmitted(true);
    }
  };

  useEffect(() => {
    if (isCurrentInputSubmitted && documentInputs.length) {
      handleViewDocumentInputClick(documentInputs[0]._id);
    }
  }, [isCurrentInputSubmitted, documentInputs, handleViewDocumentInputClick]);

  const handleInputClear = () => {
    setPendingDocumentInput(createPendingDocumentInput(doc.sections));
    setHasPendingInputChanges(false);
  };

  const renderEditFocusHeader = () => (
    <FocusHeader title={t('editDocument')} onClose={handleEditClose}>
      <div className="flex items-center phone-portrait:hidden">
        <div>{isDirty ? <IconCloudUpload /> : <IconCloud />}</div>
        <div className="mr-control-wide ml-control text-(length:--oma-font-size-sm) italic not-desktop:hidden">
          {isDirty ? t('statusIconTooltipDirty') : t('statusIconTooltipSaved')}
        </div>
      </div>
      <Button variant="outline" onClick={handleEditMetadataOpen}>
        <EditIcon />
        <span className="phone:hidden">{t('common:editMetadata')}</span>
      </Button>
      <ButtonGroup>
        <Button disabled={!isDirty || isSaving} onClick={() => handleEditSave()}>
          {isSaving ? <IconLoader2 spin /> : <SaveIcon />}
          <span className="phone:hidden">{t('saveChanges')}</span>
        </Button>
        <Tooltip title={t('extendedSaveChanges')}>
          <Button disabled={!isDirty} onClick={handleExtendedSaveModalOpen} size="icon">
            <IconSettings />
          </Button>
        </Tooltip>
      </ButtonGroup>
    </FocusHeader>
  );

  const renderCommentsFocusHeader = () => <FocusHeader title={t('comments')} onClose={handleDocumentCommentsClose} />;

  const renderHistoryFocusHeader = () => (
    <FocusHeader title={t('history')} onClose={handleHistoryClose}>
      <div className="ml-auto grid grid-flow-col items-center gap-2.5">
        <IconEye />
        {focusHeaderHistoryInfo}
      </div>
    </FocusHeader>
  );

  const renderInputsFocusHeader = () => (
    <FocusHeader title={t('inputs')} onClose={handleInputsClose}>
      {!!selectedDocumentInput && (
        <div className="ml-auto grid grid-flow-col items-center gap-2.5">
          <IconEye />
          {focusHeaderInputInfo ? (
            <span>
              <Trans
                t={t}
                i18nKey="input"
                values={{ count: focusHeaderInputInfo.count, userDisplayName: focusHeaderInputInfo.userDisplayName }}
                components={[
                  <a key="user-profile-link" href={routes.getUserProfileUrl(focusHeaderInputInfo.userId)} />
                ]}
              />
            </span>
          ) : null}
        </div>
      )}
      {!selectedDocumentInput && (
        <Fragment>
          <Button
            variant="outline"
            onClick={handleInputClear}
            disabled={!hasPendingInputChanges || inputSubmittingDisabled}
          >
            <DeleteIcon />
            <span className="phone:hidden">{t('clearInput')}</span>
          </Button>
          <Button
            disabled={
              !hasPendingInputChanges
              || inputSubmittingDisabled
              || pendingDocumentInput.pendingFilesSize > STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES
            }
            onClick={handleInputSubmit}
          >
            <UploadIcon />
            <span className="phone:hidden">{t('submitInput')}</span>
          </Button>
        </Fragment>
      )}
    </FocusHeader>
  );

  const renderFocusHeader = () => {
    switch (view) {
      case VIEW.edit:
        return renderEditFocusHeader();
      case VIEW.comments:
        return renderCommentsFocusHeader();
      case VIEW.history:
        return renderHistoryFocusHeader();
      case VIEW.inputs:
        return renderInputsFocusHeader();
      default:
        return null;
    }
  };

  const renderCategoryAndRatingTopArea = () => {
    if (!documentCategories.length && !documentRating) {
      return null;
    }

    return (
      <div className="grid grid-cols-[1fr_auto] grid-rows-[auto] [align-items:start] gap-2.5 px-content py-0">
        {!!documentCategories.length && (
          <div className="flex flex-wrap justify-start gap-2.5">
            {documentCategories.map(documentCategory => (
              <Tooltip
                key={documentCategory._id}
                title={t('documentCategoryTooltip', { documentCategoryName: documentCategory.name })}
              >
                <a className="no-underline" onClick={() => handleDocumentCategoryClick(documentCategory)}>
                  <DocumentCategoryDisplay documentCategory={documentCategory} bordered minimizable />
                </a>
              </Tooltip>
            ))}
          </div>
        )}
        {!!documentRating && (
          <div className="[grid-column:2] [grid-row:1]">
            <Tooltip title={user ? t('starRatingTooltipLoggedIn') : t('starRatingTooltipAnonymous')}>
              <a onClick={handleDocumentRatingClick}>
                <DocumentRating value={documentRating.averageRatingValue} totalCount={documentRating.ratingsCount} />
              </a>
            </Tooltip>
          </div>
        )}
      </div>
    );
  };

  const renderDetailedDocumentCategoryArea = () => {
    if (!documentCategories.length) {
      return null;
    }

    return (
      <div className="grid grid-flow-row gap-2.5">
        {documentCategories.map(documentCategory => (
          <div key={documentCategory._id} {...{ [DATA_ATTRIBUTE_DOCUMENT_CATEGORY_ID]: documentCategory._id }}>
            <DocumentCategoryDisplay documentCategory={documentCategory} bordered detailed />
          </div>
        ))}
      </div>
    );
  };

  return (
    <RoomMediaContextProvider context={initialState.roomMediaContext}>
      <PageTemplate alerts={alerts} focusHeader={renderFocusHeader()} headerRef={headerRef} contentRef={pageRef}>
        <div
          className={classNames('grid', {
            'grid-cols-[1fr_350px]': (view === VIEW.history || view === VIEW.inputs) && !isSidePanelMinimized
          })}
        >
          <div>
            {!!room && (
              <Breadcrumb
                className="pb-[calc(3*var(--oma-content-padding))] text-(length:--oma-font-size-sm) leading-[1.5714]"
                items={[
                  {
                    title: t('common:roomsBreadcrumbPart'),
                    href: routes.getDashboardUrl({ tab: 'rooms' })
                  },
                  {
                    title: room.name,
                    href: routes.getRoomUrl({ id: room._id, slug: room.slug })
                  },
                  {
                    title: titleToShow
                  }
                ]}
              />
            )}
            {view === VIEW.display && renderCategoryAndRatingTopArea()}
            <div>
              <SectionsDisplay
                documentInput={selectedDocumentInput || pendingDocumentInput}
                sections={currentSections}
                pendingSectionKeys={pendingTemplateSectionKeys}
                editedSectionKeys={editedSectionKeys}
                canEdit={view === VIEW.edit}
                canModifyInputs={!selectedDocumentInput}
                canHardDelete={!!userCanHardDelete && view === VIEW.history}
                canCopyToClipboard={view === VIEW.edit || view === VIEW.history}
                onPendingSectionApply={handlePendingSectionApply}
                onPendingSectionDiscard={handlePendingSectionDiscard}
                onSectionContentChange={handleSectionContentChange}
                onSectionInputChange={handleSectionInputChange}
                onSectionCopyToClipboard={handleSectionCopyToClipboard}
                onSectionPasteFromClipboard={handleSectionPasteFromClipboard}
                onSectionMove={handleSectionMove}
                onSectionInsert={handleSectionInsert}
                onSectionDuplicate={handleSectionDuplicate}
                onSectionDelete={handleSectionDelete}
                onSectionHardDelete={handleSectionHardDelete}
                onSectionEditEnter={handleSectionEditEnter}
                onSectionEditLeave={handleSectionEditLeave}
              />
            </div>
            <CreditsFooter doc={documentToShow} revision={revisionToShow} />
            {view === VIEW.display && renderDetailedDocumentCategoryArea()}

            {view === VIEW.comments && !!isMounted.current && (
              <section ref={commentsSectionRef} className="mx-0 my-[60px]">
                <div className="mb-5 font-bold text-(length:--oma-heading-4-size)">{t('comments')}</div>
                <DocumentCommentsPanel
                  documentComments={documentComments}
                  isLoading={fetchingInitialComments}
                  onDocumentCommentPostClick={handleDocumentCommentPostClick}
                  onDocumentCommentDeleteClick={handleDocumentCommentDeleteClick}
                  onTopicChangeClick={handleDocumentCommentsTopicChangeClick}
                />
              </section>
            )}
          </div>
        </div>
      </PageTemplate>

      {(view === VIEW.history || view === VIEW.inputs) && (
        <div
          style={{ ...sidePanelPositionInPx }}
          className={classNames('fixed right-0', isSidePanelMinimized ? 'w-[25px]' : 'w-[350px]')}
        >
          <div className="grid h-[inherit] grid-cols-[auto_1fr]">
            <div
              className="z-(--oma-z-sticky-content) mt-2.5 flex h-[30px] w-[25px] cursor-pointer justify-center rounded-l-md border border-border bg-white [border-right:none]"
              onClick={handleSidePanelToggleClick}
            >
              {isSidePanelMinimized ? <IconArrowLeft /> : <IconArrowRight />}
            </div>
            <div className="overflow-auto rounded-md border-l border-l-border bg-white [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]">
              {view === VIEW.history && (
                <DocumentVersionHistory
                  canRestore={userCanRestoreDocumentRevisions}
                  documentRevisions={currentDocumentRevisions}
                  selectedDocumentRevision={historySelectedDocumentRevision}
                  onViewClick={handleViewDocumentRevisionClick}
                  onRestoreClick={handleRestoreDocumentRevisionClick}
                />
              )}
              {view === VIEW.inputs && (
                <DocumentInputsPanel
                  loading={fetchingDocumentInputs}
                  showUsers={!!userIsRoomOwnerOrInvitedCollaborator}
                  documentInputs={documentInputs}
                  selectedDocumentInputId={selectedDocumentInput?._id || null}
                  documentRevisions={currentDocumentRevisions}
                  hasPendingInputChanges={hasPendingInputChanges}
                  pendingFilesSize={pendingDocumentInput.pendingFilesSize || 0}
                  inputSubmittingDisabled={inputSubmittingDisabled}
                  onViewClick={handleViewDocumentInputClick}
                  onDeleteClick={handleDeleteDocumentInputClick}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {!!actionsPanelPositionInPx && view === VIEW.display && (
        <Fragment>
          {!!isVerifiedDocument && (
            <div
              className="fixed flex h-(--oma-control-height-lg) w-(--oma-control-height-lg) justify-center rounded-md bg-white text-[23px] text-primary"
              style={{ ...verifiedBadgePositionInPx }}
            >
              <Tooltip title={t('common:verifiedDocumentBadge')} placement="left">
                <IconShieldCheck aria-label="Verified" />
              </Tooltip>
            </div>
          )}
          <div role="group" aria-label="Document actions">
            <FloatButton.Group shape="square" style={{ ...actionsPanelPositionInPx }}>
              <FloatButton
                disabled={!user}
                tooltip={favoriteActionTooltip}
                icon={<FavoriteToggle useTooltip={false} type={FAVORITE_TYPE.document} id={doc._id} disabled={!user} />}
              />
              {!!userCanPublishDocument && (
                <FloatButton
                  icon={
                    <div>
                      <IconWorldUpload size="1.1em" stroke={1} />
                    </div>
                  }
                  tooltip={t('common:publish')}
                  onClick={() => handleDocumentPublishClick()}
                />
              )}
              <FloatButton
                icon={<DuplicateIcon />}
                disabled={!userCanEdit}
                tooltip={userCanEdit ? t('duplicateDocument') : t('duplicateRestrictionTooltip')}
                onClick={() => handleDocumentCloneClick()}
              />
              <FloatButton icon={<HistoryIcon />} tooltip={t('historyActionTooltip')} onClick={handleHistoryOpen} />
              <FloatButton
                icon={<CommentIcon />}
                tooltip={t('commentsActionTooltip')}
                onClick={handleDocumentCommentsOpen}
              />
              <FloatButton
                icon={<EditIcon />}
                disabled={!userCanEdit || !userCanEditDocument}
                tooltip={!userCanEdit || !userCanEditDocument ? editDocRestrictionTooltip : t('editDocument')}
                onClick={handleEditOpen}
              />
            </FloatButton.Group>
            {!!userCanManageInputs && (
              <FloatButton.Group shape="square" style={{ ...inputsPanelPositionInPx }}>
                <FloatButton
                  blink={hasPendingInputChanges}
                  badge={{ dot: hasPendingInputChanges }}
                  icon={<IconTextCaption />}
                  tooltip={t('inputsActionTooltip')}
                  onClick={handleInputsOpen}
                />
              </FloatButton.Group>
            )}
          </div>
        </Fragment>
      )}

      <Modal
        maskClosable={false}
        className={modalClassName}
        okText={t('common:save')}
        open={isExtendedSaveModelOpen}
        title={t('extendedSaveChanges')}
        onOk={handleExtendedSaveModalSave}
        onCancel={handleExtendedSaveModalCancel}
      >
        <Form
          layout="vertical"
          onSubmit={() => handleEditSave({ isExtendedSave: true })}
          className={modalBodyClassName}
        >
          <FormItem label={t('common:documentRevisionCreatedBecauseLabel')}>
            <NeverScrollingTextArea
              value={revisionCreatedBecause}
              maxLength={maxDocumentRevisionCreatedBecauseLength}
              onChange={handleRevisionCreatedBecauseChange}
            />
          </FormItem>
        </Form>
      </Modal>

      <DocumentMetadataModal
        {...documentMetadataModalState}
        onSave={handleDocumentMetadataModalSave}
        onClose={handleDocumentMetadataModalClose}
      />
      {!!documentRating && view === VIEW.display && (
        <RatingDialog
          documentRating={documentRating}
          isOpen={isRatingDialogOpen}
          onDocumentRatingChange={handleDocumentRatingChange}
          onClose={handleRatingDialogClose}
        />
      )}
    </RoomMediaContextProvider>
  );
}

Document.clientPreloader = DocumentPreloader;

export default Document;

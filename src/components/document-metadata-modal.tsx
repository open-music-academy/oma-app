import type { ChangeEvent } from 'react';
import type { FormItemProps } from './form.tsx';
import type { RadioChangeEvent } from './radio.tsx';
import type { SelectValueProp } from './select.tsx';
import type { CloningStrategy, DocumentMetadataModalMode } from './document-metadata-modal-utils.ts';
import type {
  ClientDocument,
  ClientDocumentExtendedMetadata,
  ClientPublicContext,
  ClientRoom,
  ClientRoomContext,
  ClientUser,
  DocumentMetadataEdit
} from '../ui/client-types.ts';
import type { CheckboxChangeEvent } from './checkbox.tsx';
import Info from './info.tsx';
import classNames from 'classnames';
import Markdown from './markdown.tsx';
import TagSelect from './tag-select.tsx';
import Logger from '../common/logger.ts';
import UserSelect from './user-select.tsx';
import { useUser } from './user-context.tsx';
import cloneDeep from '../utils/clone-deep.ts';
import { useTranslation } from 'react-i18next';
import { useLocale } from './locale-context.tsx';
import { IconSettings, IconLoader2 } from './icons/icons.tsx';
import { useService } from './container-context.ts';
import { useSettings } from './settings-context.ts';
import DocumentSelector from './document-selector.tsx';
import { handleApiError } from '../ui/error-helper.ts';
import { ROOM_USER_ROLE } from '../domain/constants.ts';
import ClientConfig from '../bootstrap/client-config.ts';
import WarningIcon from './icons/general/warning-icon.tsx';
import RoomApiClient from '../api-clients/room-api-client.ts';
import UserApiClient from '../api-clients/user-api-client.ts';
import LanguageSelect from './localization/language-select.tsx';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import { isRoomMediaSourceType } from '../utils/source-utils.ts';
import NeverScrollingTextArea from './never-scrolling-text-area.tsx';
import DocumentApiClient from '../api-clients/document-api-client.ts';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import { ensureIsExcluded, ensureIsIncluded } from '../utils/array-utils.ts';
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Form, FormItem } from './form.tsx';
import { Empty } from './empty.tsx';
import { Collapse } from './collapse.tsx';
import { Modal } from './modal.tsx';
import { Input } from './input.tsx';
import { Checkbox } from './checkbox.tsx';
import { Select } from './select.tsx';
import { InputNumber } from './input-number.tsx';
import { Radio } from './radio.tsx';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { ButtonGroup } from './button-group.tsx';
import {
  maxDocumentRevisionCreatedBecauseLength,
  maxDocumentShortDescriptionLength
} from '../domain/validation-constants.ts';
import {
  CLONING_STRATEGY,
  determineActualTemplateDocumentId,
  determineDocumentRoomId,
  DOCUMENT_METADATA_MODAL_MODE,
  getCloningOptions,
  getDefaultLanguageFromUiLanguage,
  getDialogOkButtonText,
  getDialogTitle,
  getValidationState
} from './document-metadata-modal-utils.ts';
import { modalClassName, modalBodyClassName } from './utility-classes.ts';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

const logger = new Logger(import.meta.url);

// A field's validation state (`getValidationState`) as the props of its form item
const getFormItemValidationProps = ({
  required = false,
  validateStatus,
  help
}: {
  required?: boolean;
  validateStatus: 'success' | 'error';
  help: string | null;
}): Pick<FormItemProps, 'required' | 'status' | 'help'> => ({
  required,
  status: validateStatus === 'error' ? 'error' : '',
  help
});

const getDefaultPublicContext = (): ClientPublicContext => ({
  allowedEditors: [],
  protected: false,
  archived: false,
  verified: false,
  review: ''
});

const getDefaultRoomContext = (): ClientRoomContext => ({
  draft: false,
  inputSubmittingDisabled: false
});

export type DocumentMetadataModalProps = {
  allowDraftInRoomContext?: boolean;
  allowMultipleInCreateMode?: boolean;
  documentToClone?: ClientDocumentExtendedMetadata | null;
  // Of a new document only the room is known
  initialDocumentMetadata: Partial<DocumentMetadataEdit> & { _id?: string; roomId?: string | null };
  isOpen: boolean;
  mode: DocumentMetadataModalMode;
  onClose: () => void;
  onSave: (savedDocuments: ClientDocument[], templateDocumentId: string | null) => void;
};

function DocumentMetadataModal({
  isOpen,
  mode,
  onSave,
  onClose,
  allowDraftInRoomContext = false,
  allowMultipleInCreateMode = false,
  documentToClone = null,
  initialDocumentMetadata
}: DocumentMetadataModalProps) {
  const user = useUser();
  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('documentMetadataModal');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const userApiClient = useSessionAwareApiClient(UserApiClient);
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);

  const [isSaving, setIsSaving] = useState(false);
  const [availableRooms, setAvailableRooms] = useState<ClientRoom[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  const [slug, setSlug] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<string | null>(null);
  const [roomContext, setRoomContext] = useState<ClientRoomContext | null>(null);
  const [publicContext, setPublicContext] = useState<ClientPublicContext | null>(null);
  const [shortDescription, setShortDescription] = useState('');
  const [revisionCreatedBecause, setRevisionCreatedBecause] = useState('');

  const [sequenceCount, setSequenceCount] = useState(0);
  const [generateSequence, setGenerateSequence] = useState(false);
  const [cloningTargetRoomId, setCloningTargetRoomId] = useState('');
  const [useTemplateDocument, setUseTemplateDocument] = useState(false);
  const [showExtendedSaveScreen, setShowExtendedSaveScreen] = useState(false);
  const [cloningStrategy, setCloningStrategy] = useState<CloningStrategy>(CLONING_STRATEGY.none);

  const documentRoomId = useMemo(
    () =>
      determineDocumentRoomId({
        mode,
        initialDocumentMetadata,
        documentToClone,
        cloningStrategy,
        cloningTargetRoomId
      }),
    [mode, initialDocumentMetadata, documentToClone, cloningStrategy, cloningTargetRoomId]
  );

  const publicContextPermissions = {
    canManagePublicContent: hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT),
    canManageAssignedEditors: hasUserPermission(user, permissions.MANAGE_ASSIGNED_EDITORS),
    canManageProtectedContent: hasUserPermission(user, permissions.MANAGE_PROTECTED_CONTENT),
    canProtectOwnDocWhenCreating: hasUserPermission(user, permissions.PROTECT_OWN_PUBLIC_CONTENT)
  };
  const hasPublicContextPermissions = Object.values(publicContextPermissions).some(value => value);

  const cloningOptions = getCloningOptions({ mode, documentToClone, availableRooms, t });

  const defaultTemplateDocumentId = settings.templateDocument?.documentId || null;
  const canUseTemplateDocument = mode === DOCUMENT_METADATA_MODAL_MODE.create && !!defaultTemplateDocumentId;
  const canCreateSequence = mode === DOCUMENT_METADATA_MODAL_MODE.create && allowMultipleInCreateMode;
  const canSelectCloningStrategy =
    mode === DOCUMENT_METADATA_MODAL_MODE.clone && cloningOptions.strategyOptions.length > 1;
  const canSaveThroughExtendedSaveScreen = mode === DOCUMENT_METADATA_MODAL_MODE.update;

  const validationState = useMemo(
    () => getValidationState({ t, title, shortDescription, slug, tags, cloningStrategy, cloningTargetRoomId }),
    [t, title, shortDescription, slug, tags, cloningStrategy, cloningTargetRoomId]
  );

  const resetStates = useCallback(() => {
    setTitle(initialDocumentMetadata.title || t('newDocument'));
    setShortDescription(initialDocumentMetadata.shortDescription || '');
    setSlug(initialDocumentMetadata.slug || '');
    setTags(initialDocumentMetadata.tags || []);
    setLanguage(initialDocumentMetadata.language || getDefaultLanguageFromUiLanguage(uiLanguage));
    if (mode === DOCUMENT_METADATA_MODAL_MODE.clone) {
      setPublicContext(getDefaultPublicContext());
      setRoomContext(getDefaultRoomContext());
    } else {
      setPublicContext(cloneDeep(initialDocumentMetadata.publicContext) || getDefaultPublicContext());
      setRoomContext(cloneDeep(initialDocumentMetadata.roomContext) || getDefaultRoomContext());
    }

    setGenerateSequence(false);
    setSequenceCount(2);
    setUseTemplateDocument(false);
    setCloningStrategy(
      mode === DOCUMENT_METADATA_MODAL_MODE.clone && !documentToClone?.roomId
        ? CLONING_STRATEGY.crossCloneIntoRoom
        : CLONING_STRATEGY.cloneWithinArea
    );
    setCloningTargetRoomId('');
    setShowExtendedSaveScreen(false);
    setRevisionCreatedBecause('');
  }, [initialDocumentMetadata, documentToClone, mode, t, uiLanguage]);

  const loadRooms = useCallback(async () => {
    if (mode !== DOCUMENT_METADATA_MODAL_MODE.clone) {
      setAvailableRooms([]);
      setIsLoadingRooms(false);
      return;
    }

    setAvailableRooms([]);
    setIsLoadingRooms(true);

    const { rooms } = await roomApiClient.getRooms({ userRole: ROOM_USER_ROLE.ownerOrCollaborator });
    setAvailableRooms(rooms);

    setIsLoadingRooms(false);
  }, [mode, roomApiClient]);

  useEffect(() => {
    resetStates();
    loadRooms();
  }, [isOpen, resetStates, loadRooms]);

  useEffect(() => {
    setPublicContext(getDefaultPublicContext());
    setRoomContext(getDefaultRoomContext());
  }, [cloningStrategy]);

  const invalidFieldsExist = () => Object.values(validationState).some(field => field.validateStatus === 'error');

  const handleTagSuggestionsNeeded = (searchText: string) => {
    return documentApiClient.getDocumentTagSuggestions(searchText).catch(error => {
      handleApiError({ error, logger, t });
      return [];
    });
  };

  const handleModalSaveClick = () => {
    handleFinish();
  };

  const handleModalExtendedSaveClick = () => {
    if (invalidFieldsExist()) {
      return;
    }
    setShowExtendedSaveScreen(true);
  };

  const handleModalBackClick = () => {
    setShowExtendedSaveScreen(false);
  };

  const handleModalCancelClick = () => {
    onClose();
  };

  const handleUserSuggestionsNeeded = async (searchText: string) => {
    try {
      const { users } = await userApiClient.searchUsers({ query: searchText });
      return users;
    } catch (error) {
      handleApiError({ error, logger, t });
      return [];
    }
  };

  const handleCloningStrategyChange = (value: SelectValueProp) => {
    setCloningStrategy(value as CloningStrategy);
  };

  const handleCloningTargetRoomIdChange = (value: SelectValueProp) => {
    setCloningTargetRoomId(value as string);
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setTitle(value);
  };

  const handleShortDescriptionChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setShortDescription(value);
  };

  const handleLanguageChange = (value: string) => {
    setLanguage(value);
  };

  const handleSlugChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setSlug(value);
  };

  const handleGenerateSequenceChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setGenerateSequence(checked);
    setUseTemplateDocument(false);
  };

  const handleSequenceCountChange = (value: number | null) => {
    setSequenceCount(value!);
  };

  const handleUseTemplateDocumentChange = (event: RadioChangeEvent) => {
    const { value } = event.target;
    setUseTemplateDocument(value as boolean);
  };

  const handleAllowedEditorsChange = (value: ClientUser[]) => {
    setPublicContext(prevState => ({ ...prevState!, allowedEditors: value }));
  };

  const handleProtectedChange = (event: CheckboxChangeEvent) => {
    setPublicContext(prevState => {
      const newProtected = event.target.checked;

      let newAllowedEditors = prevState!.allowedEditors;
      if (
        !publicContextPermissions.canManageAssignedEditors
        && publicContextPermissions.canProtectOwnDocWhenCreating
        && mode !== DOCUMENT_METADATA_MODAL_MODE.update
      ) {
        newAllowedEditors = newProtected
          ? ensureIsIncluded(newAllowedEditors, user!)
          : ensureIsExcluded(newAllowedEditors, user!);
      }

      return { ...prevState!, protected: newProtected, allowedEditors: newAllowedEditors };
    });
  };

  const handleArchivedChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setPublicContext(prevState => ({
      ...prevState!,
      archived: checked,
      archiveRedirectionDocumentId: null
    }));
  };

  const handleArchiveRedirectionDocumentIdChange = (documentId: string | null) => {
    setPublicContext(prevState => ({
      ...prevState!,
      archiveRedirectionDocumentId: documentId
    }));
  };

  const handleVerifiedChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setPublicContext(prevState => ({ ...prevState!, verified: checked }));
  };

  const handleReviewChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setPublicContext(prevState => ({ ...prevState!, review: value }));
  };

  const handleDraftChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setRoomContext(prevState => ({ ...prevState!, draft: checked }));
  };

  const handleInputSubmittingDisabledChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setRoomContext(prevState => ({ ...prevState!, inputSubmittingDisabled: checked }));
  };

  const handleRevisionCreatedBecauseChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setRevisionCreatedBecause(value);
  };

  const handleFinish = async () => {
    if (invalidFieldsExist()) {
      return;
    }

    try {
      setIsSaving(true);

      const actualTemplateDocumentId = determineActualTemplateDocumentId({
        mode,
        documentToClone,
        useTemplateDocument,
        defaultTemplateDocumentId
      });

      const mappedPublicContext = {
        ...publicContext!,
        allowedEditors: publicContext!.allowedEditors.map(e => e._id)
      };

      const mappedDocument = {
        title: title.trim(),
        slug: slug.trim(),
        shortDescription,
        language: language!,
        tags,
        publicContext: documentRoomId ? null : mappedPublicContext,
        roomContext: documentRoomId ? roomContext : null
      };

      const savedDocuments: ClientDocument[] = [];

      switch (mode) {
        case DOCUMENT_METADATA_MODAL_MODE.clone:
        case DOCUMENT_METADATA_MODAL_MODE.create:
          for (let sequenceIndex = 0; sequenceIndex < (generateSequence ? sequenceCount : 1); sequenceIndex += 1) {
            const documentToSave = { ...cloneDeep(mappedDocument), roomId: documentRoomId };
            if (generateSequence) {
              documentToSave.title = `${mappedDocument.title} (${sequenceIndex + 1})`;
              documentToSave.slug = mappedDocument.slug ? `${mappedDocument.slug}/${sequenceIndex + 1}` : '';
            }
            savedDocuments.push(await documentApiClient.createDocument(documentToSave));
          }
          break;
        case DOCUMENT_METADATA_MODAL_MODE.publish:
          savedDocuments.push(
            await documentApiClient.publishDocument({
              documentId: initialDocumentMetadata._id!,
              metadata: mappedDocument as Parameters<DocumentApiClient['publishDocument']>[0]['metadata']
            })
          );
          break;
        case DOCUMENT_METADATA_MODAL_MODE.update:
          savedDocuments.push(
            await documentApiClient.updateDocumentMetadata({
              documentId: initialDocumentMetadata._id!,
              metadata: mappedDocument,
              revisionCreatedBecause: showExtendedSaveScreen ? revisionCreatedBecause.trim() : ''
            })
          );
          break;
        default:
          throw new Error(`Invalid document metadata modal mode: '${mode}'`);
      }

      onSave(savedDocuments, actualTemplateDocumentId);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  const isDocInPublicContext =
    !documentRoomId
    && cloningStrategy !== CLONING_STRATEGY.crossCloneIntoRoom
    && hasPublicContextPermissions
    && !!publicContext;
  const isDocInRoomContext = !!documentRoomId && !!roomContext;
  const showDraftInput =
    isDocInRoomContext && allowDraftInRoomContext && cloningStrategy !== CLONING_STRATEGY.crossCloneIntoRoom;
  const internalCdnResourcesCount = (initialDocumentMetadata.cdnResources || []).filter((url: string) =>
    isRoomMediaSourceType({ url, cdnRootUrl: clientConfig.cdnRootUrl })
  ).length;

  return (
    <Modal
      title={getDialogTitle(mode, t)}
      className={modalClassName}
      open={isOpen}
      maskClosable={false}
      onCancel={handleModalCancelClick}
      footer={[
        !!showExtendedSaveScreen && (
          <Button variant="outline" key="back" onClick={handleModalBackClick}>
            {t('common:back')}
          </Button>
        ),
        !showExtendedSaveScreen && (
          <Button variant="outline" key="cancel" onClick={handleModalCancelClick}>
            {t('common:cancel')}
          </Button>
        ),
        !!canSaveThroughExtendedSaveScreen && !showExtendedSaveScreen ? (
          <ButtonGroup key="save">
            <Button onClick={handleModalSaveClick} disabled={isSaving}>
              {isSaving ? <IconLoader2 spin /> : null}
              {getDialogOkButtonText(mode, t)}
            </Button>
            <Tooltip title={t('extendedSaveTooltip')}>
              <Button onClick={handleModalExtendedSaveClick} size="icon">
                <IconSettings />
              </Button>
            </Tooltip>
          </ButtonGroup>
        ) : (
          <Button key="save" onClick={handleModalSaveClick} disabled={isSaving}>
            {isSaving ? <IconLoader2 spin /> : null}
            {getDialogOkButtonText(mode, t)}
          </Button>
        )
      ]}
    >
      {mode === DOCUMENT_METADATA_MODAL_MODE.publish && (
        <div className="rounded-md border border-(--oma-banner-yellow) bg-[#fbf2d0] p-content text-(length:--oma-font-size-sm)">
          <Markdown>{t('publishingInfoMarkdown')}</Markdown>
          {!!internalCdnResourcesCount && (
            <div className="mt-[15px] grid grid-flow-col [justify-content:start] gap-[15px]">
              <WarningIcon className="text-warning-dark" />
              <div>{t('publishingInfoWarning', { count: internalCdnResourcesCount })}</div>
            </div>
          )}
        </div>
      )}
      <Form layout="vertical" onSubmit={handleFinish} className={modalBodyClassName}>
        <div className={classNames({ hidden: !!showExtendedSaveScreen })}>
          {!!canSelectCloningStrategy && (
            <FormItem label={t('cloningStrategy')}>
              <Select
                value={cloningStrategy}
                options={cloningOptions.strategyOptions}
                onChange={handleCloningStrategyChange}
              />
            </FormItem>
          )}
          {mode === DOCUMENT_METADATA_MODAL_MODE.clone && cloningStrategy === CLONING_STRATEGY.crossCloneIntoRoom && (
            <FormItem label={t('common:room')} {...getFormItemValidationProps(validationState.cloningTargetRoomId)}>
              <Select
                value={cloningTargetRoomId}
                loading={isLoadingRooms}
                onChange={handleCloningTargetRoomIdChange}
                options={cloningOptions.roomOptions}
                notFoundContent={<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('noAvailableRooms')} />}
              />
            </FormItem>
          )}
          <FormItem label={t('common:title')} {...getFormItemValidationProps(validationState.title)}>
            <Input value={title} onChange={handleTitleChange} />
          </FormItem>
          <FormItem
            {...getFormItemValidationProps(validationState.shortDescription)}
            label={
              <Info tooltip={t('common:shortDescriptionInfo')} iconAfterContent>
                {t('common:shortDescription')}
              </Info>
            }
          >
            <NeverScrollingTextArea
              value={shortDescription}
              maxLength={maxDocumentShortDescriptionLength}
              onChange={handleShortDescriptionChange}
            />
          </FormItem>
          <FormItem label={t('common:language')}>
            <LanguageSelect value={language} onChange={handleLanguageChange} />
          </FormItem>
          <FormItem
            {...getFormItemValidationProps(validationState.slug)}
            label={
              <Info tooltip={t('common:slugInfo')} iconAfterContent>
                {t('common:slug')}
              </Info>
            }
          >
            <Input value={slug} onChange={handleSlugChange} />
          </FormItem>
          <FormItem
            {...getFormItemValidationProps(validationState.tags)}
            label={
              <Info tooltip={t('tagsInfo')} iconAfterContent>
                {t('common:tags')}
              </Info>
            }
          >
            <TagSelect
              value={tags}
              placeholder={t('common:tagsPlaceholder')}
              initialValue={initialDocumentMetadata.tags || []}
              onChange={value => setTags(value as string[])}
              onSuggestionsNeeded={handleTagSuggestionsNeeded}
            />
          </FormItem>
          {!!canCreateSequence && (
            <FormItem>
              <Checkbox checked={generateSequence} onChange={handleGenerateSequenceChange}>
                <Info tooltip={t('sequenceInfo')} iconAfterContent>
                  <span className="text-foreground">{t('generateSequence')}</span>
                </Info>
              </Checkbox>
            </FormItem>
          )}
          {!!canCreateSequence && !!generateSequence && (
            <FormItem label={t('sequenceCount')}>
              <InputNumber
                value={sequenceCount}
                onChange={handleSequenceCountChange}
                className="DocumentMetadataModal-sequenceInput"
                min={2}
                max={100}
              />
            </FormItem>
          )}
          {!!canUseTemplateDocument && (
            <FormItem
              label={
                <Info tooltip={t('contentInfo')} iconAfterContent>
                  {t('content')}
                </Info>
              }
            >
              <RadioGroup
                value={useTemplateDocument}
                disabled={!!generateSequence}
                onChange={handleUseTemplateDocumentChange}
              >
                <RadioButton value={false}>{t('contentEmpty')}</RadioButton>
                <RadioButton value={Boolean('true')}>{t('contentFromTemplate')}</RadioButton>
              </RadioGroup>
            </FormItem>
          )}
          {!!isDocInPublicContext && (
            <Collapse
              items={[
                {
                  key: 'extendedSettingsHeader',
                  label: t('extendedSettingsHeader'),
                  children: (
                    <Fragment>
                      {!!publicContextPermissions.canManageAssignedEditors && (
                        <FormItem
                          label={
                            <Info tooltip={t('allowedEditorsInfo')} iconAfterContent>
                              {t('allowedEditors')}
                            </Info>
                          }
                        >
                          <UserSelect
                            value={publicContext!.allowedEditors}
                            onChange={handleAllowedEditorsChange}
                            onSuggestionsNeeded={handleUserSuggestionsNeeded}
                          />
                        </FormItem>
                      )}
                      {(!!publicContextPermissions.canManageProtectedContent
                        || !!publicContextPermissions.canProtectOwnDocWhenCreating) && (
                        <FormItem>
                          <Checkbox
                            checked={publicContext!.protected}
                            onChange={handleProtectedChange}
                            disabled={
                              !publicContextPermissions.canManageProtectedContent
                              && mode === DOCUMENT_METADATA_MODAL_MODE.update
                            }
                          >
                            <Info tooltip={t('protectedInfo')} iconAfterContent>
                              <span className="text-foreground">{t('common:protected')}</span>
                            </Info>
                          </Checkbox>
                        </FormItem>
                      )}
                      {!!publicContextPermissions.canManagePublicContent && (
                        <Fragment>
                          <FormItem>
                            <Checkbox checked={publicContext!.archived} onChange={handleArchivedChange}>
                              <Info tooltip={t('archivedInfo')} iconAfterContent>
                                <span className="text-foreground">{t('common:archived')}</span>
                              </Info>
                            </Checkbox>
                          </FormItem>
                          {!!publicContext!.archived && (
                            <FormItem
                              label={
                                <Info tooltip={t('archiveRedirectionInfo')} iconAfterContent>
                                  {t('archiveRedirectionLabel')}
                                </Info>
                              }
                            >
                              <DocumentSelector
                                documentId={publicContext!.archiveRedirectionDocumentId}
                                onChange={handleArchiveRedirectionDocumentIdChange}
                              />
                            </FormItem>
                          )}
                          <FormItem>
                            <Checkbox checked={publicContext!.verified} onChange={handleVerifiedChange}>
                              <Info tooltip={t('verifiedInfo')} iconAfterContent>
                                <span className="text-foreground">{t('verified')}</span>
                              </Info>
                            </Checkbox>
                          </FormItem>
                          <FormItem
                            label={
                              <Info tooltip={t('reviewInfo')} iconAfterContent>
                                {t('review')}
                              </Info>
                            }
                          >
                            <NeverScrollingTextArea value={publicContext!.review!} onChange={handleReviewChange} />
                          </FormItem>
                        </Fragment>
                      )}
                    </Fragment>
                  )
                }
              ]}
            />
          )}
          {!!isDocInRoomContext && (
            <Fragment>
              {!!showDraftInput && (
                <FormItem>
                  <Checkbox checked={roomContext!.draft} onChange={handleDraftChange}>
                    <Info tooltip={t('draftInfo')} iconAfterContent>
                      {' '}
                      <span className="text-foreground">{t('draft')}</span>
                    </Info>
                  </Checkbox>
                </FormItem>
              )}
              <FormItem>
                <Checkbox checked={roomContext!.inputSubmittingDisabled} onChange={handleInputSubmittingDisabledChange}>
                  <Info tooltip={t('inputSubmittingDisabledInfo')} iconAfterContent>
                    <span className="text-foreground">{t('inputSubmittingDisabled')}</span>
                  </Info>
                </Checkbox>
              </FormItem>
            </Fragment>
          )}
        </div>

        <div className={classNames({ hidden: !showExtendedSaveScreen })}>
          <FormItem label={t('common:documentRevisionCreatedBecauseLabel')}>
            <NeverScrollingTextArea
              value={revisionCreatedBecause}
              maxLength={maxDocumentRevisionCreatedBecauseLength}
              onChange={handleRevisionCreatedBecauseChange}
            />
          </FormItem>
        </div>
      </Form>
    </Modal>
  );
}

export default DocumentMetadataModal;

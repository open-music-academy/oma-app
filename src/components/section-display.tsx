import type { MouseEvent } from 'react';
import type RegisteredPlugin from '../plugins/registered-plugin.ts';
import type { DraggableProvidedDragHandleProps } from '@hello-pangea/dnd';
import type { ClientDocumentSection, ClientSectionInput } from '../ui/client-types.ts';
import type { SectionContext, SectionInputFileChanges } from '../plugins/plugin-types.ts';
import classNames from 'classnames';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from './locale-context.tsx';
import LoadingSection from './loading-section.tsx';
import PluginHelpDialog from './plugin-help-dialog.tsx';
import { useStableCallback } from '../ui/hooks.ts';
import HelpIcon from './icons/general/help-icon.tsx';
import EditIcon from './icons/general/edit-icon.tsx';
import { useService } from './container-context.ts';
import { useSettings } from './settings-context.ts';
import DeleteIcon from './icons/general/delete-icon.tsx';
import MoveUpIcon from './icons/general/move-up-icon.tsx';
import PreviewIcon from './icons/general/preview-icon.tsx';
import PluginRegistry from '../plugins/plugin-registry.ts';
import MoveDownIcon from './icons/general/move-down-icon.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import DuplicateIcon from './icons/general/duplicate-icon.tsx';
import { memoAndTransformProps } from '../ui/react-helper.tsx';
import HardDeleteIcon from './icons/general/hard-delete-icon.tsx';
import EmptyState, { EMPTY_STATE_STATUS } from './empty-state.tsx';
import CopyToClipboardIcon from './icons/general/copy-to-clipboard-icon.tsx';
import { getSectionElementDataAttributes } from '../utils/document-utils.ts';
import DocumentInputSectionComments from './document-input-section-comments.tsx';
import { IconCheck, IconCircleXFilled, IconX } from './icons/icons.tsx';
import { actionButtonClassName, dangerActionButtonClassName } from './utility-classes.ts';

const BORDER_DISPLAY = {
  permanent: 'permanent',
  hoverable: 'hoverable',
  none: 'none'
};

// A white circle with a shadow, darker when hovered
const OVERLAY_BUTTON_CLASSES =
  'mx-[7px] my-0 block size-10 rounded-[50%] bg-white [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)] hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)]';

// The border of each display mode; the left border of a section that allows input only shows without a border display
function getSectionBorderClasses({
  borderDisplay,
  allowsInput,
  isDragged,
  isOtherSectionDragged
}: {
  borderDisplay: string;
  allowsInput: boolean;
  isDragged: boolean;
  isOtherSectionDragged: boolean;
}) {
  switch (borderDisplay) {
    case BORDER_DISPLAY.permanent:
      return classNames(
        'rounded-md pt-[60px] hovered:[border:1px_solid_var(--oma-border-dark)]',
        isDragged ? '[border:1px_solid_var(--oma-border-dark)]' : '[border:1px_dotted_var(--oma-border-dark)]',
        isOtherSectionDragged && 'opacity-60'
      );
    case BORDER_DISPLAY.hoverable:
      return 'rounded-md pt-[60px] [border:1px_dotted_transparent] first-of-type:mt-content hovered:[border:1px_solid_var(--oma-border-dark)]';
    default:
      return allowsInput
        ? 'rounded-[15px] [border-color:transparent_transparent_transparent_var(--oma-secondary-dark)] [border-style:dotted_dotted_dotted_solid] [border-width:1px_1px_1px_3px]'
        : 'rounded-md [border:1px_dotted_transparent]';
  }
}

const createComponents = (registeredPlugin: RegisteredPlugin | undefined) => ({
  editorComponent: registeredPlugin?.editorComponent || null,
  displayComponent: registeredPlugin?.displayComponent || null
});

type SectionDisplayProps = {
  documentInputId?: string | null;
  sectionInput?: ClientSectionInput | null;
  section: ClientDocumentSection;
  context: SectionContext;
  canEdit: boolean;
  canHardDelete: boolean;
  canModifyInput: boolean;
  canCopyToClipboard: boolean;
  // Empty while the sections can't be dragged
  dragHandleProps: Partial<DraggableProvidedDragHandleProps> | null;
  isDragged: boolean;
  isEditing: boolean;
  isOtherSectionDragged: boolean;
  isPending: boolean;
  onPendingSectionApply: () => void;
  onPendingSectionDiscard: () => void;
  onSectionContentChange: (content: Record<string, unknown>) => void;
  onSectionInputChange: (data: unknown, fileChanges?: SectionInputFileChanges) => void;
  onSectionCopyToClipboard: () => void;
  onSectionDelete: () => void;
  onSectionDuplicate: () => void;
  onSectionEditEnter: () => void;
  onSectionEditLeave: () => void;
  onSectionHardDelete: () => void;
  onSectionMoveDown: () => void;
  onSectionMoveUp: () => void;
};

function SectionDisplay({
  documentInputId = null,
  sectionInput = null,
  section,
  context,
  canEdit,
  canHardDelete,
  canModifyInput,
  canCopyToClipboard,
  dragHandleProps,
  isDragged,
  isEditing,
  isOtherSectionDragged,
  isPending,
  onPendingSectionApply,
  onPendingSectionDiscard,
  onSectionDuplicate,
  onSectionDelete,
  onSectionEditEnter,
  onSectionEditLeave,
  onSectionMoveUp,
  onSectionMoveDown,
  onSectionInputChange,
  onSectionContentChange,
  onSectionCopyToClipboard,
  onSectionHardDelete
}: SectionDisplayProps) {
  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const { t } = useTranslation('sectionDisplay');
  const pluginRegistry = useService(PluginRegistry);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const registeredPlugin = pluginRegistry.getRegisteredPlugin(section.type);
  const [components, setComponents] = useState(createComponents(registeredPlugin));

  useEffect(() => {
    setComponents(createComponents(registeredPlugin));
  }, [registeredPlugin]);

  useEffect(() => {
    if (!registeredPlugin) {
      return;
    }

    if (isEditing && !components.editorComponent) {
      registeredPlugin.ensureEditorComponentIsLoaded().then(() => setComponents(createComponents(registeredPlugin)));
    }

    if (!isEditing && !components.displayComponent) {
      registeredPlugin.ensureDisplayComponentIsLoaded().then(() => setComponents(createComponents(registeredPlugin)));
    }
  }, [registeredPlugin, components, isEditing]);

  const macOSKeyMappings: Record<string, string> = { ctrl: 'cmd', alt: 'opt' };

  const composeShortcutText = (parts: string[]) => parts.map(part => t(`common:${part}`)).join(' + ');

  const renderActionTooltip = (action: string, shortcutParts: string[] = []) => {
    const macOSShortcutParts = shortcutParts.map(part => macOSKeyMappings[part] || part);
    return (
      <div className="flex flex-col">
        <div>{t(`common:${action}`)}</div>
        {!!shortcutParts.length && (
          <div className="mt-[5px] text-(length:--oma-font-size-sm)">
            <div>Windows: {composeShortcutText(shortcutParts)}</div>
            <div>Mac: {composeShortcutText(macOSShortcutParts)}</div>
          </div>
        )}
      </div>
    );
  };

  const toolbarActions = [
    {
      type: 'edit',
      tooltip: renderActionTooltip('edit', ['alt', 'click']),
      icon: <EditIcon key="edit" />,
      handleAction: () => onSectionEditEnter(),
      isVisible: canEdit && !isEditing,
      isEnabled: !isEditing && !!section.content,
      isDangerous: false
    },
    {
      type: 'preview',
      tooltip: renderActionTooltip('preview', ['alt', 'click']),
      icon: <PreviewIcon key="preview" />,
      handleAction: () => onSectionEditLeave(),
      isVisible: canEdit && isEditing,
      isEnabled: isEditing,
      isDangerous: false
    },
    {
      type: 'duplicate',
      tooltip: renderActionTooltip('duplicate', ['shift', 'alt', 'click']),
      icon: <DuplicateIcon key="duplicate" />,
      handleAction: () => onSectionDuplicate(),
      isVisible: canEdit,
      isEnabled: true,
      isDangerous: false
    },
    {
      type: 'copyToClipboard',
      tooltip: renderActionTooltip('copyToClipboard'),
      icon: <CopyToClipboardIcon key="copyToClipboard" />,
      handleAction: () => onSectionCopyToClipboard(),
      isVisible: canCopyToClipboard,
      isEnabled: !!section.content,
      isDangerous: false
    },
    {
      type: 'delete',
      tooltip: renderActionTooltip('delete'),
      icon: <DeleteIcon key="delete" />,
      handleAction: () => onSectionDelete(),
      isVisible: canEdit,
      isEnabled: true,
      isDangerous: true
    },
    {
      type: 'hardDelete',
      tooltip: renderActionTooltip('hardDelete'),
      icon: <HardDeleteIcon key="hardDelete" />,
      handleAction: () => onSectionHardDelete(),
      isVisible: canHardDelete,
      isEnabled: !!section.content,
      isDangerous: true
    },
    {
      type: 'moveUp',
      tooltip: null,
      icon: <MoveUpIcon key="moveUp" />,
      handleAction: () => onSectionMoveUp(),
      isVisible: canEdit,
      isEnabled: true,
      isDangerous: false
    },
    {
      type: 'moveDown',
      tooltip: null,
      icon: <MoveDownIcon key="moveDown" />,
      handleAction: () => onSectionMoveDown(),
      isVisible: canEdit,
      isEnabled: true,
      isDangerous: false
    },
    {
      type: 'openHelp',
      tooltip: renderActionTooltip('openHelp'),
      icon: <HelpIcon key="openHelp" />,
      handleAction: () => setIsHelpModalOpen(true),
      isVisible: canEdit && !!settings.pluginsHelpLanguages?.[section.type]?.includes(uiLanguage),
      isEnabled: true,
      isDangerous: false
    }
  ].filter(action => action.isVisible);

  const renderNotSupportedSection = () => {
    return (
      <EmptyState
        title={t('notSupportedSectionEmptyStateTitle')}
        subtitle={t('notSupportedSectionEmptyStateSubtitle')}
        status={EMPTY_STATE_STATUS.error}
      />
    );
  };

  const renderDisplayComponent = () => {
    if (!section.content) {
      return (
        <EmptyState
          icon={<IconCircleXFilled />}
          title={t('deletedSectionEmptyStateTitle')}
          subtitle={section.deletedBecause}
          status={EMPTY_STATE_STATUS.error}
        />
      );
    }

    if (!registeredPlugin) {
      return renderNotSupportedSection();
    }

    const DisplayComponent = components.displayComponent;
    if (!DisplayComponent) {
      return <LoadingSection />;
    }

    return (
      <Fragment>
        <DisplayComponent
          context={context}
          input={sectionInput!}
          content={section.content}
          canModifyInput={canModifyInput}
          onInputChanged={onSectionInputChange}
        />
        {!!registeredPlugin.info.allowsInput && !!documentInputId && (
          <DocumentInputSectionComments
            documentInputId={documentInputId}
            sectionKey={section.key}
            initialComments={sectionInput!.comments}
          />
        )}
      </Fragment>
    );
  };

  const handleContentChange = (content: Record<string, unknown>) => {
    onSectionContentChange(content);
  };

  const renderEditorComponent = () => {
    if (!section.content) {
      throw new Error('Cannot edit a deleted section');
    }

    if (!registeredPlugin) {
      return renderNotSupportedSection();
    }

    const EditorComponent = components.editorComponent;
    if (!EditorComponent) {
      return <LoadingSection />;
    }

    return <EditorComponent context={context} content={section.content} onContentChanged={handleContentChange} />;
  };

  const renderToolbarAction = (action: (typeof toolbarActions)[number]) => {
    const button = (
      <Button
        variant="ghost"
        size="icon-sm"
        key={action.type}
        disabled={!action.isEnabled}
        className={action.isEnabled && action.isDangerous ? dangerActionButtonClassName : actionButtonClassName}
        onClick={action.handleAction}
      >
        {action.icon}
      </Button>
    );

    return action.isEnabled ? (
      <Tooltip key={action.type} title={action.tooltip} placement="topRight">
        {button}
      </Tooltip>
    ) : (
      button
    );
  };

  const renderSectionType = () => {
    return registeredPlugin?.info.getDisplayName(t) || `${t('common:unknown')} (${section.type})`;
  };

  const renderSectionRevision = () => {
    if (!section.revision) {
      return null;
    }
    return (
      <span className="text-(length:--oma-font-size-sm) text-foreground-secondary phone:hidden">{`${t('common:version')}: ${section.revision}`}</span>
    );
  };

  const handleSectionClick = (event: MouseEvent) => {
    if (canEdit && event.altKey) {
      if (event.shiftKey) {
        onSectionDuplicate();
      } else if (section.content) {
        if (isEditing) {
          onSectionEditLeave();
        } else {
          onSectionEditEnter();
        }
      }
    }
  };

  let borderDisplay;
  if (canEdit) {
    borderDisplay = BORDER_DISPLAY.permanent;
  } else if (toolbarActions.length) {
    borderDisplay = BORDER_DISPLAY.hoverable;
  } else {
    borderDisplay = BORDER_DISPLAY.none;
  }

  const allowsInput = !!registeredPlugin?.info.allowsInput;
  const sectionClasses = classNames(
    'SectionDisplay relative min-h-[50px] bg-white p-content',
    {
      'SectionDisplay--hoverable [&:hover_.SectionDisplay-toolbar]:flex': borderDisplay === BORDER_DISPLAY.hoverable,
      'has-data-no-input:rounded-none! has-data-no-input:[border-left:none]!': allowsInput
    },
    getSectionBorderClasses({ borderDisplay, allowsInput, isDragged, isOtherSectionDragged })
  );

  const sectionToolbarClasses = classNames(
    'SectionDisplay-toolbar absolute top-0 left-0 w-full justify-between rounded-t-md p-[calc(var(--oma-content-padding)/2)]',
    borderDisplay === BORDER_DISPLAY.hoverable ? 'hidden' : 'flex',
    isEditing ? 'is-editing bg-secondary-light' : 'bg-background-base'
  );

  return (
    <section className={sectionClasses} {...getSectionElementDataAttributes(section)} onClick={handleSectionClick}>
      {isEditing ? renderEditorComponent() : renderDisplayComponent()}

      {borderDisplay !== BORDER_DISPLAY.none && (
        <div className={sectionToolbarClasses}>
          <div className="flex-[1_1_100%]" {...dragHandleProps}>
            {renderSectionType()}
            {!!section.revision && (
              <span className="px-[3px] text-(length:--oma-font-size-sm) text-foreground-secondary phone:hidden">
                |
              </span>
            )}
            {renderSectionRevision()}
          </div>
          <div className="SectionDisplay-toolbarButtons grid grid-flow-col gap-[3px]">
            {toolbarActions.map(renderToolbarAction)}
          </div>
        </div>
      )}

      {!!isPending && (
        <Fragment>
          <div className="absolute inset-0 z-(--oma-z-overlay) flex items-center justify-center rounded-md bg-background-base opacity-70" />
          <div className="absolute inset-0 z-(--oma-z-overlay) flex items-center justify-center rounded-md bg-transparent opacity-100">
            <Tooltip title={t('common:apply')}>
              <Button
                aria-label="Apply"
                variant="link"
                onClick={onPendingSectionApply}
                className={`${OVERLAY_BUTTON_CLASSES} text-success`}
              >
                <div className="flex justify-center text-center text-[140%] leading-[70%]">
                  <IconCheck />
                </div>
              </Button>
            </Tooltip>
            <Tooltip title={t('common:discard')}>
              <Button
                aria-label="Discard"
                variant="link"
                onClick={onPendingSectionDiscard}
                className={`${OVERLAY_BUTTON_CLASSES} text-destructive`}
              >
                <div className="flex justify-center text-center text-[140%] leading-[70%]">
                  <IconX />
                </div>
              </Button>
            </Tooltip>
          </div>
        </Fragment>
      )}

      <PluginHelpDialog pluginType={section.type} isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />
    </section>
  );
}

export default memoAndTransformProps(
  SectionDisplay,
  ({
    onPendingSectionApply,
    onPendingSectionDiscard,
    onSectionDuplicate,
    onSectionDelete,
    onSectionEditEnter,
    onSectionEditLeave,
    onSectionMoveUp,
    onSectionMoveDown,
    onSectionContentChange,
    onSectionInputChange,
    onSectionCopyToClipboard,
    onSectionHardDelete,
    ...rest
  }) => ({
    onPendingSectionApply: useStableCallback(onPendingSectionApply),
    onPendingSectionDiscard: useStableCallback(onPendingSectionDiscard),
    onSectionDuplicate: useStableCallback(onSectionDuplicate),
    onSectionDelete: useStableCallback(onSectionDelete),
    onSectionEditEnter: useStableCallback(onSectionEditEnter),
    onSectionEditLeave: useStableCallback(onSectionEditLeave),
    onSectionMoveUp: useStableCallback(onSectionMoveUp),
    onSectionMoveDown: useStableCallback(onSectionMoveDown),
    onSectionContentChange: useStableCallback(onSectionContentChange),
    onSectionInputChange: useStableCallback(onSectionInputChange),
    onSectionCopyToClipboard: useStableCallback(onSectionCopyToClipboard),
    onSectionHardDelete: useStableCallback(onSectionHardDelete),
    ...rest
  })
);

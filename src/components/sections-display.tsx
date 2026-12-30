import type { ComponentProps } from 'react';
import type { DragAndDropItemState } from './drag-and-drop-container.tsx';
import type { SectionInputFileChanges } from '../plugins/plugin-types.ts';
import type { ClientDocumentInput, ClientDocumentSection } from '../ui/client-types.ts';
import { Button } from './ui/button.tsx';
import classNames from 'classnames';
import EmptyState from './empty-state.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from './icons/icons.tsx';
import SectionDisplay from './section-display.tsx';
import IconFile from './icons/general/file-icon.tsx';
import PluginSelectorDialog from './plugin-selector-dialog.tsx';
import DragAndDropContainer from './lazy-drag-and-drop-container.tsx';
import React, { Fragment, memo, useId, useRef, useState } from 'react';
import { noop } from '../utils/noop.ts';

const SECTION_PREVIEW_CONTEXT = { isPreview: true };
const SECTION_NON_PREVIEW_CONTEXT = { isPreview: false };

const DEFAULT_SECTIONS_DISPLAY_EDITED_SECTION_KEYS: string[] = [];
const DEFAULT_SECTIONS_DISPLAY_PENDING_SECTION_KEYS: string[] = [];

type SectionDragState = Pick<ComponentProps<typeof SectionDisplay>, 'dragHandleProps' | 'isDragged'> & {
  isOtherDragged: boolean;
};

type SectionsDisplayProps = {
  canEdit?: boolean;
  canModifyInputs?: boolean;
  canHardDelete?: boolean;
  canCopyToClipboard?: boolean;
  editedSectionKeys?: string[];
  onPendingSectionApply?: (index: number) => void;
  onPendingSectionDiscard?: (index: number) => void;
  onSectionContentChange?: (index: number, content: Record<string, unknown>) => void;
  onSectionInputChange?: (sectionKey: string, data: unknown, fileChanges?: SectionInputFileChanges) => void;
  onSectionCopyToClipboard?: (index: number) => void;
  onSectionDelete?: (index: number) => void;
  onSectionDuplicate?: (index: number) => void;
  onSectionEditEnter?: (index: number) => void;
  onSectionEditLeave?: (index: number) => void;
  onSectionHardDelete?: (index: number) => void;
  onSectionInsert?: (pluginType: string, index: number) => void;
  onSectionMove?: (fromIndex: number, toIndex: number) => void;
  // Returns whether a section was pasted
  onSectionPasteFromClipboard?: (index: number) => void | Promise<boolean>;
  pendingSectionKeys?: string[];
  sections: ClientDocumentSection[];
  documentInput?: (Pick<ClientDocumentInput, 'sections'> & { _id?: string }) | null;
};

function SectionsDisplay({
  sections,
  documentInput = null,
  pendingSectionKeys = DEFAULT_SECTIONS_DISPLAY_PENDING_SECTION_KEYS,
  canEdit = false,
  canModifyInputs = false,
  canHardDelete = false,
  canCopyToClipboard = false,
  editedSectionKeys = DEFAULT_SECTIONS_DISPLAY_EDITED_SECTION_KEYS,
  onPendingSectionApply = noop,
  onPendingSectionDiscard = noop,
  onSectionMove = noop,
  onSectionInsert = noop,
  onSectionDuplicate = noop,
  onSectionDelete = noop,
  onSectionEditEnter = noop,
  onSectionEditLeave = noop,
  onSectionContentChange = noop,
  onSectionInputChange = noop,
  onSectionCopyToClipboard = noop,
  onSectionPasteFromClipboard = noop,
  onSectionHardDelete = noop
}: SectionsDisplayProps) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('sectionsDisplay');
  const [currentNewSectionIndex, setCurrentNewSectionIndex] = useState(-1);

  const handleSectionMove = (fromIndex: number, toIndex: number) => {
    onSectionMove(fromIndex, toIndex);
  };

  const handleNewSectionClick = (insertIndex: number) => {
    setCurrentNewSectionIndex(insertIndex);
  };

  const handlePluginSelectorDialogSelect = (pluginType: string) => {
    onSectionInsert(pluginType, currentNewSectionIndex);
    setCurrentNewSectionIndex(-1);
  };

  const handlePluginSelectorDialogCancel = () => {
    setCurrentNewSectionIndex(-1);
  };

  const handlePasteFromClipboard = async () => {
    const success = await onSectionPasteFromClipboard(currentNewSectionIndex);
    if (success) {
      setCurrentNewSectionIndex(-1);
    }
  };

  const renderSection = ({
    section,
    index,
    dragHandleProps = {},
    isDragged = false,
    isOtherDragged = false
  }: { section: ClientDocumentSection; index: number } & Partial<SectionDragState>) => {
    const isEditing = editedSectionKeys.includes(section.key);
    return (
      <SectionDisplay
        key={section.key}
        context={canEdit && !isEditing ? SECTION_PREVIEW_CONTEXT : SECTION_NON_PREVIEW_CONTEXT}
        section={section}
        documentInputId={documentInput?._id}
        sectionInput={documentInput?.sections![section.key] ?? null}
        canEdit={canEdit}
        canHardDelete={canHardDelete}
        canModifyInput={canModifyInputs}
        canCopyToClipboard={canCopyToClipboard}
        dragHandleProps={dragHandleProps}
        isDragged={isDragged}
        isEditing={isEditing}
        isOtherSectionDragged={isOtherDragged}
        isPending={pendingSectionKeys.includes(section.key)}
        onPendingSectionApply={() => onPendingSectionApply(index)}
        onPendingSectionDiscard={() => onPendingSectionDiscard(index)}
        onSectionCopyToClipboard={() => onSectionCopyToClipboard(index)}
        onSectionDelete={() => onSectionDelete(index)}
        onSectionDuplicate={() => onSectionDuplicate(index)}
        onSectionEditEnter={() => onSectionEditEnter(index)}
        onSectionEditLeave={() => onSectionEditLeave(index)}
        onSectionMoveUp={() => handleSectionMove(index, index - 1)}
        onSectionMoveDown={() => handleSectionMove(index, index + 1)}
        onSectionContentChange={newContent => onSectionContentChange(index, newContent)}
        onSectionInputChange={(newData, fileOperations) => onSectionInputChange(section.key, newData, fileOperations)}
        onSectionHardDelete={() => onSectionHardDelete(index)}
      />
    );
  };

  const renderSectionDivider = ({ insertIndex, isDragged }: { insertIndex: number; isDragged: boolean }) => {
    return (
      <div className={classNames('flex justify-center p-5', { invisible: isDragged })}>
        <Button
          aria-label="Insert section"
          className="flex h-[21px] w-[21px] min-w-[unset] items-center justify-center rounded-full text-(length:--oma-font-size-sm) leading-[1.5714] [transition:none]"
          onClick={() => handleNewSectionClick(insertIndex)}
          size="icon"
        >
          <IconPlus />
        </Button>
      </div>
    );
  };

  if (!canEdit) {
    return sections.map((section, index) => renderSection({ section, index }));
  }

  const dragAndDropItems = sections.map((section, index) => ({
    key: section.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }: DragAndDropItemState) => {
      return (
        <Fragment>
          {renderSection({ section, index, dragHandleProps, isDragged, isOtherDragged })}
          {renderSectionDivider({ insertIndex: index + 1, isDragged })}
        </Fragment>
      );
    }
  }));

  const showEmptyState = !!canEdit && !sections.length && !pendingSectionKeys.length;

  return (
    <Fragment>
      {!!showEmptyState && (
        <EmptyState
          icon={<IconFile />}
          title={t('emptyStateTitle')}
          subtitle={t('emptyStateSubtitle')}
          button={{
            icon: <IconPlus />,
            text: t('emptyStateButton'),
            onClick: () => handleNewSectionClick(0)
          }}
        />
      )}
      {!showEmptyState && (
        <Fragment>
          {renderSectionDivider({ insertIndex: 0, isDragged: false })}
          <DragAndDropContainer
            droppableId={droppableIdRef.current}
            items={dragAndDropItems}
            onItemMove={handleSectionMove}
          />
        </Fragment>
      )}

      <PluginSelectorDialog
        isOpen={currentNewSectionIndex > -1}
        onSelect={handlePluginSelectorDialogSelect}
        onCancel={handlePluginSelectorDialogCancel}
        onPasteFromClipboard={handlePasteFromClipboard}
      />
    </Fragment>
  );
}

export default memo(SectionsDisplay);

import PropTypes from 'prop-types';
import classNames from 'classnames';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { FILE_UPLOAD_STATUS } from './constants.js';
import IconFile from '../../icons/general/file-icon.jsx';
import EditIcon from '../../icons/general/edit-icon.jsx';
import { mediaLibraryItemShape } from '../../../ui/default-prop-types.js';
import { IconCheck, IconX, IconLoader2 } from '../../icons/icons.tsx';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.jsx';
import MediaLibraryMetadataDisplay from '../media-library/media-library-metadata-display.jsx';
import ActionButton, { ACTION_BUTTON_INTENT, ActionButtonGroup } from '../../action-button.jsx';
import { noop } from '../../../utils/noop.ts';

function FilesUploadViewer({
  items,
  compact = false,
  canEdit,
  showInvalidItems,
  previewedItemIndex,
  onEditItemClick = noop,
  onItemClick
}) {
  const { t } = useTranslation('filesUploadViewer');
  const editableFileStatuses = [FILE_UPLOAD_STATUS.pristine, FILE_UPLOAD_STATUS.processed];
  const preUploadStatuses = [
    FILE_UPLOAD_STATUS.pristine,
    FILE_UPLOAD_STATUS.processed,
    FILE_UPLOAD_STATUS.failedValidation,
    FILE_UPLOAD_STATUS.uploading
  ];

  const handleItemEditClick = itemIndex => {
    onEditItemClick(itemIndex);
  };

  const handleItemClick = itemIndex => {
    onItemClick(itemIndex);
  };

  const renderItemName = (item, itemIndex) => {
    return (
      <div className="truncate hovered:cursor-pointer" onClick={() => handleItemClick(itemIndex)}>
        {item.file.name}
      </div>
    );
  };

  const canRenderItem = item => {
    return !!item && (!!showInvalidItems || item.status !== FILE_UPLOAD_STATUS.failedValidation);
  };

  const renderItem = (item, itemIndex) => {
    if (!canRenderItem(item)) {
      return null;
    }

    const canRenderEditButton = item.isEditable && preUploadStatuses.includes(item.status);
    const canUseEditButton = canEdit && editableFileStatuses.includes(item.status);

    return (
      <div className="FilesUploadViewer-item">
        <div
          className={classNames(
            'grid auto-cols-auto grid-flow-col grid-cols-[auto_1fr_auto] items-center gap-control-wide overflow-hidden p-[5px] [justify-content:start]',
            items.length > 1 && previewedItemIndex === itemIndex && 'bg-background-base'
          )}
        >
          {(item.status === FILE_UPLOAD_STATUS.pristine || item.status === FILE_UPLOAD_STATUS.processed) && (
            <IconFile className="FilesUploadViewer-itemIcon" />
          )}
          {item.status === FILE_UPLOAD_STATUS.uploading && (
            <IconLoader2 spin aria-label="Uploading" className="FilesUploadViewer-itemIcon" />
          )}
          {item.status === FILE_UPLOAD_STATUS.succeededUpload && (
            <IconCheck
              aria-label="Uploaded"
              className="FilesUploadViewer-itemIcon FilesUploadViewer-itemIcon--success"
            />
          )}
          {(item.status === FILE_UPLOAD_STATUS.failedValidation || item.status === FILE_UPLOAD_STATUS.failedUpload) && (
            <IconX aria-label="Failed" className="FilesUploadViewer-itemIcon FilesUploadViewer-itemIcon--error" />
          )}
          {renderItemName(item, itemIndex)}
          {!!canRenderEditButton && (
            <ActionButtonGroup>
              <ActionButton
                title={t('editImage')}
                icon={<EditIcon />}
                disabled={!canUseEditButton}
                intent={
                  item.status === FILE_UPLOAD_STATUS.processed
                    ? ACTION_BUTTON_INTENT.warning
                    : ACTION_BUTTON_INTENT.success
                }
                onClick={() => handleItemEditClick(itemIndex)}
              />
            </ActionButtonGroup>
          )}
        </div>
        {!!item.errorMessage && previewedItemIndex === itemIndex && (
          <div className="pl-[30px] text-(length:--oma-font-size-sm) text-destructive">{item.errorMessage}</div>
        )}
      </div>
    );
  };

  return (
    <div
      className={classNames(
        'FilesUploadViewer grid gap-[15px] overflow-auto',
        compact
          ? 'mx-auto my-0 h-auto max-w-[600px] grid-cols-none grid-rows-[auto]'
          : 'h-full grid-cols-[1fr_1fr] phone:grid-cols-none phone:grid-rows-[auto]'
      )}
    >
      <div
        className={classNames(
          'overflow-x-hidden overflow-y-auto rounded-md phone:overflow-visible phone:[border:none]',
          compact && 'max-h-[30vh] phone:max-h-none',
          compact && items.length === 1 ? '[background-color:unset] [border:none]' : 'border border-border bg-white'
        )}
      >
        {items.map((item, index) => (
          <div key={index.toString()}>{renderItem(item, index)}</div>
        ))}
      </div>
      <div className="grid items-center">
        {!!canRenderItem(items[previewedItemIndex]) && (
          <Fragment>
            <ResourcePreviewWithMetadata
              urlOrFile={items[previewedItemIndex].file}
              size={items[previewedItemIndex].file.size}
            />
            {!!items[previewedItemIndex].createdMediaLibraryItem && (
              <div className="mx-auto my-0 w-full max-w-[400px]">
                <MediaLibraryMetadataDisplay mediaLibraryItem={items[previewedItemIndex].createdMediaLibraryItem} />
              </div>
            )}
          </Fragment>
        )}
      </div>
    </div>
  );
}

FilesUploadViewer.propTypes = {
  compact: PropTypes.bool,
  previewedItemIndex: PropTypes.number.isRequired,
  canEdit: PropTypes.bool.isRequired,
  showInvalidItems: PropTypes.bool.isRequired,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      file: PropTypes.object.isRequired,
      status: PropTypes.oneOf(Object.values(FILE_UPLOAD_STATUS)).isRequired,
      isEditable: PropTypes.bool,
      errorMessage: PropTypes.string,
      createdMediaLibraryItem: mediaLibraryItemShape
    })
  ).isRequired,
  onEditItemClick: PropTypes.func,
  onItemClick: PropTypes.func.isRequired
};

export default FilesUploadViewer;

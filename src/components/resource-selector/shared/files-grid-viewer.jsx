import React from 'react';
import { Tooltip } from '../../tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import EmptyState from '../../empty-state.jsx';
import { useTranslation } from 'react-i18next';
import { IconSearch } from '../../icons/icons.tsx';
import EditIcon from '../../icons/general/edit-icon.jsx';
import DeleteIcon from '../../icons/general/delete-icon.jsx';
import { RESOURCE_TYPE } from '../../../domain/constants.js';
import PreviewIcon from '../../icons/general/preview-icon.jsx';
import { commonMediaFileShape } from '../../../ui/default-prop-types.js';
import { getResourceIconByUrl, getResourceType } from '../../../utils/resource-utils.js';
import ActionButton, { ActionButtonGroup, ACTION_BUTTON_INTENT } from '../../action-button.jsx';
import { noop } from '../../../utils/noop.ts';

function FilesGridViewer({
  files,
  searchTerm = null,
  selectedFileUrl = null,
  canDelete = false,
  canEdit = false,
  onDeleteFileClick = noop,
  onEditFileClick = noop,
  onFileClick = noop,
  onFileDoubleClick = noop,
  onPreviewFileClick = noop
}) {
  const { t } = useTranslation();

  const handleDeleteClick = (event, file) => {
    event.stopPropagation();
    onDeleteFileClick(file);
  };

  const handleEditClick = (event, file) => {
    event.stopPropagation();
    onEditFileClick(file);
  };

  const handlePreviewClick = (event, file) => {
    event.stopPropagation();
    onPreviewFileClick(file);
  };

  const renderFile = file => {
    let fileDisplay;
    if (getResourceType(file.url) === RESOURCE_TYPE.image) {
      fileDisplay = <img className="max-h-full max-w-full" src={file.url} />;
    } else {
      const Icon = getResourceIconByUrl({ url: file.url, filled: true });
      fileDisplay = <Icon />;
    }
    const isSelected = file.portableUrl === selectedFileUrl;
    const classes = classNames(
      'relative m-2.5 w-[80px] rounded-md p-[5px] hovered:rounded-md hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]',
      isSelected && 'bg-background-base'
    );
    const actionsClasses = classNames(
      'absolute top-[calc(var(--oma-control-height-sm)/-2)] right-[calc(var(--oma-control-height-sm)/-2)]',
      isSelected ? 'block' : 'hidden'
    );

    return (
      <div className={classes} key={file.portableUrl}>
        <Tooltip title={file.name} placement="bottom">
          <a
            className="FilesGridViewer-file block select-none truncate text-center"
            onClick={() => onFileClick(file)}
            onDoubleClick={() => onFileDoubleClick(file)}
          >
            <div className="mb-[5px] flex h-[60px] items-center justify-center text-[length:60px]">{fileDisplay}</div>
            <span className="select-none">{file.name}</span>
          </a>
        </Tooltip>
        <div className={actionsClasses} onClick={() => onFileClick(file)}>
          <ActionButtonGroup>
            <ActionButton
              title={t('common:preview')}
              icon={<PreviewIcon />}
              onClick={event => handlePreviewClick(event, file)}
              overlay
            />
            {!!canEdit && (
              <ActionButton
                title={t('common:edit')}
                icon={<EditIcon />}
                onClick={event => handleEditClick(event, file)}
                overlay
              />
            )}
            {!!canDelete && (
              <ActionButton
                title={t('common:delete')}
                icon={<DeleteIcon />}
                intent={ACTION_BUTTON_INTENT.error}
                onClick={event => handleDeleteClick(event, file)}
                overlay
              />
            )}
          </ActionButtonGroup>
        </div>
      </div>
    );
  };

  const showSearchResultEmptyState = !!searchTerm && !files.length;

  return (
    <div className="FilesGridViewer flex h-full flex-col [align-items:start] [justify-content:stretch]">
      {!!showSearchResultEmptyState && (
        <div className="m-auto flex items-center [justify-content:stretch]">
          <EmptyState
            icon={<IconSearch aria-label="search" />}
            title={t('common:searchResultEmptyStateTitle', { text: searchTerm })}
            subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
          />
        </div>
      )}
      <div className="flex flex-row flex-wrap justify-start p-[5px]">{files.map(renderFile)}</div>
    </div>
  );
}

FilesGridViewer.propTypes = {
  files: PropTypes.arrayOf(commonMediaFileShape).isRequired,
  searchTerm: PropTypes.string,
  selectedFileUrl: PropTypes.string,
  canEdit: PropTypes.bool,
  canDelete: PropTypes.bool,
  onDeleteFileClick: PropTypes.func,
  onEditFileClick: PropTypes.func,
  onFileClick: PropTypes.func,
  onFileDoubleClick: PropTypes.func,
  onPreviewFileClick: PropTypes.func
};

export default FilesGridViewer;

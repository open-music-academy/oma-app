import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { DataTable } from '../../data-table.tsx';
import { Tooltip } from '../../tooltip.tsx';
import prettyBytes from 'pretty-bytes';
import { useTranslation } from 'react-i18next';
import DeleteIcon from '../../icons/general/delete-icon.jsx';
import PreviewIcon from '../../icons/general/preview-icon.jsx';
import DimensionsProvider from '../../dimensions-provider.jsx';
import { useDateFormat, useLocale } from '../../locale-context.jsx';
import { commonMediaFileShape } from '../../../ui/default-prop-types.js';
import { getResourceIconByUrl, getResourceType } from '../../../utils/resource-utils.js';
import { noop } from '../../../utils/noop.ts';

const INITIAL_SORTING = [{ id: 'name', desc: false }];

function FilesListViewer({
  files,
  selectedFileUrl = null,
  canDelete = false,
  onFileClick = noop,
  onFileDoubleClick = noop,
  onDeleteFileClick = noop,
  onPreviewFileClick = noop
}) {
  const { uiLocale } = useLocale();
  const { t } = useTranslation('');
  const { formatDate } = useDateFormat();

  const getFile = row => (row ? files.find(file => file.portableUrl === row.key) : null);

  const handleRowClick = row => {
    onFileClick(getFile(row));
  };

  const handleRowDoubleClick = row => {
    onFileDoubleClick(getFile(row));
  };

  const handlePreviewFileClick = (event, row) => {
    event.stopPropagation();
    onPreviewFileClick(getFile(row));
  };

  const handleDeleteFileClick = (event, row) => {
    event.stopPropagation();
    onDeleteFileClick(getFile(row));
  };

  const renderName = row => {
    const { name } = row;
    if (row.key === 'navigateToParent') {
      return null;
    }

    const Icon = getResourceIconByUrl({ url: row.key });
    return (
      <Tooltip title={name}>
        <div className="flex items-center">
          <Icon />
          <div className="ml-2.5 truncate">{name}</div>
        </div>
      </Tooltip>
    );
  };

  const renderActions = row => {
    const classes =
      selectedFileUrl === row.key
        ? 'grid auto-cols-max grid-flow-col items-center gap-control [justify-content:end]'
        : 'hidden';
    const actionClasses =
      'flex h-[22px] w-[22px] items-center justify-center rounded-md bg-white [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)] hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)] active:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)]';

    return (
      <div className={classes}>
        <Tooltip title={t('common:preview')}>
          <a
            className={classNames('FilesListViewer-action', actionClasses)}
            onClick={event => handlePreviewFileClick(event, row)}
          >
            <PreviewIcon />
          </a>
        </Tooltip>
        {!!canDelete && (
          <Tooltip title={t('common:delete')}>
            <a
              className={classNames('FilesListViewer-action FilesListViewer-action--delete', actionClasses)}
              onClick={event => handleDeleteFileClick(event, row)}
            >
              <DeleteIcon />
            </a>
          </Tooltip>
        )}
      </div>
    );
  };

  const getRowClassName = row => {
    return row.key === selectedFileUrl ? 'FilesListViewer-row is-selected' : 'FilesListViewer-row';
  };

  const columns = [
    {
      id: 'name',
      header: () => t('common:name'),
      accessorKey: 'name',
      sortFn: 'text',
      cell: ({ row }) => renderName(row.original)
    },
    {
      id: 'typeTranslated',
      header: () => t('common:type'),
      accessorKey: 'typeTranslated',
      sortFn: 'text',
      meta: { width: 100, minScreen: 'lg' }
    },
    {
      id: 'size',
      header: () => t('common:size'),
      accessorFn: row => row.size,
      sortFn: 'basic',
      cell: ({ row }) => row.original.sizeFormatted,
      meta: { align: 'right', width: 100, minScreen: 'md' }
    },
    {
      id: 'createdOn',
      header: () => t('common:date'),
      accessorFn: row => row.createdOn,
      sortFn: 'basic',
      cell: ({ row }) => row.original.createdOnFormatted,
      meta: { align: 'right', width: 170, minScreen: 'lg' }
    },
    {
      id: 'actions',
      header: () => t('common:actions'),
      cell: ({ row }) => renderActions(row.original),
      meta: { align: 'right', width: 100 }
    }
  ];

  const rows = files.map(file => {
    return {
      key: file.portableUrl,
      name: file.name,
      size: file.size,
      createdOn: file.createdOn,
      typeTranslated: t(`common:resource_${getResourceType(file.url)}`),
      sizeFormatted: Number.isFinite(file.size) ? prettyBytes(file.size, { locale: uiLocale }) : '---',
      createdOnFormatted: file.createdOn ? formatDate(file.createdOn) : '---'
    };
  });

  return (
    <div className="FilesListViewer h-full">
      <DimensionsProvider>
        {({ containerHeight }) => (
          <DataTable
            columns={columns}
            data={rows}
            getRowId={row => row.key}
            initialSorting={INITIAL_SORTING}
            rowClassName={getRowClassName}
            onRowClick={handleRowClick}
            onRowDoubleClick={handleRowDoubleClick}
            maxHeight={containerHeight || undefined}
            fixedLayout
          />
        )}
      </DimensionsProvider>
    </div>
  );
}

FilesListViewer.propTypes = {
  files: PropTypes.arrayOf(commonMediaFileShape).isRequired,
  canDelete: PropTypes.bool,
  onDeleteFileClick: PropTypes.func,
  onFileClick: PropTypes.func,
  onFileDoubleClick: PropTypes.func,
  onPreviewFileClick: PropTypes.func,
  selectedFileUrl: PropTypes.string
};

export default FilesListViewer;

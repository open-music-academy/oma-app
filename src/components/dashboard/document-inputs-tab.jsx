import { cn } from 'cn';
import React from 'react';
import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import Markdown from '../markdown.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import EmptyState from '../empty-state.jsx';
import routes from '../../utils/routes.js';
import { IconTextCaption, IconMessageDots } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../locale-context.jsx';
import DeleteIcon from '../icons/general/delete-icon.jsx';
import { documentInputShape } from '../../ui/default-prop-types.js';
import { confirmDocumentInputDelete } from '../confirmation-dialogs.jsx';
import { commentsCountClassName, dangerActionButtonClassName } from '../utility-classes.ts';

function DocumentInputsTab({ loading, documentInputs, onDeleteDocumentInput }) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentInputsTab');

  const showNoDataEmptyState = !documentInputs.length;

  const handleDocumentInputDeleteClick = documentInput => {
    confirmDocumentInputDelete(t, formatDate(documentInput.createdOn), () => onDeleteDocumentInput(documentInput));
  };

  return (
    <div className="DocumentInputsTab">
      <section>
        {!!loading && <Spinner />}

        {!loading && !!showNoDataEmptyState && (
          <EmptyState
            icon={<IconTextCaption />}
            title={t('emptyStateTitle')}
            subtitle={<Markdown>{t('emptyStateSubtitle')}</Markdown>}
          />
        )}

        {!loading && !showNoDataEmptyState && (
          <div>
            {documentInputs.map(documentInput => {
              const url = routes.getDocumentInputUrl(documentInput._id);
              const commentsCount = Object.values(documentInput.sections).flatMap(
                sectionData => sectionData.comments
              ).length;

              return (
                <div
                  key={documentInput._id}
                  className="flex justify-between p-2.5 hovered:rounded-md hovered:bg-background-light"
                >
                  <div className="grid grid-flow-col gap-2.5 truncate">
                    <div className="w-[150px] text-(length:--oma-font-size-sm) text-foreground-secondary">
                      {formatDate(documentInput.createdOn)}
                    </div>
                    <a href={url}>{documentInput.documentTitle}</a>
                  </div>
                  <div className="ml-2.5 grid grid-flow-col gap-[15px]">
                    <Tooltip title={t('common:totalCommentsNumberTooltip')}>
                      <div className="grid grid-flow-col items-center gap-[5px]">
                        <IconMessageDots />
                        <div className={cn(commentsCountClassName, 'cursor-help')}>{commentsCount}</div>
                      </div>
                    </Tooltip>
                    <Tooltip title={t('common:delete')}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className={dangerActionButtonClassName}
                        onClick={() => handleDocumentInputDeleteClick(documentInput)}
                      >
                        <DeleteIcon />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

DocumentInputsTab.propTypes = {
  loading: PropTypes.bool.isRequired,
  documentInputs: PropTypes.arrayOf(documentInputShape).isRequired,
  onDeleteDocumentInput: PropTypes.func.isRequired
};

export default DocumentInputsTab;

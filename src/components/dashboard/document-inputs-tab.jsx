import React from 'react';
import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import Markdown from '../markdown.jsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import EmptyState from '../empty-state.jsx';
import routes from '../../utils/routes.js';
import { InputsIcon, MessageDotsIcon } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../locale-context.jsx';
import DeleteIcon from '../icons/general/delete-icon.jsx';
import { documentInputShape } from '../../ui/default-prop-types.js';
import { confirmDocumentInputDelete } from '../confirmation-dialogs.jsx';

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
            icon={<InputsIcon />}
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
                <div key={documentInput._id} className="DocumentInputsTab-input">
                  <div className="DocumentInputsTab-inputMetadata">
                    <div className="DocumentInputsTab-inputDate">{formatDate(documentInput.createdOn)}</div>
                    <a href={url}>{documentInput.documentTitle}</a>
                  </div>
                  <div className="DocumentInputsTab-actions">
                    <Tooltip title={t('common:totalCommentsNumberTooltip')}>
                      <div className="DocumentInputsTab-comments">
                        <MessageDotsIcon aria-label="comment" shape="square" size="large" />
                        <div className="DocumentInputsTab-commentsCount">{commentsCount}</div>
                      </div>
                    </Tooltip>
                    <Tooltip title={t('common:delete')}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="u-action-button u-danger-action-button"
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

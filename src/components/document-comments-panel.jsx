import Spinner from './spinner.jsx';
import PropTypes from 'prop-types';
import Markdown from './markdown.jsx';
import { Collapse } from './collapse.tsx';
import { Button } from './ui/button.tsx';
import routes from '../utils/routes.js';
import Restricted from './restricted.js';
import EmptyState from './empty-state.jsx';
import { useUser } from './user-context.jsx';
import DeleteButton from './delete-button.jsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from './markdown-input.jsx';
import EditIcon from './icons/general/edit-icon.jsx';
import { useDateFormat } from './locale-context.jsx';
import WriteIcon from './icons/general/write-icon.jsx';
import CommentIcon from './icons/general/comment-icon.jsx';
import React, { useState, useEffect, Fragment } from 'react';
import { IconX, IconDeviceFloppy, IconLoader2 } from './icons/icons.tsx';
import { documentCommentShape } from '../ui/default-prop-types.js';
import { confirmDocumentCommentDelete } from './confirmation-dialogs.jsx';
import permissions, { hasUserPermission } from '../domain/permissions.js';
import { groupDocumentCommentsByTopic } from '../utils/document-comment-utils.js';
import { maxDocumentCommentTextLength, maxDocumentCommentTopicLength } from '../domain/validation-constants.js';

const NEW_TOPIC_PANEL_KEY = '__NEW_TOPIC__';

function DocumentCommentsPanel({
  documentComments,
  isLoading,
  onDocumentCommentPostClick,
  onTopicChangeClick,
  onDocumentCommentDeleteClick
}) {
  const user = useUser();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentCommentsPanel');

  const [newTopic, setNewTopic] = useState('');
  const [editedTopic, setEditedTopic] = useState('');
  const [commentGroups, setCommentGroups] = useState({});
  const [expandedTopic, setExpandedTopic] = useState(null);
  const [currentComment, setCurrentComment] = useState('');
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [isRenamingTopic, setIsRenamingTopic] = useState(false);
  const [editedTopicNewText, setEditedTopicNewText] = useState('');
  const [showEmptyState, setShowEmptyState] = useState(!documentComments.length);

  useEffect(() => {
    if (isLoading) {
      setCommentGroups({});
      setExpandedTopic(null);
      return;
    }

    const newCommentGroups = groupDocumentCommentsByTopic(documentComments);
    const newCommentGroupKeys = Object.keys(newCommentGroups);
    setCommentGroups(newCommentGroups);
    setExpandedTopic(previousExpandedTopic => {
      return previousExpandedTopic === NEW_TOPIC_PANEL_KEY || newCommentGroupKeys.includes(previousExpandedTopic)
        ? previousExpandedTopic
        : newCommentGroupKeys[0] || NEW_TOPIC_PANEL_KEY;
    });
    setShowEmptyState(!documentComments.length);
  }, [documentComments, isLoading]);

  const handleCollapseChange = panelTopic => {
    setCurrentComment('');
    setExpandedTopic(panelTopic);
  };

  const handlePostCommentClick = async () => {
    const newComment = {
      topic: expandedTopic === NEW_TOPIC_PANEL_KEY ? newTopic.trim() : expandedTopic,
      text: currentComment.trim()
    };

    setIsSavingComment(true);
    await onDocumentCommentPostClick(newComment);
    setIsSavingComment(false);
    setNewTopic('');
    setCurrentComment('');
    setExpandedTopic(newComment.topic);
  };

  const handleCurrentCommentChange = event => {
    const { value } = event.target;
    setCurrentComment(value);
  };

  const handleTopicInputClick = event => {
    event.stopPropagation();
  };

  const handleNewTopicChange = event => {
    const { value } = event.target;
    setNewTopic(value);
  };

  const handleNewTopicButtonClick = () => {
    setNewTopic('');
    setCurrentComment('');
    setEditedTopic(NEW_TOPIC_PANEL_KEY);
    setExpandedTopic(NEW_TOPIC_PANEL_KEY);
  };

  const handleEditTopicClick = (event, topic) => {
    event.stopPropagation();
    setEditedTopic(topic);
    setEditedTopicNewText(topic);
  };

  const handleEditedTopicChange = event => {
    const { value } = event.target;
    setEditedTopicNewText(value);
  };

  const handleCancelEditedTopicClick = event => {
    event.stopPropagation();
    setEditedTopic('');
    setEditedTopicNewText('');
  };

  const handleSaveEditedTopicClick = async event => {
    event.stopPropagation();
    const newTopicText = editedTopicNewText.trim();
    const isEditingExistingTopic = editedTopic !== newTopicText;

    if (isEditingExistingTopic) {
      setIsRenamingTopic(true);
      await onTopicChangeClick({ oldTopic: editedTopic, newTopic: newTopicText });
      setIsRenamingTopic(false);
      setExpandedTopic(newTopicText);
    }

    setEditedTopic('');
    setEditedTopicNewText('');
  };

  const handleDeleteCommentClick = comment => {
    const author = comment.createdBy.displayName;
    const timestamp = formatDate(comment.createdOn);
    confirmDocumentCommentDelete(t, author, timestamp, async () => {
      await onDocumentCommentDeleteClick(comment._id);
    });
  };

  const renderComment = comment => {
    const userUrl = routes.getUserProfileUrl(comment.createdBy._id);
    return (
      <div
        className="relative m-content mb-[calc(3*var(--oma-content-padding))] last-of-type:mb-content"
        key={comment._id}
      >
        <div className="flex justify-between text-(length:--oma-font-size-sm)">
          <a href={userUrl}>{comment.createdBy.displayName}</a>
          <div className="italic">{formatDate(comment.createdOn)}</div>
        </div>
        {!comment.deletedOn && (
          <div className="mx-0 my-[5px] rounded-md bg-background-light p-content">
            <Markdown>{comment.text}</Markdown>
          </div>
        )}
        {!!comment.deletedOn && (
          <div className="mx-0 my-[5px] rounded-md bg-background-light p-content italic">{t('commentDeleted')}</div>
        )}
        <Restricted to={permissions.DELETE_PUBLIC_CONTENT}>
          <div className="absolute right-[-25px] bottom-0">
            <DeleteButton onClick={() => handleDeleteCommentClick(comment)} disabled={comment.deletedOn} />
          </div>
        </Restricted>
      </div>
    );
  };

  const renderTopicHeader = topic => {
    return (
      <div className="flex items-center">
        <div className="mr-2.5 font-bold whitespace-nowrap">{t('topicHeaderPrefix')}:</div>
        {topic === editedTopic && (
          <div className="mr-2.5 w-full px-0 py-[5px]" onClick={handleTopicInputClick}>
            <MarkdownInput
              inline
              value={editedTopicNewText}
              readOnly={isRenamingTopic}
              onChange={handleEditedTopicChange}
              maxLength={maxDocumentCommentTopicLength}
            />
          </div>
        )}
        {topic !== editedTopic && <Markdown inline>{topic}</Markdown>}
      </div>
    );
  };

  const renderEditTopicButton = topic => {
    if (!hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT)) {
      return null;
    }

    if (topic === editedTopic) {
      return (
        <div className="grid auto-cols-max grid-flow-col items-center gap-control">
          <Button
            aria-label="Cancel"
            variant="outline"
            disabled={isRenamingTopic}
            onClick={handleCancelEditedTopicClick}
            size="icon"
          >
            <IconX />
          </Button>
          <Button
            onClick={handleSaveEditedTopicClick}
            disabled={editedTopicNewText.trim().length === 0 || isRenamingTopic}
            size="icon"
          >
            {isRenamingTopic ? <IconLoader2 spin /> : <IconDeviceFloppy />}
          </Button>
        </div>
      );
    }

    if (topic === expandedTopic) {
      return (
        <Button
          variant="outline"
          disabled={isRenamingTopic}
          onClick={event => handleEditTopicClick(event, topic)}
          size="icon"
        >
          <EditIcon />
        </Button>
      );
    }

    return null;
  };

  const renderNewCommentSection = topic => {
    const needsNewTopic = topic === NEW_TOPIC_PANEL_KEY && newTopic.trim().length === 0;
    const isPostingDisabled = currentComment.trim().length === 0 || needsNewTopic;
    const showAsLoading = !isPostingDisabled && isSavingComment;
    return (
      <Restricted to={permissions.CREATE_CONTENT}>
        <div className="relative m-content mb-[calc(3*var(--oma-content-padding))] last-of-type:mb-content">
          <MarkdownInput
            preview
            value={currentComment}
            disableResourceSelector
            readOnly={showAsLoading}
            placeholder={t('common:newCommentPlaceholder')}
            maxLength={maxDocumentCommentTextLength}
            onChange={handleCurrentCommentChange}
          />
          <Button
            className="mt-5 ml-auto flex!"
            onClick={handlePostCommentClick}
            disabled={isPostingDisabled || showAsLoading}
          >
            {showAsLoading ? <IconLoader2 spin /> : null}
            {t('common:postCommentButtonText')}
          </Button>
        </div>
      </Restricted>
    );
  };

  const topics = Object.keys(commentGroups);
  const shouldShowNewTopicPanel = expandedTopic === NEW_TOPIC_PANEL_KEY;
  const userCanWriteComments = hasUserPermission(user, permissions.CREATE_CONTENT);

  const collapseItems = topics.map(topic => ({
    key: topic,
    label: renderTopicHeader(topic),
    extra: renderEditTopicButton(topic),
    children: (
      <Fragment>
        {commentGroups[topic].map(renderComment)}
        {renderNewCommentSection(topic)}
      </Fragment>
    )
  }));

  if (!!userCanWriteComments && !!shouldShowNewTopicPanel && !!hasUserPermission(user, permissions.CREATE_CONTENT)) {
    const isPostingDisabled = currentComment.trim().length === 0 || newTopic.trim().length === 0;
    const showAsLoading = !isPostingDisabled && isSavingComment;

    collapseItems.push({
      key: NEW_TOPIC_PANEL_KEY,
      label: (
        <div className="flex items-center">
          <div className="mr-2.5 font-bold whitespace-nowrap">{t('newTopicHeaderPrefix')}:</div>
          <div className="w-full px-0 py-[5px]" onClick={handleTopicInputClick}>
            <MarkdownInput
              inline
              autoFocus
              value={newTopic}
              readOnly={showAsLoading}
              onChange={handleNewTopicChange}
              maxLength={maxDocumentCommentTopicLength}
              placeholder={t('newTopicPlaceholder')}
            />
          </div>
        </div>
      ),
      children: renderNewCommentSection(NEW_TOPIC_PANEL_KEY)
    });
  }

  return (
    <div className="DocumentCommentsPanel [&_[data-slot=collapse-header-text]]:w-full [&_[data-slot=collapse-header]]:items-center!">
      {!!isLoading && <Spinner />}

      {!isLoading && !!showEmptyState && (
        <EmptyState
          icon={<CommentIcon />}
          title={t('emptyStateTitle')}
          subtitle={t('emptyStateSubtitle')}
          button={
            userCanWriteComments
              ? {
                  icon: <WriteIcon />,
                  text: t('emptyStateButton'),
                  onClick: () => setShowEmptyState(false)
                }
              : null
          }
        />
      )}

      {!isLoading && !showEmptyState && (
        <Fragment>
          <Collapse
            accordion
            onChange={handleCollapseChange}
            className="DocumentCommentsPanel"
            activeKey={expandedTopic}
            items={collapseItems}
          />
          {!!userCanWriteComments && !shouldShowNewTopicPanel && (
            <Button className="mt-5" onClick={handleNewTopicButtonClick}>
              {t('addNewTopicButtonText')}
            </Button>
          )}
        </Fragment>
      )}
    </div>
  );
}

DocumentCommentsPanel.propTypes = {
  documentComments: PropTypes.arrayOf(documentCommentShape).isRequired,
  isLoading: PropTypes.bool.isRequired,
  onDocumentCommentDeleteClick: PropTypes.func.isRequired,
  onDocumentCommentPostClick: PropTypes.func.isRequired,
  onTopicChangeClick: PropTypes.func.isRequired
};

export default DocumentCommentsPanel;

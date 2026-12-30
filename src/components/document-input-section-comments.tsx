import type { ChangeEvent } from 'react';
import type { ClientSectionInputComment } from '../ui/client-types.ts';
import { commentsCountClassName } from './utility-classes.ts';
import Markdown from './markdown.tsx';
import routes from '../utils/routes.ts';
import { Collapse } from './collapse.tsx';
import { Button } from './ui/button.tsx';
import { useUser } from './user-context.tsx';
import DeleteButton from './delete-button.tsx';
import cloneDeep from '../utils/clone-deep.ts';
import { useTranslation } from 'react-i18next';
import MarkdownInput from './markdown-input.tsx';
import { useDateFormat } from './locale-context.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import { IconLoader2 } from './icons/icons.tsx';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import DocumentInputApiClient from '../api-clients/document-input-api-client.ts';
import { confirmDocumentInputSectionCommentDelete } from './confirmation-dialogs.tsx';

type DocumentInputSectionCommentsProps = {
  documentInputId: string;
  sectionKey: string;
  initialComments: ClientSectionInputComment[];
};

function DocumentInputSectionComments({
  documentInputId,
  sectionKey,
  initialComments
}: DocumentInputSectionCommentsProps) {
  const user = useUser();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentInputSectionComments');
  const documentInputApiClient = useSessionAwareApiClient(DocumentInputApiClient);

  const [currentComment, setCurrentComment] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [comments, setComments] = useState(cloneDeep(initialComments));

  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  const handleCurrentCommentChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setCurrentComment(value);
  };

  const handlePostCommentClick = async () => {
    setIsPostingComment(true);
    const response = await documentInputApiClient.createDocumentInputSectionComment({
      documentInputId,
      sectionKey,
      text: currentComment.trim()
    });
    setIsPostingComment(false);
    setCurrentComment('');
    setComments(response.documentInput.sections[sectionKey].comments);
  };

  const handleDeleteOwnCommentClick = (comment: ClientSectionInputComment) => {
    const timestamp = formatDate(comment.createdOn);
    confirmDocumentInputSectionCommentDelete(t, timestamp, async () => {
      const response = await documentInputApiClient.deleteDocumentInputSectionComment({
        documentInputId,
        sectionKey,
        commentKey: comment.key
      });
      setComments(response.documentInput.sections[sectionKey].comments);
    });
  };

  const renderComment = (comment: ClientSectionInputComment) => {
    const userUrl = routes.getUserProfileUrl(comment.createdBy._id);
    const isOwnComment = comment.createdBy._id === user?._id;

    return (
      <div className="relative mx-content mt-0 mb-[45px] last-of-type:mb-content" key={comment.key}>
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
        {!!isOwnComment && (
          <div className="absolute right-[-25px] bottom-0">
            <DeleteButton onClick={() => handleDeleteOwnCommentClick(comment)} disabled={!!comment.deletedOn} />
          </div>
        )}
      </div>
    );
  };

  const renderPostCommentSection = () => {
    const isPostingDisabled = currentComment.trim().length === 0;
    const showAsLoading = !isPostingDisabled && isPostingComment;

    return (
      <div className="mx-content my-0">
        <MarkdownInput
          preview
          value={currentComment}
          disableResourceSelector
          readOnly={showAsLoading}
          placeholder={t('common:newCommentPlaceholder')}
          onChange={handleCurrentCommentChange}
        />
        <Button
          className="mt-5 ml-auto flex"
          onClick={handlePostCommentClick}
          disabled={isPostingDisabled || showAsLoading}
        >
          {showAsLoading ? <IconLoader2 spin /> : null}
          {t('common:postCommentButtonText')}
        </Button>
      </div>
    );
  };

  const renderCollapseHeader = () => {
    return (
      <div className="flex justify-between">
        {t('comments')}
        <div className="grid items-center">
          <div className={commentsCountClassName}>{comments.length}</div>
        </div>
      </div>
    );
  };

  return (
    <div className="DocumentInputSectionComments mx-0 my-2.5">
      <Collapse
        items={[
          {
            key: '1',
            label: renderCollapseHeader(),
            children: (
              <Fragment>
                {comments.map(renderComment)}
                {renderPostCommentSection()}
              </Fragment>
            )
          }
        ]}
      />
    </div>
  );
}

export default DocumentInputSectionComments;

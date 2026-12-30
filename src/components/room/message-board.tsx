import type { ChangeEvent } from 'react';
import type { ClientRoomMessage } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import Info from '../info.tsx';
import Markdown from '../markdown.tsx';
import EmptyState from '../empty-state.tsx';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../markdown-input.tsx';
import { IconMail, IconLoader2 } from '../icons/icons.tsx';
import { Checkbox, type CheckboxChangeEvent } from '../checkbox.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { useLoadingState } from '../../ui/hooks.ts';
import { useDateFormat } from '../locale-context.tsx';
import WriteIcon from '../icons/general/write-icon.tsx';
import MessageIcon from '../icons/general/message-icon.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { confirmRoomMessageDelete } from '../confirmation-dialogs.tsx';

type MessageBoardProps = {
  roomId: string;
  initialMessages: ClientRoomMessage[];
  canManageMessages: boolean;
};

export default function MessageBoard({ roomId, initialMessages, canManageMessages }: MessageBoardProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('messageBoard');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [messages, setMessages] = useState(initialMessages);

  const [newMessageText, setNewMessageText] = useState('');
  const [isPostingNewMessage, setIsPostingNewMessage] = useLoadingState();
  const [newMessageEmailNotification, setNewMessageEmailNotification] = useState(false);
  const [showEmptyState, setEmptyState] = useState(!!canManageMessages && !initialMessages.length);

  useEffect(() => {
    if (!!canManageMessages && !messages.length) {
      setEmptyState(true);
    }
  }, [canManageMessages, messages]);

  const handleNewMessageTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    setNewMessageText(value);
  };

  const handlePostNewMessageClick = async () => {
    setIsPostingNewMessage(true);

    const response = await roomApiClient.addRoomMessage({
      roomId,
      text: newMessageText.trim(),
      emailNotification: newMessageEmailNotification
    });

    await setIsPostingNewMessage(false);

    setNewMessageText('');
    setMessages(response.room.messages);
    setNewMessageEmailNotification(false);
  };

  const handleNewMessageEmailNotificationChange = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    setNewMessageEmailNotification(checked);
  };

  const handleDeleteMessageClick = (msg: ClientRoomMessage) => {
    confirmRoomMessageDelete(t, formatDate(msg.createdOn), async () => {
      const response = await roomApiClient.deleteRoomMessage({ roomId, messageKey: msg.key });
      setMessages(response.room.messages);
    });
  };

  const renderMessages = () => {
    const sortedMessages = messages.sort(by(msg => msg.createdOn, 'desc'));

    return (
      <div className="mt-10 grid grid-flow-row gap-[30px]">
        {sortedMessages.map(msg => (
          <div key={msg.key} className="rounded-md border border-border">
            <div className="flex justify-between rounded-t-md bg-background-base p-[7.5px]">
              <div>{formatDate(msg.createdOn)}</div>
              <div className="grid grid-flow-col items-center gap-[5px]">
                {!!msg.emailNotification && (
                  <div className="flex justify-end text-(length:--oma-font-size-sm) text-foreground-secondary hovered:cursor-help">
                    <Tooltip title={t('emailNotificationIconTooltip')}>
                      <IconMail aria-label="Email notification" />
                    </Tooltip>
                  </div>
                )}
                {!!canManageMessages && <DeleteButton onClick={() => handleDeleteMessageClick(msg)} />}
              </div>
            </div>
            <div className="p-content">
              <Markdown>{msg.text}</Markdown>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderNewMessagePostingSection = () => {
    return (
      <div className="MessageBoard-postingSection grid grid-flow-row gap-[15px]">
        <MarkdownInput
          preview
          value={newMessageText}
          disabled={isPostingNewMessage}
          onChange={handleNewMessageTextChange}
        />
        <div className="ml-auto">
          <Checkbox
            checked={newMessageEmailNotification}
            disabled={isPostingNewMessage}
            onChange={handleNewMessageEmailNotificationChange}
          >
            <Info tooltip={t('postMessageCheckboxInfo')} iconAfterContent>
              {t('postMessageCheckboxText')}
            </Info>
          </Checkbox>
          <Button disabled={!newMessageText.trim().length || isPostingNewMessage} onClick={handlePostNewMessageClick}>
            {isPostingNewMessage ? <IconLoader2 spin /> : null}
            {t('postMessageButtonText')}
          </Button>
        </div>
      </div>
    );
  };

  if (!canManageMessages && !messages.length) {
    return null;
  }

  return (
    <section className="MessageBoard mt-[60px]">
      <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
        {t('headline')}
      </div>

      {!!canManageMessages && (
        <Fragment>
          {!!showEmptyState && (
            <EmptyState
              icon={<MessageIcon />}
              title={t('emptyStateTitle')}
              subtitle={t('emptyStateSubtitle')}
              button={{
                text: t('writeMessage'),
                icon: <WriteIcon />,
                onClick: () => setEmptyState(false)
              }}
            />
          )}
          {!showEmptyState && renderNewMessagePostingSection()}
        </Fragment>
      )}
      {renderMessages()}
    </section>
  );
}

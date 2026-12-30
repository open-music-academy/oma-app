import { firstBy } from 'thenby';
import { Button } from '../ui/button.tsx';
import UserCard from '../user-card.tsx';
import EmptyState from '../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useEffect, useState } from 'react';
import type { ClientRoomInvitation, ClientRoomMember } from '../../ui/client-types.ts';
import type { MouseEvent } from 'react';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { IconMail, IconUsersGroup, IconUser } from '../icons/icons.tsx';
import RoomInvitationCreationModal from '../room-invitation-creation-modal.tsx';
import { confirmRoomMemberDelete, confirmRoomInvitationDelete } from '../confirmation-dialogs.tsx';

type RoomMembersProps = {
  roomId: string;
  roomIsCollaborative: boolean;
  initialRoomMembers: ClientRoomMember[];
  initialRoomInvitations: ClientRoomInvitation[];
  onChange: (counts: { membersCount: number; invitationsCount: number }) => void;
};

const bySentOn = firstBy((invitation: ClientRoomInvitation) => invitation.sentOn);

export default function RoomMembers({
  roomId,
  roomIsCollaborative,
  initialRoomMembers,
  initialRoomInvitations,
  onChange
}: RoomMembersProps) {
  const { t } = useTranslation('roomMembers');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [members, setMembers] = useState(initialRoomMembers);
  const [invitations, setInvitations] = useState(initialRoomInvitations.sort(bySentOn));

  const [isRoomInvitationModalOpen, setIsRoomInvitationModalOpen] = useState(false);

  useEffect(() => {
    onChange({ membersCount: members.length, invitationsCount: invitations.length });
  }, [onChange, members, invitations]);

  const handleCreateInvitationButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
    setIsRoomInvitationModalOpen(true);
    event.stopPropagation();
  };

  const handleInvitationModalClose = (newInvitations?: ClientRoomInvitation[]) => {
    setIsRoomInvitationModalOpen(false);
    if (newInvitations) {
      setInvitations(currentInvitations => {
        const invitationsByEmail = new Map(currentInvitations.map(x => [x.email, x]));
        newInvitations.forEach(newInvitation => invitationsByEmail.set(newInvitation.email, newInvitation));
        return [...invitationsByEmail.values()].sort(bySentOn);
      });
    }
  };

  const handleDeleteRoomMemberClick = (member: ClientRoomMember) => {
    confirmRoomMemberDelete(t, member.displayName!, async () => {
      const response = await roomApiClient.deleteRoomMember({ roomId, memberUserId: member.userId });
      const newMembers: ClientRoomMember[] = response.room.members;

      setMembers(newMembers);
    });
  };

  const handleRemoveRoomInvitationClick = (invitation: ClientRoomInvitation) => {
    confirmRoomInvitationDelete(t, invitation.email, async () => {
      const response = await roomApiClient.deleteRoomInvitation({ invitationId: invitation._id });
      const newInvitations = (response.invitations as ClientRoomInvitation[]).sort(bySentOn);

      setInvitations(newInvitations);
    });
  };

  const renderMember = (member: ClientRoomMember) => {
    return (
      <div key={member.userId}>
        <UserCard roomMember={member} onDeleteRoomMember={() => handleDeleteRoomMemberClick(member)} />
      </div>
    );
  };

  const renderInvitation = (invitation: ClientRoomInvitation) => {
    return (
      <div key={invitation._id}>
        <UserCard
          roomInvitation={invitation}
          onDeleteRoomInvitation={() => handleRemoveRoomInvitationClick(invitation)}
        />
      </div>
    );
  };

  const roomMembersIcon = roomIsCollaborative ? <IconUsersGroup /> : <IconUser />;
  const inviteMemberButtonText = roomIsCollaborative ? t('inviteCollaboratorsButton') : t('inviteMembersButton');
  const emptyStateTitle = roomIsCollaborative ? t('collaboratorsEmptyStateTitle') : t('membersEmptyStateTitle');

  const showEmptyState = !members.length && !invitations.length;

  return (
    <div>
      {!!showEmptyState && (
        <EmptyState
          icon={roomMembersIcon}
          title={emptyStateTitle}
          subtitle={t('membersEmptyStateSubtitle')}
          button={{
            text: inviteMemberButtonText,
            icon: <IconMail />,
            onClick: handleCreateInvitationButtonClick
          }}
        />
      )}
      {!showEmptyState && (
        <Fragment>
          <Button className="mb-5 ml-auto flex" onClick={handleCreateInvitationButtonClick}>
            <IconMail />
            {inviteMemberButtonText}
          </Button>
          <div className="mt-[-25px] ml-[-25px] flex flex-row flex-wrap items-start *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px] phone:mt-[-15px] phone:ml-[-15px] phone:flex-col phone:items-center">
            {members.map(renderMember)}
            {invitations.map(renderInvitation)}
          </div>
        </Fragment>
      )}

      <RoomInvitationCreationModal
        roomId={roomId}
        isOpen={isRoomInvitationModalOpen}
        onOk={handleInvitationModalClose}
        onCancel={handleInvitationModalClose}
      />
    </div>
  );
}

import { firstBy } from 'thenby';
import { Button } from '../ui/button.tsx';
import JsUserCard from '../user-card.jsx';
import EmptyState from '../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useEffect, useState } from 'react';
import type { ComponentType, MouseEvent } from 'react';
import RoomApiClient from '../../api-clients/room-api-client.js';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import { IconMail, IconUsersGroup, IconUser } from '../icons/icons.tsx';
import RoomInvitationCreationModal from '../room-invitation-creation-modal.jsx';
import { confirmRoomMemberDelete, confirmRoomInvitationDelete } from '../confirmation-dialogs.jsx';

type RoomMember = { userId: string; displayName: string };

type RoomInvitation = { _id: string; email: string; sentOn: string };

type RoomMembersProps = {
  roomId: string;
  roomIsCollaborative: boolean;
  initialRoomMembers: RoomMember[];
  initialRoomInvitations: RoomInvitation[];
  onChange: (counts: { membersCount: number; invitationsCount: number }) => void;
};

// A JavaScript module whose inferred prop types are too narrow (its optional props)
const UserCard = JsUserCard as unknown as ComponentType<{
  roomMember?: RoomMember;
  roomInvitation?: RoomInvitation;
  onDeleteRoomMember?: () => void;
  onDeleteRoomInvitation?: () => void;
}>;

const bySentOn = firstBy((invitation: RoomInvitation) => invitation.sentOn);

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

  const handleInvitationModalClose = (newInvitations?: RoomInvitation[]) => {
    setIsRoomInvitationModalOpen(false);
    if (newInvitations) {
      setInvitations(currentInvitations => {
        const invitationsByEmail = new Map(currentInvitations.map(x => [x.email, x]));
        newInvitations.forEach(newInvitation => invitationsByEmail.set(newInvitation.email, newInvitation));
        return [...invitationsByEmail.values()].sort(bySentOn);
      });
    }
  };

  const handleDeleteRoomMemberClick = (member: RoomMember) => {
    confirmRoomMemberDelete(t, member.displayName, async () => {
      const response = await roomApiClient.deleteRoomMember({ roomId, memberUserId: member.userId });
      const newMembers: RoomMember[] = response.room.members;

      setMembers(newMembers);
    });
  };

  const handleRemoveRoomInvitationClick = (invitation: RoomInvitation) => {
    confirmRoomInvitationDelete(t, invitation.email, async () => {
      const response = await roomApiClient.deleteRoomInvitation({ invitationId: invitation._id });
      const newInvitations = (response.invitations as RoomInvitation[]).sort(bySentOn);

      setInvitations(newInvitations);
    });
  };

  const renderMember = (member: RoomMember) => {
    return (
      <div key={member.userId}>
        <UserCard roomMember={member} onDeleteRoomMember={() => handleDeleteRoomMemberClick(member)} />
      </div>
    );
  };

  const renderInvitation = (invitation: RoomInvitation) => {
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

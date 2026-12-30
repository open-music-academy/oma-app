import type { ChangeEvent } from 'react';
import type { ClientRoom, ClientOwnRoomInvitation } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import Spinner from '../spinner.tsx';
import RoomCard from '../room-card.tsx';
import EmptyState from '../empty-state.tsx';
import { useUser } from '../user-context.tsx';
import FilterInput from '../filter-input.tsx';
import { useTranslation } from 'react-i18next';
import { Switch } from '../switch.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import FilterIcon from '../icons/general/filter-icon.tsx';
import RoomCreationModal from '../room-creation-modal.tsx';
import React, { Fragment, useMemo, useState } from 'react';
import RoomJoinedIcon from '../icons/user-activities/room-joined-icon.tsx';
import RoomCreatedIcon from '../icons/user-activities/room-created-icon.tsx';
import { IconEyeOff, IconEye, IconPlus } from '../icons/icons.tsx';

const DEFAULT_ROOMS_TAB_ROOMS: ClientRoom[] = [];
const DEFAULT_ROOMS_TAB_ROOM_INVITATIONS: ClientOwnRoomInvitation[] = [];

type RoomsTabProps = {
  loading: boolean;
  rooms?: ClientRoom[];
  roomInvitations?: ClientOwnRoomInvitation[];
};

function RoomsTab({
  rooms = DEFAULT_ROOMS_TAB_ROOMS,
  roomInvitations = DEFAULT_ROOMS_TAB_ROOM_INVITATIONS,
  loading
}: RoomsTabProps) {
  const user = useUser();

  const { t } = useTranslation('roomsTab');

  const [filterText, setFilterText] = useState('');
  const [includeHiddenRooms, setIncludeHiddenRooms] = useState(false);
  const [isRoomCreationModalOpen, setIsRoomCreationModalOpen] = useState(false);

  const displayData = useMemo(() => {
    const lowerCasedFilter = (filterText || '').toLowerCase().trim();
    const hiddenRoomIds = new Set((!includeHiddenRooms && user!.dashboardSettings!.rooms!.hiddenRooms) || []);

    const ownedRooms = rooms.filter(room => room.ownedBy === user!._id).sort(by(room => room.createdOn));

    const filteredOwnedRooms = ownedRooms.filter(
      room => room.name.toLowerCase().includes(lowerCasedFilter) && !hiddenRoomIds.has(room._id)
    );

    const memberOfRooms = rooms
      .filter(room => room.ownedBy !== user!._id)
      .sort(by(room => room.members.find(member => member.userId === user!._id)!.joinedOn!));

    const filteredMemberOfRooms = memberOfRooms.filter(
      room => room.name.toLowerCase().includes(lowerCasedFilter) && !hiddenRoomIds.has(room._id)
    );

    const filteredRoomInvitations = roomInvitations.filter(invitation =>
      invitation.room.name.toLowerCase().includes(lowerCasedFilter)
    );

    return {
      ownedRooms,
      memberOfRooms,
      filteredOwnedRooms,
      filteredMemberOfRooms,
      filteredRoomInvitations
    };
  }, [rooms, roomInvitations, filterText, includeHiddenRooms, user]);

  const handleCreateRoomClick = () => {
    setIsRoomCreationModalOpen(true);
  };

  const handleRoomCreationModalClose = () => {
    setIsRoomCreationModalOpen(false);
  };

  const handleFilterTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFilterText(event.target.value);
  };

  const handleIncludeHiddenRoomsChange = (checked: boolean) => {
    setIncludeHiddenRooms(checked);
  };

  const showOwnedRoomsEmptyState = !displayData.ownedRooms.length;
  const showMemberRoomsEmptyState = !displayData.memberOfRooms.length && !roomInvitations.length;

  return (
    <div className="RoomsTab">
      {!!loading && <Spinner />}

      {!loading && (
        <Fragment>
          {!showOwnedRoomsEmptyState && (
            <div className="mb-page grid grid-flow-col justify-between gap-[15px] phone:grid-flow-row phone:justify-center">
              <div className="grid grid-flow-col items-center gap-control-wide">
                <FilterInput className="mr-2.5 max-w-[300px]" value={filterText} onChange={handleFilterTextChange} />
                <Tooltip title={includeHiddenRooms ? t('excludeHiddenRoomsTooltip') : t('includeHiddenRoomsTooltip')}>
                  <Switch
                    checkedChildren={<IconEye />}
                    unCheckedChildren={<IconEyeOff />}
                    checked={includeHiddenRooms}
                    onChange={handleIncludeHiddenRoomsChange}
                  />
                </Tooltip>
              </div>
              <Button onClick={handleCreateRoomClick}>
                <IconPlus />
                {t('common:createRoom')}
              </Button>
            </div>
          )}

          <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
            {t('ownedRoomsHeadline')}
          </div>
          {!!showOwnedRoomsEmptyState && (
            <EmptyState
              icon={<RoomCreatedIcon />}
              title={t('ownedRoomsEmptyStateTitle')}
              subtitle={t('ownedRoomsEmptyStateSubtitle')}
              button={{
                text: t('common:createRoom'),
                icon: <IconPlus />,
                onClick: handleCreateRoomClick
              }}
            />
          )}
          {!showOwnedRoomsEmptyState && (
            <section className="RoomsTab-roomsGroup px-0 py-content flex flex-row flex-wrap items-start mt-[-25px] ml-[-25px] phone:flex-col phone:items-center phone:mt-[-15px] phone:ml-[-15px] *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px]">
              {displayData.filteredOwnedRooms.map(room => (
                <RoomCard key={room._id} room={room} useHidden />
              ))}
              {!displayData.filteredOwnedRooms.length && (
                <div className="mx-auto my-0 w-full">
                  <EmptyState
                    icon={<FilterIcon />}
                    title={t('multipleFiltersResultEmptyStateTitle')}
                    subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
                  />
                </div>
              )}
            </section>
          )}

          <div className="mx-0 mt-[30px] mb-[15px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
            {t('memberRoomsHeadline')}
          </div>
          {!!showMemberRoomsEmptyState && (
            <EmptyState
              icon={<RoomJoinedIcon />}
              title={t('memberRoomsEmptyStateTitle')}
              subtitle={t('memberRoomsEmptyStateSubtitle')}
            />
          )}
          {!showMemberRoomsEmptyState && (
            <section className="RoomsTab-roomsGroup px-0 py-content flex flex-row flex-wrap items-start mt-[-25px] ml-[-25px] phone:flex-col phone:items-center phone:mt-[-15px] phone:ml-[-15px] *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px]">
              {displayData.filteredMemberOfRooms.map(room => (
                <RoomCard key={room._id} room={room} useHidden />
              ))}
              {displayData.filteredRoomInvitations.map(invitation => (
                <RoomCard key={invitation._id} roomInvitation={invitation} />
              ))}
              {!displayData.filteredMemberOfRooms.length && !displayData.filteredRoomInvitations.length && (
                <div className="mx-auto my-0 w-full">
                  <EmptyState
                    icon={<FilterIcon />}
                    title={t('multipleFiltersResultEmptyStateTitle')}
                    subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
                  />
                </div>
              )}
            </section>
          )}
        </Fragment>
      )}

      <RoomCreationModal isOpen={isRoomCreationModalOpen} onClose={handleRoomCreationModalClose} />
    </div>
  );
}

export default RoomsTab;

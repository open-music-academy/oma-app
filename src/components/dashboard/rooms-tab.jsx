import by from 'thenby';
import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import RoomCard from '../room-card.jsx';
import EmptyState from '../empty-state.jsx';
import { useUser } from '../user-context.jsx';
import FilterInput from '../filter-input.jsx';
import { useTranslation } from 'react-i18next';
import { Switch } from '../switch.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import FilterIcon from '../icons/general/filter-icon.jsx';
import RoomCreationModal from '../room-creation-modal.jsx';
import React, { Fragment, useMemo, useState } from 'react';
import RoomJoinedIcon from '../icons/user-activities/room-joined-icon.jsx';
import RoomCreatedIcon from '../icons/user-activities/room-created-icon.jsx';
import { roomInvitationShape, roomShape } from '../../ui/default-prop-types.js';
import { IconEyeOff, IconEye, IconPlus } from '../icons/icons.tsx';

const DEFAULT_ROOMS_TAB_ROOMS = [];
const DEFAULT_ROOMS_TAB_ROOM_INVITATIONS = [];

function RoomsTab({ rooms = DEFAULT_ROOMS_TAB_ROOMS, roomInvitations = DEFAULT_ROOMS_TAB_ROOM_INVITATIONS, loading }) {
  const user = useUser();

  const { t } = useTranslation('roomsTab');

  const [filterText, setFilterText] = useState('');
  const [includeHiddenRooms, setIncludeHiddenRooms] = useState(false);
  const [isRoomCreationModalOpen, setIsRoomCreationModalOpen] = useState(false);

  const displayData = useMemo(() => {
    const lowerCasedFilter = (filterText || '').toLowerCase().trim();
    const hiddenRoomIds = new Set((!includeHiddenRooms && user.dashboardSettings.rooms.hiddenRooms) || []);

    const ownedRooms = rooms.filter(room => room.ownedBy === user._id).sort(by(room => room.createdOn));

    const filteredOwnedRooms = ownedRooms.filter(
      room => room.name.toLowerCase().includes(lowerCasedFilter) && !hiddenRoomIds.has(room._id)
    );

    const memberOfRooms = rooms
      .filter(room => room.ownedBy !== user._id)
      .sort(by(room => room.members.find(member => member.userId === user._id).joinedOn));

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

  const handleFilterTextChange = event => {
    setFilterText(event.target.value);
  };

  const handleIncludeHiddenRoomsChange = checked => {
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
                    checkedChildren={<IconEye aria-label="eye" />}
                    unCheckedChildren={<IconEyeOff aria-label="eye-invisible" />}
                    checked={includeHiddenRooms}
                    onChange={handleIncludeHiddenRoomsChange}
                  />
                </Tooltip>
              </div>
              <Button onClick={handleCreateRoomClick}>
                <IconPlus aria-label="plus" />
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
                icon: <IconPlus aria-label="plus" />,
                onClick: handleCreateRoomClick
              }}
            />
          )}
          {!showOwnedRoomsEmptyState && (
            <section className="RoomsTab-roomsGroup px-0 py-content flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! *:mt-[25px]! *:ml-[25px]! phone:*:mt-[15px]! phone:*:ml-[15px]!">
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
            <section className="RoomsTab-roomsGroup px-0 py-content flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! *:mt-[25px]! *:ml-[25px]! phone:*:mt-[15px]! phone:*:ml-[15px]!">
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

RoomsTab.propTypes = {
  loading: PropTypes.bool.isRequired,
  rooms: PropTypes.arrayOf(roomShape),
  roomInvitations: PropTypes.arrayOf(roomInvitationShape)
};

export default RoomsTab;

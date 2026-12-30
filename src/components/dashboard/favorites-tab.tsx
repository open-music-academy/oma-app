import type { ComponentProps } from 'react';
import type { ClientFavorite } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import Spinner from '../spinner.tsx';
import RoomCard from '../room-card.tsx';
import UserCard from '../user-card.tsx';
import EmptyState from '../empty-state.tsx';
import DocumentCard from '../document-card.tsx';
import { useTranslation } from 'react-i18next';
import { IconHeart } from '../icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { FAVORITE_TYPE } from '../../domain/constants.ts';
import React, { Fragment, useEffect, useRef, useState } from 'react';

type FavoriteState = ClientFavorite & { isFavorite: boolean };

type DisplayData = {
  favoriteUsersStates: FavoriteState[];
  favoriteRoomsStates: FavoriteState[];
  favoriteDocumentsStates: FavoriteState[];
};

function createDisplayData(favorites: ClientFavorite[]): DisplayData {
  const sortedFavorites = favorites
    .map(item => ({ ...item, isFavorite: true }))
    .sort(by((f: FavoriteState) => f.setOn, 'desc'));
  return {
    favoriteUsersStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.user),
    favoriteRoomsStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.room),
    favoriteDocumentsStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.document)
  };
}

type FavoritesTabProps = {
  favorites: ClientFavorite[];
  loading: boolean;
};

function FavoritesTab({ favorites, loading }: FavoritesTabProps) {
  const lastLoadingState = useRef(loading);
  const { t } = useTranslation('favoritesTab');
  const [displayData, setDisplayData] = useState(() => createDisplayData(favorites));

  useEffect(() => {
    if (loading !== lastLoadingState.current) {
      // Nothing is shown while the favorites are loading
      setDisplayData(loading ? ([] as unknown as DisplayData) : createDisplayData(favorites));
      lastLoadingState.current = loading;
    }
  }, [favorites, loading]);

  const toggleFavoriteState = (prevState: FavoriteState[], id: string, isFavorite: boolean) => {
    const newState = cloneDeep(prevState);
    const toggledItem = newState.find(item => item.id === id);
    toggledItem!.isFavorite = isFavorite;
    return newState;
  };

  const handleToggleFavoriteUser = (id: string, isFavorite: boolean) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteUsersStates: toggleFavoriteState(oldDisplayData.favoriteUsersStates, id, isFavorite)
    }));
  };

  const handleToggleFavoriteRoom = (id: string, isFavorite: boolean) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteRoomsStates: toggleFavoriteState(oldDisplayData.favoriteRoomsStates, id, isFavorite)
    }));
  };

  const handleToggleFavoriteDocument = (id: string | undefined, isFavorite: boolean) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteDocumentsStates: toggleFavoriteState(oldDisplayData.favoriteDocumentsStates, id!, isFavorite)
    }));
  };

  const renderFavoriteUserState = (favoriteUserState: FavoriteState) => {
    return (
      <div key={favoriteUserState.id}>
        <UserCard
          favoriteUser={favoriteUserState as ComponentProps<typeof UserCard>['favoriteUser']}
          onToggleFavorite={handleToggleFavoriteUser}
        />
      </div>
    );
  };

  const renderFavoriteRoomState = (favoriteRoomState: FavoriteState) => {
    return (
      <div key={favoriteRoomState.id}>
        <RoomCard
          favoriteRoom={favoriteRoomState as ComponentProps<typeof RoomCard>['favoriteRoom']}
          onToggleFavorite={handleToggleFavoriteRoom}
        />
      </div>
    );
  };

  const renderFavoriteDocumentState = (favoriteDocumentState: FavoriteState) => {
    return (
      <div key={favoriteDocumentState.id}>
        <DocumentCard
          favoriteDocument={favoriteDocumentState as ComponentProps<typeof DocumentCard>['favoriteDocument']}
          onToggleFavorite={handleToggleFavoriteDocument}
        />
      </div>
    );
  };

  const hasData =
    displayData.favoriteUsersStates.length
    || displayData.favoriteRoomsStates.length
    || displayData.favoriteDocumentsStates.length;

  return (
    <div className="FavoritesTab">
      {!!loading && <Spinner />}
      {!loading && !hasData && (
        <EmptyState icon={<IconHeart />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
      )}
      {!loading && !!hasData && (
        <Fragment>
          {!!displayData.favoriteUsersStates.length && (
            <Fragment>
              <div className="mx-0 mt-[30px] mb-[15px] grid grid-flow-col [justify-content:start] gap-[5px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
                {t('favoriteUsers')}
                <div className="text-foreground-secondary">
                  {`(${displayData.favoriteUsersStates.filter(item => item.isFavorite).length})`}
                </div>
              </div>
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px] ml-[-25px] phone:flex-col phone:items-center phone:mt-[-15px] phone:ml-[-15px] *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px]">
                {displayData.favoriteUsersStates.map(renderFavoriteUserState)}
                {!displayData.favoriteUsersStates.length && (
                  <div className="FavoritesTab-noContent">{t('sectionPlaceholder')}</div>
                )}
              </section>
            </Fragment>
          )}

          {!!displayData.favoriteRoomsStates.length && (
            <Fragment>
              <div className="mx-0 mt-[30px] mb-[15px] grid grid-flow-col [justify-content:start] gap-[5px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
                {t('favoriteRooms')}
                <div className="text-foreground-secondary">
                  {`(${displayData.favoriteRoomsStates.filter(item => item.isFavorite).length})`}
                </div>
              </div>
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px] ml-[-25px] phone:flex-col phone:items-center phone:mt-[-15px] phone:ml-[-15px] *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px]">
                {displayData.favoriteRoomsStates.map(renderFavoriteRoomState)}
                {!displayData.favoriteRoomsStates.length && (
                  <div className="FavoritesTab-noContent">{t('sectionPlaceholder')}</div>
                )}
              </section>
            </Fragment>
          )}

          {!!displayData.favoriteDocumentsStates.length && (
            <Fragment>
              <div className="mx-0 mt-[30px] mb-[15px] grid grid-flow-col [justify-content:start] gap-[5px] font-bold text-(length:--oma-heading-4-size) text-foreground first-of-type:mt-0">
                {t('favoriteDocuments')}
                <div className="text-foreground-secondary">
                  {`(${displayData.favoriteDocumentsStates.filter(item => item.isFavorite).length})`}
                </div>
              </div>
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px] ml-[-25px] phone:flex-col phone:items-center phone:mt-[-15px] phone:ml-[-15px] *:mt-[25px] *:ml-[25px] phone:*:mt-[15px] phone:*:ml-[15px]">
                {displayData.favoriteDocumentsStates.map(renderFavoriteDocumentState)}
                {!displayData.favoriteDocumentsStates.length && (
                  <div className="FavoritesTab-noContent">{t('sectionPlaceholder')}</div>
                )}
              </section>
            </Fragment>
          )}
        </Fragment>
      )}
    </div>
  );
}

export default FavoritesTab;

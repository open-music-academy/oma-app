import by from 'thenby';
import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import RoomCard from '../room-card.jsx';
import UserCard from '../user-card.jsx';
import EmptyState from '../empty-state.jsx';
import DocumentCard from '../document-card.jsx';
import { useTranslation } from 'react-i18next';
import { FavoriteIcon } from '../icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { FAVORITE_TYPE } from '../../domain/constants.js';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { favoriteItemWithDataShape } from '../../ui/default-prop-types.js';

function createDisplayData(favorites) {
  const sortedFavorites = favorites.map(item => ({ ...item, isFavorite: true })).sort(by(f => f.setOn, 'desc'));
  return {
    favoriteUsersStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.user),
    favoriteRoomsStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.room),
    favoriteDocumentsStates: sortedFavorites.filter(favorite => favorite.type === FAVORITE_TYPE.document)
  };
}

function FavoritesTab({ favorites, loading }) {
  const lastLoadingState = useRef(loading);
  const { t } = useTranslation('favoritesTab');
  const [displayData, setDisplayData] = useState(() => createDisplayData(favorites));

  useEffect(() => {
    if (loading !== lastLoadingState.current) {
      setDisplayData(loading ? [] : createDisplayData(favorites));
      lastLoadingState.current = loading;
    }
  }, [favorites, loading]);

  const toggleFavoriteState = (prevState, id, isFavorite) => {
    const newState = cloneDeep(prevState);
    const toggledItem = newState.find(item => item.id === id);
    toggledItem.isFavorite = isFavorite;
    return newState;
  };

  const handleToggleFavoriteUser = (id, isFavorite) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteUsersStates: toggleFavoriteState(oldDisplayData.favoriteUsersStates, id, isFavorite)
    }));
  };

  const handleToggleFavoriteRoom = (id, isFavorite) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteRoomsStates: toggleFavoriteState(oldDisplayData.favoriteRoomsStates, id, isFavorite)
    }));
  };

  const handleToggleFavoriteDocument = (id, isFavorite) => {
    setDisplayData(oldDisplayData => ({
      ...oldDisplayData,
      favoriteDocumentsStates: toggleFavoriteState(oldDisplayData.favoriteDocumentsStates, id, isFavorite)
    }));
  };

  const renderFavoriteUserState = favoriteUserState => {
    return (
      <div key={favoriteUserState.id}>
        <UserCard favoriteUser={favoriteUserState} onToggleFavorite={handleToggleFavoriteUser} />
      </div>
    );
  };

  const renderFavoriteRoomState = favoriteRoomState => {
    return (
      <div key={favoriteRoomState.id}>
        <RoomCard favoriteRoom={favoriteRoomState} onToggleFavorite={handleToggleFavoriteRoom} />
      </div>
    );
  };

  const renderFavoriteDocumentState = favoriteDocumentState => {
    return (
      <div key={favoriteDocumentState.id}>
        <DocumentCard favoriteDocument={favoriteDocumentState} onToggleFavorite={handleToggleFavoriteDocument} />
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
        <EmptyState icon={<FavoriteIcon />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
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
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! *:mt-[25px]! *:ml-[25px]! phone:*:mt-[15px]! phone:*:ml-[15px]!">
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
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! *:mt-[25px]! *:ml-[25px]! phone:*:mt-[15px]! phone:*:ml-[15px]!">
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
              <section className="FavoritesTab-cards px-0 py-content flex flex-row flex-wrap items-start mt-[-25px]! ml-[-25px]! phone:flex-col phone:items-center phone:mt-[-15px]! phone:ml-[-15px]! *:mt-[25px]! *:ml-[25px]! phone:*:mt-[15px]! phone:*:ml-[15px]!">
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

FavoritesTab.propTypes = {
  favorites: PropTypes.arrayOf(favoriteItemWithDataShape).isRequired,
  loading: PropTypes.bool.isRequired
};

export default FavoritesTab;

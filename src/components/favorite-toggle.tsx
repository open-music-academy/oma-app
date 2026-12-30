import type { CurrentUser } from '../ui/client-types.ts';
import type { FavoriteType } from '../domain/constants.ts';
import classNames from 'classnames';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import routes from '../utils/routes.ts';
import Logger from '../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { useGetCurrentUrl } from '../ui/hooks.ts';
import { handleApiError } from '../ui/error-helper.ts';
import { useSetUser, useUser } from './user-context.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import UserApiClient from '../api-clients/user-api-client.ts';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import { IconHeart, IconHeartFilled } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

const logger = new Logger(import.meta.url);

function getIsSet(user: CurrentUser | null, type: FavoriteType, id: string) {
  return !!user?.favorites.find(x => x.type === type && x.id === id);
}

type FavoriteToggleProps = {
  disabled?: boolean;
  id: string;
  type: FavoriteType;
  useTooltip?: boolean;
  showAsButton?: boolean;
  onToggle?: (isSet: boolean) => void;
};

function FavoriteToggle({
  type,
  id,
  useTooltip = true,
  showAsButton = false,
  disabled = false,
  onToggle = noop
}: FavoriteToggleProps) {
  const user = useUser();
  const setUser = useSetUser();
  const getCurrentUrl = useGetCurrentUrl();
  const { t } = useTranslation('favoriteToggle');
  const [isSet, setIsSet] = useState(getIsSet(user, type, id));
  const userApiClient = useSessionAwareApiClient(UserApiClient);

  useEffect(() => {
    setIsSet(getIsSet(user, type, id));
  }, [user, type, id]);

  const handleClick = async () => {
    if (disabled) {
      return;
    }

    if (!user) {
      window.location.href = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
    }

    const newIsSet = !isSet;
    setIsSet(newIsSet);
    try {
      const updatedUser = newIsSet
        ? await userApiClient.addFavorite({ type, id })
        : await userApiClient.removeFavorite({ type, id });

      onToggle(newIsSet);
      setUser(updatedUser);
    } catch (error) {
      handleApiError({ error, t, logger });
      setIsSet(!newIsSet);
    }
  };

  const classes = classNames(
    'FavoriteToggle flex justify-center text-[20px]',
    disabled ? 'cursor-not-allowed text-border' : 'cursor-pointer',
    !disabled && isSet && 'text-secondary-dark'
  );

  const renderFavoriteIcon = () => (
    <div className={classes} onClick={handleClick}>
      {isSet ? <IconHeartFilled /> : <IconHeart />}
    </div>
  );

  const renderFavoriteButton = () => (
    <Button variant="outline" onClick={handleClick} size="icon">
      <div className={classes}>{isSet ? <IconHeartFilled /> : <IconHeart />}</div>
    </Button>
  );

  const renderFavoriteIconOrButton = showAsButton ? renderFavoriteButton : renderFavoriteIcon;

  return (
    <Fragment>
      {!!useTooltip && (
        <Tooltip title={isSet ? t('common:removeFavorite') : t('common:addFavorite')}>
          {renderFavoriteIconOrButton()}
        </Tooltip>
      )}
      {!useTooltip && renderFavoriteIconOrButton()}
    </Fragment>
  );
}

export default FavoriteToggle;

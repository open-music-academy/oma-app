import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import routes from '../utils/routes.js';
import Logger from '../common/logger.js';
import { useTranslation } from 'react-i18next';
import { useGetCurrentUrl } from '../ui/hooks.js';
import { handleApiError } from '../ui/error-helper.js';
import { useSetUser, useUser } from './user-context.jsx';
import React, { Fragment, useEffect, useState } from 'react';
import UserApiClient from '../api-clients/user-api-client.js';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import { FavoriteIcon, FavoriteIconFilled } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

const logger = new Logger(import.meta.url);

function getIsSet(user, type, id) {
  return !!user?.favorites.find(x => x.type === type && x.id === id);
}

function FavoriteToggle({ type, id, useTooltip = true, showAsButton = false, disabled = false, onToggle = noop }) {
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
      window.location = routes.getLoginUrl({ currentUrl: getCurrentUrl() });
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
      {isSet ? <FavoriteIconFilled /> : <FavoriteIcon />}
    </div>
  );

  const renderFavoriteButton = () => (
    <Button variant="outline" onClick={handleClick} size="icon">
      <div className={classes}>{isSet ? <FavoriteIconFilled /> : <FavoriteIcon />}</div>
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

FavoriteToggle.propTypes = {
  disabled: PropTypes.bool,
  id: PropTypes.string.isRequired,
  type: PropTypes.string.isRequired,
  useTooltip: PropTypes.bool,
  showAsButton: PropTypes.bool,
  onToggle: PropTypes.func
};

export default FavoriteToggle;

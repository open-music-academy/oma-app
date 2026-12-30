import { Button } from '../ui/button.tsx';
import Spinner from '../spinner.tsx';
import SiteLogo from '../site-logo.tsx';
import Countdown from '../countdown.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import PageTemplate from '../page-template.tsx';
import React, { Fragment, useEffect } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { handleApiError } from '../../ui/error-helper.ts';
import { useDebouncedFetchingState } from '../../ui/hooks.ts';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { INVALID_ROOM_INVITATION_REASON, type ValueOf } from '../../domain/constants.ts';

const logger = new Logger(import.meta.url);

type RoomMembershipConfirmationProps = {
  initialState: {
    token: string;
    roomId: string;
    roomName: string;
    roomSlug: string;
    invalidInvitationReason?: ValueOf<typeof INVALID_ROOM_INVITATION_REASON> | null;
  };
};

function RoomMembershipConfirmation({ initialState }: RoomMembershipConfirmationProps) {
  const { t } = useTranslation('roomMembershipConfirmation');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [fetchingConfirmation, setFetchingConfirmation] = useDebouncedFetchingState(true);

  const { token, roomId, roomName, roomSlug, invalidInvitationReason } = initialState;

  useEffect(() => {
    (async () => {
      if (!invalidInvitationReason && !!fetchingConfirmation) {
        try {
          await roomApiClient.confirmInvitation({ token });
          setFetchingConfirmation(false);
        } catch (error) {
          handleApiError({ error, logger, t });
        }
      }
    })();
  }, [token, invalidInvitationReason, fetchingConfirmation, setFetchingConfirmation, t, roomApiClient]);

  const redirectToRoom = () => {
    window.location.href = routes.getRoomUrl({ id: roomId, slug: roomSlug });
  };

  const renderSuccessMessage = () => {
    return (
      <Fragment>
        <p>
          <Trans t={t} i18nKey="confirmationSuccess" values={{ roomName }} components={[<b key="room-name-bold" />]} />
        </p>
        <Countdown isRunning seconds={10} onComplete={redirectToRoom}>
          {seconds => t('redirectMessage', { roomName, seconds })}
        </Countdown>
        <Button onClick={redirectToRoom}>{t('common:enterRoom')}</Button>
      </Fragment>
    );
  };

  const renderInvalidMessage = (text: string) => (
    <Fragment>
      <p>{text}</p>
      <a href={routes.getHomeUrl()}>{t('homeLink')}</a>
    </Fragment>
  );

  return (
    <PageTemplate fullScreen>
      <div className="RoomMembershipConfirmationPage">
        <div className="mb-8 text-center">
          <SiteLogo />
        </div>
        <div className="grid grid-flow-row justify-items-center gap-5">
          {!invalidInvitationReason && !!fetchingConfirmation && <Spinner tip={t('spinnerMessage')} />}
          {!invalidInvitationReason && !fetchingConfirmation && renderSuccessMessage()}
          {invalidInvitationReason === INVALID_ROOM_INVITATION_REASON.token && renderInvalidMessage(t('invalidToken'))}
          {invalidInvitationReason === INVALID_ROOM_INVITATION_REASON.room && renderInvalidMessage(t('invalidRoom'))}
          {invalidInvitationReason === INVALID_ROOM_INVITATION_REASON.differenUser
            && renderInvalidMessage(t('differentUser'))}
          {invalidInvitationReason === INVALID_ROOM_INVITATION_REASON.unconfirmedUser
            && renderInvalidMessage(t('unconfirmedUser'))}
        </div>
      </div>
    </PageTemplate>
  );
}

export default RoomMembershipConfirmation;

import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbRoom, DbRoomMember, DbRoomInvitation } from '../domain/schemas/room-schemas.ts';
import type { TFunction } from 'i18next';
import nodemailer, { type Transporter } from 'nodemailer';
import routes from '../utils/routes.ts';
import Logger from '../common/logger.ts';
import UserStore from '../stores/user-store.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import { escapeMarkdown } from '../utils/string-utils.ts';
import ResourceManager from '../resources/resource-manager.ts';
import { SUPPORTED_UI_LANGUAGES } from '../resources/ui-language.ts';
import GithubFlavoredMarkdown from '../common/github-flavored-markdown.ts';
import {
  PENDING_ROOM_INVITATION_EXPIRATION_IN_DAYS,
  PENDING_USER_REGISTRATION_EXPIRATION_IN_MINUTES,
  PENDING_PASSWORD_RESET_REQUEST_EXPIRATION_IN_MINUTES
} from '../domain/constants.ts';

const logger = new Logger(import.meta.url);

const SUBJECT_LANGUAGE_SEPARATOR = ' / ';
const TEXT_LANGUAGE_SEPARATOR = '\n\n';
const MARKDOWN_LANGUAGE_SEPARATOR = '\n---\n';

type MailMessage = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
};

class MailService {
  static dependencies = [GithubFlavoredMarkdown, ServerConfig, UserStore, ResourceManager];

  gfm: GithubFlavoredMarkdown;
  serverConfig: ServerConfig;
  userStore: UserStore;
  resourceManager: ResourceManager;
  transport: Transporter;
  translators: TFunction[];
  emailAddressIgnorePattern: RegExp | null;

  constructor(
    gfm: GithubFlavoredMarkdown,
    serverConfig: ServerConfig,
    userStore: UserStore,
    resourceManager: ResourceManager
  ) {
    this.gfm = gfm;
    this.serverConfig = serverConfig;
    this.userStore = userStore;
    this.resourceManager = resourceManager;
    this.transport = nodemailer.createTransport(serverConfig.smtpOptions);
    this.translators = SUPPORTED_UI_LANGUAGES.map(language => this.resourceManager.createI18n(language).t);
    this.emailAddressIgnorePattern = serverConfig.emailAddressIgnorePattern
      ? new RegExp(serverConfig.emailAddressIgnorePattern, 'i')
      : null;
  }

  sendRegistrationVerificationEmail({
    email,
    displayName,
    verificationCode
  }: {
    email: string;
    displayName: string;
    verificationCode: string;
  }) {
    logger.info(`Creating email with registration verification code ${verificationCode}`);

    const subject = this.translators
      .map(t => t('mailService:registrationVerificationEmail.subject', { appName: this.serverConfig.appName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:registrationVerificationEmail.text', {
          appName: this.serverConfig.appName,
          displayName,
          verificationCode,
          minutes: PENDING_USER_REGISTRATION_EXPIRATION_IN_MINUTES
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:registrationVerificationEmail.markdown', {
            appName: escapeMarkdown(this.serverConfig.appName),
            displayName: escapeMarkdown(displayName),
            verificationCode: escapeMarkdown(verificationCode),
            minutes: PENDING_USER_REGISTRATION_EXPIRATION_IN_MINUTES
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  sendPasswordResetEmail({
    email,
    displayName,
    verificationCode
  }: {
    email: string;
    displayName: string;
    verificationCode: string;
  }) {
    logger.info(`Creating email with password reset request verification code ${verificationCode}`);

    const subject = this.translators
      .map(t => t('mailService:passwordResetEmail.subject', { appName: this.serverConfig.appName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:passwordResetEmail.text', {
          appName: this.serverConfig.appName,
          displayName,
          verificationCode,
          minutes: PENDING_PASSWORD_RESET_REQUEST_EXPIRATION_IN_MINUTES
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:passwordResetEmail.markdown', {
            appName: escapeMarkdown(this.serverConfig.appName),
            displayName: escapeMarkdown(displayName),
            verificationCode,
            minutes: PENDING_PASSWORD_RESET_REQUEST_EXPIRATION_IN_MINUTES
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  async sendRoomInvitationEmails({
    invitations,
    ownerName,
    roomName
  }: {
    invitations: DbRoomInvitation[];
    ownerName: string;
    roomName: string;
  }) {
    const origin = this.serverConfig.appRootUrl;

    await Promise.all(
      invitations.map(({ email, token }) => {
        const invitationLink = new URL(routes.getRoomMembershipConfirmationUrl(token), origin).href;
        return this._sendRoomInvitationEmail({ ownerName, roomName, email, invitationLink });
      })
    );
  }

  async sendRoomDeletionNotificationEmails({
    roomName,
    ownerName,
    roomMembers
  }: {
    roomName: string;
    ownerName: string;
    roomMembers: DbRoomMember[];
  }) {
    const userIds = roomMembers.map(({ userId }) => userId);
    const users = await this.userStore.getUsersByIds(userIds);

    await Promise.all(
      users.map(({ email }) => {
        return this._sendRoomDeletionNotificationEmail({ email: email!, roomName, ownerName });
      })
    );
  }

  sendNotificationReminderEmail({ user, notificationsCount }: { user: DbUser; notificationsCount: number }) {
    logger.info(`Sending user notifications reminder to ${user.email}`);

    const appName = this.serverConfig.appName;
    const origin = this.serverConfig.appRootUrl;
    const notificationsLink = new URL(routes.getDashboardUrl({ tab: 'notifications' }), origin).href;
    const settingsLink = new URL(routes.getDashboardUrl({ tab: 'settings' }), origin).href;

    const subject = this.translators
      .map(t => t('mailService:userNotificationEmail.subject', { appName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:userNotificationEmail.text', {
          appName,
          userDisplayName: user.displayName,
          notificationsCount,
          notificationsLink,
          settingsLink
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:userNotificationEmail.markdown', {
            appName: escapeMarkdown(appName),
            userDisplayName: escapeMarkdown(user.displayName),
            notificationsCount: escapeMarkdown(notificationsCount.toString()),
            notificationsLink: escapeMarkdown(notificationsLink),
            settingsLink: escapeMarkdown(settingsLink)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: user.email!, subject, text, html };
    return this._sendMail(message);
  }

  async sendRoomMessageEmailsToMembers({ room }: { room: DbRoom }) {
    const userIds = room.members.map(member => member.userId);
    const users = await this.userStore.getUsersByIds(userIds);

    await Promise.all(users.map(user => this._sendRoomMessageEmailToUser({ room, user })));
  }

  sendRoomMemberRemovalNotificationEmail({
    roomName,
    ownerName,
    memberUser
  }: {
    roomName: string;
    ownerName: string;
    memberUser: DbUser;
  }) {
    logger.info(`Sending room member removal notification to ${memberUser.email}`);

    const subject = this.translators
      .map(t => t('mailService:roomMemberRemovalNotificationEmail.subject', { ownerName, roomName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:roomMemberRemovalNotificationEmail.text', {
          displayName: memberUser.displayName,
          ownerName,
          roomName
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:roomMemberRemovalNotificationEmail.markdown', {
            displayName: escapeMarkdown(memberUser.displayName),
            ownerName: escapeMarkdown(ownerName),
            roomName: escapeMarkdown(roomName)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: memberUser.email!, subject, text, html };
    return this._sendMail(message);
  }

  sendRoomInvitationDeletionNotificationEmail({
    roomName,
    ownerName,
    email
  }: {
    roomName: string;
    ownerName: string;
    email: string;
  }) {
    logger.info(`Sending room invitation deletion notification to ${email}`);

    const subject = this.translators
      .map(t => t('mailService:roomInvitationDeletionNotificationEmail.subject', { ownerName, roomName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t => t('mailService:roomInvitationDeletionNotificationEmail.text', { ownerName, roomName }))
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:roomInvitationDeletionNotificationEmail.markdown', {
            ownerName: escapeMarkdown(ownerName),
            roomName: escapeMarkdown(roomName)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  sendContactRequestEmail({
    fromUser,
    toUser,
    contactEmailAddress
  }: {
    fromUser: DbUser;
    toUser: DbUser;
    contactEmailAddress: string;
  }) {
    logger.info(`Sending contact request email to ${toUser.email}`);
    return this._sendContactRequestEmail({
      displayName: fromUser.displayName,
      contactEmailAddress,
      email: toUser.email!
    });
  }

  _sendRoomInvitationEmail({
    ownerName,
    roomName,
    email,
    invitationLink
  }: {
    ownerName: string;
    roomName: string;
    email: string;
    invitationLink: string;
  }) {
    logger.info(`Creating email with room invitation link ${invitationLink}`);

    const subject = this.translators
      .map(t => t('mailService:roomInvitationEmail.subject'))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:roomInvitationEmail.text', {
          ownerName,
          roomName,
          invitationLink,
          days: PENDING_ROOM_INVITATION_EXPIRATION_IN_DAYS
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:roomInvitationEmail.markdown', {
            ownerName: escapeMarkdown(ownerName),
            roomName: escapeMarkdown(roomName),
            invitationLink,
            days: PENDING_ROOM_INVITATION_EXPIRATION_IN_DAYS
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  _sendRoomDeletionNotificationEmail({
    email,
    ownerName,
    roomName
  }: {
    email: string;
    ownerName: string;
    roomName: string;
  }) {
    logger.info(`Sending delete notification to ${email}`);

    const subject = this.translators
      .map(t => t('mailService:roomDeletionNotificationEmail.subject', { ownerName, roomName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t => t('mailService:roomDeletionNotificationEmail.text', { ownerName, roomName }))
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:roomDeletionNotificationEmail.markdown', {
            ownerName: escapeMarkdown(ownerName),
            roomName: escapeMarkdown(roomName)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  _sendRoomMessageEmailToUser({ room, user }: { room: DbRoom; user: DbUser }) {
    logger.info(`Sending room message email to ${user.email}`);

    const appName = this.serverConfig.appName;
    const origin = this.serverConfig.appRootUrl;
    const roomLink = new URL(routes.getRoomUrl({ id: room._id }), origin).href;

    const subject = this.translators
      .map(t => t('mailService:roomMessageEmail.subject', { appName }))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:roomMessageEmail.text', {
          appName,
          userDisplayName: user.displayName,
          roomLink,
          roomName: room.name
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:roomMessageEmail.markdown', {
            appName: escapeMarkdown(appName),
            userDisplayName: escapeMarkdown(user.displayName),
            roomLink: escapeMarkdown(roomLink),
            roomName: escapeMarkdown(room.name)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: user.email!, subject, text, html };
    return this._sendMail(message);
  }

  _sendContactRequestEmail({
    displayName,
    contactEmailAddress,
    email
  }: {
    displayName: string;
    contactEmailAddress: string;
    email: string;
  }) {
    logger.info(
      `Creating email with contact request from user '${displayName}' (contact email addresss: ${contactEmailAddress}) to send to ${email}`
    );

    const subject = this.translators
      .map(t => t('mailService:contactRequestEmail.subject'))
      .join(SUBJECT_LANGUAGE_SEPARATOR);

    const text = this.translators
      .map(t =>
        t('mailService:contactRequestEmail.text', {
          displayName,
          contactEmailAddress
        })
      )
      .join(TEXT_LANGUAGE_SEPARATOR);

    const html = this.gfm.render(
      this.translators
        .map(t =>
          t('mailService:contactRequestEmail.markdown', {
            displayName: escapeMarkdown(displayName),
            contactEmailAddress: escapeMarkdown(contactEmailAddress)
          })
        )
        .join(MARKDOWN_LANGUAGE_SEPARATOR)
    );

    const message = { from: this.serverConfig.emailSenderAddress, to: email, subject, text, html };
    return this._sendMail(message);
  }

  async _sendMail(message: MailMessage) {
    if (this.emailAddressIgnorePattern?.test(message.to)) {
      logger.info(`Skipping sending email with subject "${message.subject}" due to ignore pattern`);
      return;
    }

    logger.info(`Sending email with subject "${message.subject}"`);
    await this.transport.sendMail(message);
  }
}

export default MailService;

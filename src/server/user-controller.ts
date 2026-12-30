import type { z } from 'zod';
import type { NextFunction, Request, Response, Router } from 'express';
import type {
  MultiSamlStrategy as MultiSamlStrategyType,
  Profile,
  VerifyWithoutRequest
} from '@node-saml/passport-saml';
import type { Strategy as LocalStrategyType } from 'passport-local';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import express from 'express';
import passport, { type Strategy } from 'passport';
import httpErrors from 'http-errors';
import routes from '../utils/routes.ts';
import passportLocal from 'passport-local';
import urlUtils from '../utils/url-utils.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import permissions from '../domain/permissions.ts';
import passportSaml from '@node-saml/passport-saml';
import requestUtils from '../utils/request-utils.ts';
import UserService from '../services/user-service.ts';
import MailService from '../services/mail-service.ts';
import RoomService from '../services/room-service.ts';
import PageRenderer from '../server/page-renderer.tsx';
import ServerConfig from '../bootstrap/server-config.ts';
import rateLimit from '../domain/rate-limit-middleware.ts';
import SamlConfigService from '../services/saml-config-service.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import ContactRequestService from '../services/contact-request-service.ts';
import ExternalAccountService from '../services/external-account-service.ts';
import needsAuthentication from '../domain/needs-authentication-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import RequestLimitRecordService from '../services/request-limit-record-service.ts';
import PasswordResetRequestService from '../services/password-reset-request-service.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import {
  ANTI_BRUTE_FORCE_MAX_REQUESTS,
  ANTI_BRUTE_FORCE_EXPIRES_IN_MS,
  SAVE_USER_RESULT,
  ERROR_CODES
} from '../domain/constants.ts';
import {
  postUserRegistrationRequestBodySchema,
  postUserRegistrationCompletionBodySchema,
  postUserAccountBodySchema,
  postUserProfileBodySchema,
  postUserPasswordResetRequestBodySchema,
  postUserPasswordResetCompletionBodySchema,
  postUserRoleBodySchema,
  postUserAccountLockedOnBodySchema,
  postUserStoragePlanBodySchema,
  userIdParamsSchema,
  favoriteBodySchema,
  loginBodySchema,
  externalAccountIdParamsSchema,
  getUsersBySearchQuerySchema,
  postUserNotificationSettingsBodySchema,
  hiddenRoomsBodySchema,
  contactRequestBodySchema
} from '../domain/schemas/user-schemas.ts';

const jsonParser = express.json();
const { MultiSamlStrategy } = passportSaml;
const { Strategy: LocalStrategy } = passportLocal;
const { NotFound, BadRequest } = httpErrors;

const SYMBOL_IDP_KEY = Symbol('SYMBOL_IDP_KEY');
const SYMBOL_REDIRECT_AFTER_SAML_LOGIN = Symbol('SYMBOL_REDIRECT_AFTER_SAML_LOGIN');

// What the SAML routes remember in the request
type SamlRequest = {
  [SYMBOL_IDP_KEY]?: string;
  [SYMBOL_REDIRECT_AFTER_SAML_LOGIN]?: string | null;
};

class UserController {
  static dependencies = [
    ServerConfig,
    UserService,
    PasswordResetRequestService,
    RequestLimitRecordService,
    ExternalAccountService,
    MailService,
    ClientDataMappingService,
    RoomService,
    ContactRequestService,
    PageRenderer,
    SamlConfigService
  ];

  userService: UserService;
  mailService: MailService;
  roomService: RoomService;
  serverConfig: ServerConfig;
  pageRenderer: PageRenderer;
  samlConfigService: SamlConfigService;
  contactRequestService: ContactRequestService;
  externalAccountService: ExternalAccountService;
  clientDataMappingService: ClientDataMappingService;
  requestLimitRecordService: RequestLimitRecordService;
  passwordResetRequestService: PasswordResetRequestService;

  antiBruteForceRequestLimitOptions: Parameters<typeof rateLimit>[0];
  localStrategy: LocalStrategyType;
  samlStrategy: MultiSamlStrategyType;

  constructor(
    serverConfig: ServerConfig,
    userService: UserService,
    passwordResetRequestService: PasswordResetRequestService,
    requestLimitRecordService: RequestLimitRecordService,
    externalAccountService: ExternalAccountService,
    mailService: MailService,
    clientDataMappingService: ClientDataMappingService,
    roomService: RoomService,
    contactRequestService: ContactRequestService,
    pageRenderer: PageRenderer,
    samlConfigService: SamlConfigService
  ) {
    this.userService = userService;
    this.mailService = mailService;
    this.roomService = roomService;
    this.serverConfig = serverConfig;
    this.pageRenderer = pageRenderer;
    this.samlConfigService = samlConfigService;
    this.contactRequestService = contactRequestService;
    this.externalAccountService = externalAccountService;
    this.clientDataMappingService = clientDataMappingService;
    this.requestLimitRecordService = requestLimitRecordService;
    this.passwordResetRequestService = passwordResetRequestService;

    this.antiBruteForceRequestLimitOptions = {
      maxRequests: ANTI_BRUTE_FORCE_MAX_REQUESTS,
      expiresInMs: ANTI_BRUTE_FORCE_EXPIRES_IN_MS,
      service: this.requestLimitRecordService
    };

    this.localStrategy = new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password'
      },
      (email, password, cb) => {
        this.userService
          .findConfirmedActiveUserByEmailAndPassword({ email, password, throwIfLocked: true })
          .then(user => cb(null, user || false))
          .catch(err => cb(err));
      }
    );

    this.samlStrategy = new MultiSamlStrategy(
      {
        getSamlOptions: (samlReq, done) => {
          // The library has the types of an older version of Express
          const req = samlReq as unknown as Request;
          const { redirect } = req.query;
          const provider = this.getProviderForRequest(req)!;
          const { origin } = requestUtils.getHostInfo(req);
          done(null, {
            providerName: this.serverConfig.appName,
            issuer: `${origin}/saml-auth/id/${provider.key}`,
            entryPoint: provider.resolvedMetadata.entryPoint,
            idpCert: provider.resolvedMetadata.certificates,
            callbackUrl: urlUtils.concatParts(origin, routes.getSamlAuthLoginCallbackPath(provider.key)),
            decryptionPvk: this.serverConfig.samlAuth!.decryption.pvk,
            wantAssertionsSigned: false,
            forceAuthn: true,
            identifierFormat: 'urn:oasis:names:tc:SAML:2.0:nameid-format:persistent',
            additionalParams: {
              RelayState: (redirect as string | undefined) || ''
            }
          });
        }
      },
      (profile, done) => done(null, { ...profile }),
      // The types ask for a callback for logouts, which the application does not use
      undefined as unknown as VerifyWithoutRequest
    );

    passport.use('local', this.localStrategy);
    passport.use('saml', this.samlStrategy as unknown as Strategy);

    passport.serializeUser((user, cb) => {
      cb(null, { _id: user._id });
    });

    passport.deserializeUser(async (input: { _id: string }, cb) => {
      try {
        const user = await this.userService.getUserById(input._id);
        return cb(null, user);
      } catch (err) {
        return cb(err);
      }
    });
  }

  setIdpKeyFromRequestParam(
    paramName: string,
    req: Request<Record<string, string>>,
    _res: Response,
    next: NextFunction
  ) {
    const idpKey = req.params[paramName] || '';
    const provider = this.samlConfigService.getIdentityProviderByKey(idpKey);
    if (!provider) {
      return next(new NotFound('Invalid identity provider key'));
    }

    (req as SamlRequest)[SYMBOL_IDP_KEY] = idpKey;
    return next();
  }

  getProviderForRequest(req: Request) {
    const idpKey = (req as SamlRequest)[SYMBOL_IDP_KEY]!;
    return this.samlConfigService.getIdentityProviderByKey(idpKey);
  }

  handleGetRegisterPage(req: Request, res: Response) {
    if (req.isAuthenticated()) {
      return res.redirect(routes.getDefaultLoginRedirectUrl());
    }

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.register, {});
  }

  handleGetLoginPage(req: Request, res: Response) {
    if (req.isAuthenticated()) {
      return res.redirect(routes.getDefaultLoginRedirectUrl());
    }

    const samlIdentityProviders = this.samlConfigService
      .getIdentityProviders()
      .map(provider => this.clientDataMappingService.mapSamlIdentityProvider(provider));

    const initialState = { samlIdentityProviders };
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.login, initialState);
  }

  async handleGetLogoutPage(req: Request, res: Response) {
    if (req.isAuthenticated()) {
      const logout = () =>
        new Promise<void>((resolve, reject) => {
          req.logout(err => (err ? reject(err) : resolve()));
        });

      await logout();
      res.clearCookie(this.serverConfig.sessionCookieName);
    }

    return res.redirect(routes.getDefaultLogoutRedirectUrl());
  }

  handleGetResetPasswordPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.resetPassword, {});
  }

  handleGetConnectExternalAccountPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.connectExternalAccount, {});
  }

  async handleGetUserProfilePage(req: Request<{ userId: string }>, res: Response) {
    const { userId } = req.params;
    const viewingUser = req.user;

    const viewedUser = await this.userService.getUserById(userId);
    if (!viewedUser) {
      throw new NotFound();
    }

    const contactRequest = viewingUser
      ? await this.contactRequestService.getContactRequestFromUserToUser({
          fromUserId: viewingUser._id,
          toUserId: userId
        })
      : null;
    const mappedViewedUser = this.clientDataMappingService.mapWebsitePublicUser({ viewedUser, viewingUser });

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.userProfile, {
      user: mappedViewedUser,
      contactRequestSentOn: contactRequest?.createdOn.toISOString() || ''
    });
  }

  async handleGetUsers(req: Request, res: Response) {
    const users = await this.userService.getAllUsers();
    const mappedUsers = this.clientDataMappingService.mapUsersForAdminArea(users);
    res.send({ users: mappedUsers });
  }

  async handleGetUsersBySearch(req: Request, res: Response) {
    const { query } = req.query as unknown as z.infer<typeof getUsersBySearchQuerySchema>;
    const viewingUser = req.user!;

    const users = await this.userService.getActiveUsersBySearch({ query, limit: 10 });
    const mappedUsers = users.map(viewedUser =>
      this.clientDataMappingService.mapWebsitePublicUser({ viewedUser, viewingUser })
    );
    res.send({ users: mappedUsers });
  }

  async handleGetExternalUserAccounts(_req: Request, res: Response) {
    const externalAccounts = await this.externalAccountService.getAllExternalAccounts();
    const mappedExternalAccounts = this.clientDataMappingService.mapExternalAccountsForAdminArea(externalAccounts);
    res.send({ externalAccounts: mappedExternalAccounts });
  }

  async handleDeleteExternalUserAccount(req: Request<z.infer<typeof externalAccountIdParamsSchema>>, res: Response) {
    const { externalAccountId } = req.params;
    await this.externalAccountService.deleteExternalAccount({ externalAccountId });
    res.status(204).end();
  }

  async handlePostUserRegistrationRequest(
    req: Request<unknown, unknown, z.infer<typeof postUserRegistrationRequestBodySchema>>,
    res: Response
  ) {
    const { email, password, displayName } = req.body;

    const { result, user } = await this.userService.createUser({ email, password, displayName });

    if (result === SAVE_USER_RESULT.success) {
      await this.mailService.sendRegistrationVerificationEmail({
        email,
        displayName,
        verificationCode: user!.verificationCode!
      });
    }

    res.status(201).send({ result, user: user ? this.clientDataMappingService.mapWebsiteUser(user) : null });
  }

  async handlePostUserRegistrationCompletion(
    req: Request<unknown, unknown, z.infer<typeof postUserRegistrationCompletionBodySchema>>,
    res: Response
  ) {
    const { userId, verificationCode } = req.body;

    const user = await this.userService.verifyUser(userId, verificationCode);
    if (!user) {
      throw new NotFound();
    }

    const connectedExternalAccountId = req.session.externalAccount?._id || null;
    req.session.externalAccount = null;

    if (connectedExternalAccountId) {
      await this.externalAccountService.updateExternalAccountUserId({
        externalAccountId: connectedExternalAccountId,
        userId: user._id
      });
    }

    const updatedUser = (await this.userService.recordUserLogIn(user._id))!;
    await new Promise<void>((resolve, reject) => {
      req.login(updatedUser, err => (err ? reject(err) : resolve()));
    });

    res.status(201).send({
      user: this.clientDataMappingService.mapWebsiteUser(updatedUser),
      connectedExternalAccountId: user ? connectedExternalAccountId : null
    });
  }

  async handlePostUserAccount(
    req: Request<unknown, unknown, z.infer<typeof postUserAccountBodySchema>>,
    res: Response
  ) {
    const userId = req.user!._id;
    const { email } = req.body;

    const { result, user } = await this.userService.updateUserAccount({ userId, email });

    res.status(201).send({ result, user: user ? this.clientDataMappingService.mapWebsiteUser(user) : null });
  }

  async handlePostUserProfile(
    req: Request<unknown, unknown, z.infer<typeof postUserProfileBodySchema>>,
    res: Response
  ) {
    const userId = req.user!._id;
    const { displayName, organization, profileOverview, shortDescription } = req.body;
    const updatedUser = await this.userService.updateUserProfile({
      userId,
      displayName,
      organization,
      profileOverview,
      shortDescription: shortDescription!
    });

    if (!updatedUser) {
      throw new NotFound();
    }

    res.status(201).send({ user: this.clientDataMappingService.mapWebsiteUser(updatedUser) });
  }

  async handlePostUserNotificationSettings(
    req: Request<unknown, unknown, z.infer<typeof postUserNotificationSettingsBodySchema>>,
    res: Response
  ) {
    const userId = req.user!._id;
    const { emailNotificationFrequency, allowContactRequestEmails } = req.body;
    const updatedUser = await this.userService.updateUserNotificationSettings({
      userId,
      emailNotificationFrequency,
      allowContactRequestEmails
    });

    if (!updatedUser) {
      throw new NotFound();
    }

    res.status(201).send({ user: this.clientDataMappingService.mapWebsiteUser(updatedUser) });
  }

  async handlePostUserLogin(
    req: Request<unknown, unknown, z.infer<typeof loginBodySchema>>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = await new Promise<DbUser | false>((resolve, reject) => {
        passport.authenticate('local', (err: Error | null, usr: DbUser | false) => {
          return err ? reject(err) : resolve(usr);
        })(req, res, next);
      });

      if (!user) {
        return res.status(201).send({ user: null });
      }

      const updatedUser = (await this.userService.recordUserLogIn(user._id))!;

      const connectedExternalAccountId = req.session.externalAccount?._id || null;
      req.session.externalAccount = null;

      if (req.body.connectExternalAccount) {
        await this.externalAccountService.updateExternalAccountUserId({
          externalAccountId: connectedExternalAccountId!,
          userId: updatedUser._id
        });
      }

      await new Promise<void>((resolve, reject) => {
        req.login(updatedUser, err => (err ? reject(err) : resolve()));
      });

      return res.status(201).send({
        user: this.clientDataMappingService.mapWebsiteUser(updatedUser),
        connectedExternalAccountId
      });
    } catch (error) {
      return next(error);
    }
  }

  handleDeleteAbortExternalAccountConnection(req: Request, res: Response) {
    if (!req.session.externalAccount) {
      throw new BadRequest();
    }

    delete req.session.externalAccount;
    return res.status(204).end();
  }

  async handlePostUserPasswordResetRequest(
    req: Request<unknown, unknown, z.infer<typeof postUserPasswordResetRequestBodySchema>>,
    res: Response
  ) {
    const { email, password } = req.body;
    const user = await this.userService.getActiveConfirmedUserByEmail(email);

    let createdRequest;
    if (user) {
      createdRequest = await this.userService.createPasswordResetRequest(user, password);
      await this.mailService.sendPasswordResetEmail({
        email: user.email!,
        displayName: user.displayName,
        verificationCode: createdRequest.verificationCode
      });
    }

    res.status(201).send({ passwordResetRequestId: createdRequest?._id });
  }

  async handlePostUserPasswordResetCompletion(
    req: Request<unknown, unknown, z.infer<typeof postUserPasswordResetCompletionBodySchema>>,
    res: Response
  ) {
    const { passwordResetRequestId, verificationCode } = req.body;
    const user = await this.userService.completePasswordResetRequest(passwordResetRequestId, verificationCode);

    if (!user) {
      throw new NotFound();
    }

    const updatedUser = (await this.userService.recordUserLogIn(user._id))!;
    await new Promise<void>((resolve, reject) => {
      req.login(updatedUser, err => (err ? reject(err) : resolve()));
    });

    res.status(201).send({
      user: this.clientDataMappingService.mapWebsiteUser(updatedUser)
    });
  }

  async handlePostUserRole(
    req: Request<z.infer<typeof userIdParamsSchema>, unknown, z.infer<typeof postUserRoleBodySchema>>,
    res: Response
  ) {
    const { userId } = req.params;
    const { role } = req.body;
    const newRole = await this.userService.updateUserRole(userId, role);
    return res.status(201).send({ role: newRole });
  }

  async handlePostUserAccountLockedOn(
    req: Request<z.infer<typeof userIdParamsSchema>, unknown, z.infer<typeof postUserAccountLockedOnBodySchema>>,
    res: Response
  ) {
    const { userId } = req.params;
    const { accountLockedOn } = req.body;
    const accountLockedOnDate = accountLockedOn ? new Date(accountLockedOn) : null;

    if (isNaN(accountLockedOnDate as unknown as number)) {
      throw new BadRequest(`'${accountLockedOn}' is not a valid date string.`);
    }

    const updatedUser = await this.userService.updateUserAccountLockedOn(userId, accountLockedOnDate);
    const mappedUser = this.clientDataMappingService.mapUserForAdminArea(updatedUser);

    return res.status(201).send(mappedUser);
  }

  async handlePostUserStoragePlan(
    req: Request<z.infer<typeof userIdParamsSchema>, unknown, z.infer<typeof postUserStoragePlanBodySchema>>,
    res: Response
  ) {
    const { userId } = req.params;
    const { storagePlanId } = req.body;
    const newStorage = await this.userService.updateUserStoragePlan(userId, storagePlanId);
    return res.status(201).send(newStorage);
  }

  async handlePostUserStorageReminder(req: Request<z.infer<typeof userIdParamsSchema>>, res: Response) {
    const user = req.user!;
    const { userId } = req.params;
    const newStorage = await this.userService.addUserStorageReminder(userId, user);
    return res.status(201).send(newStorage);
  }

  async handleDeleteAllUserStorageReminders(req: Request<z.infer<typeof userIdParamsSchema>>, res: Response) {
    const { userId } = req.params;
    const newStorage = await this.userService.deleteAllUserStorageReminders(userId);
    return res.send(newStorage);
  }

  async handleGetFavorites(req: Request, res: Response) {
    const user = req.user!;
    const favorites = await this.userService.getFavorites({ user });

    const mappedFavorites = await this.clientDataMappingService.mapUserFavorites(favorites, user);
    return res.send({ favorites: mappedFavorites });
  }

  async handlePostFavorite(req: Request<unknown, unknown, z.infer<typeof favoriteBodySchema>>, res: Response) {
    const user = req.user!;
    const { type, id } = req.body;
    const updatedUser = await this.userService.addFavorite({ type, id, user });
    return res.status(201).send(this.clientDataMappingService.mapWebsiteUser(updatedUser));
  }

  async handleDeleteFavorite(req: Request<unknown, unknown, z.infer<typeof favoriteBodySchema>>, res: Response) {
    const user = req.user!;
    const { type, id } = req.body;
    const updatedUser = await this.userService.deleteFavorite({ type, id, user });
    return res.send(this.clientDataMappingService.mapWebsiteUser(updatedUser));
  }

  async handlePostHiddenRoom(req: Request<unknown, unknown, z.infer<typeof hiddenRoomsBodySchema>>, res: Response) {
    const user = req.user!;
    const { roomId } = req.body;
    const updatedUser = await this.userService.addHiddenRoom({ user, roomId });
    return res.status(201).send(this.clientDataMappingService.mapWebsiteUser(updatedUser));
  }

  async handleDeleteHiddenRoom(req: Request<unknown, unknown, z.infer<typeof hiddenRoomsBodySchema>>, res: Response) {
    const user = req.user!;
    const { roomId } = req.body;
    const updatedUser = await this.userService.deleteHiddenRoom({ user, roomId });
    return res.send(this.clientDataMappingService.mapWebsiteUser(updatedUser));
  }

  async handleGetActivities(req: Request, res: Response) {
    const user = req.user!;
    const activities = await this.userService.getActivities({ userId: user._id });

    const mappedActivities = await this.clientDataMappingService.mapUserActivities(activities);
    return res.send({ activities: mappedActivities });
  }

  async handlePostContactRequest(
    req: Request<unknown, unknown, z.infer<typeof contactRequestBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    let createdContactRequest;
    const { toUserId, contactEmailAddress } = req.body;

    const toUser = await this.userService.getUserById(toUserId);
    if (!toUser || toUser.accountClosedOn) {
      throw new BadRequest(`User ${toUserId} does not exist or has closed their account`);
    }

    if (!toUser.allowContactRequestEmails) {
      throw new BadRequest(`User ${toUserId} does not allow contact request emails`);
    }

    try {
      createdContactRequest = await this.contactRequestService.createContactRequest({
        fromUserId: user._id,
        toUserId,
        contactEmailAddress
      });
    } catch (error) {
      throw new BadRequest((error as Error).message);
    }

    await this.mailService.sendContactRequestEmail({ fromUser: user, toUser, contactEmailAddress });
    return res.status(201).send({ contactRequestSentOn: createdContactRequest.createdOn.toISOString() });
  }

  async handleCloseOwnUserAccount(req: Request, res: Response) {
    const user = req.user!;

    const userRooms = await this.roomService.getRoomsOwnedByUser(user._id);
    for (const room of userRooms) {
      await this.roomService.deleteRoom({ room, roomOwner: user });
    }
    await this.roomService.removeMembershipFromAllRoomsForUser(user._id);
    await this.userService.closeUserAccount(user._id);

    return res.status(204).end();
  }

  registerMiddleware(router: Router) {
    router.use(passport.initialize());

    router.use(passport.session());

    router.get(
      '/saml-auth/metadata/:idpKey',
      (req, res, next) => this.setIdpKeyFromRequestParam('idpKey', req, res, next),
      (req, res, next) => {
        this.samlStrategy.generateServiceProviderMetadata(
          req as unknown as Parameters<MultiSamlStrategyType['generateServiceProviderMetadata']>[0],
          this.serverConfig.samlAuth!.decryption.cert,
          null,
          (err: Error | null, metadata?: string) => {
            return err ? next(err) : res.set('content-type', 'text/xml').send(metadata);
          }
        );
      }
    );

    router.get(
      '/saml-auth/login/:idpKey',
      (req, res, next) => this.setIdpKeyFromRequestParam('idpKey', req, res, next),
      (req, res, next) => {
        passport.authenticate('saml', (err: Error | null) => (err ? next(err) : res.end()))(req, res, next);
      }
    );

    router.post(
      '/saml-auth/login-callback/:idpKey',
      express.urlencoded({ extended: false }),
      (req, res, next) => this.setIdpKeyFromRequestParam('idpKey', req, res, next),
      (req, res, next) => {
        passport.authenticate('saml', async (err: Error | null, profile: Profile | false) => {
          if (err) {
            return next(err);
          }

          if (!profile) {
            return next(new Error('No profile was sent by identity provider'));
          }

          const providerKey = this.getProviderForRequest(req)!.key;
          const externalUserId = profile.nameID;
          const { RelayState } = req.body;

          try {
            (req as SamlRequest)[SYMBOL_REDIRECT_AFTER_SAML_LOGIN] = RelayState || null;
            req.session.externalAccount = await this.externalAccountService.createOrUpdateExternalAccountOnLogin({
              providerKey,
              externalUserId
            });
          } catch (error) {
            return next(error);
          }

          return next();
        })(req, res, next);
      }
    );

    router.use(async (req, res, next) => {
      const { externalAccount } = req.session;

      if (
        !externalAccount
        || routes.isApiPath(req.originalUrl)
        || routes.isResetPasswordPath(req.originalUrl)
        || routes.isConnectExternalAccountPath(req.originalUrl)
      ) {
        return next();
      }

      const redirect = (req as SamlRequest)[SYMBOL_REDIRECT_AFTER_SAML_LOGIN] || null;

      if (!externalAccount.userId) {
        return res.redirect(routes.getConnectExternalAccountPath(redirect));
      }

      try {
        const user = await this.userService.findConfirmedActiveUserById({
          userId: externalAccount.userId,
          throwIfLocked: true
        });
        if (!user) {
          req.session.externalAccount = await this.externalAccountService.updateExternalAccountUserId({
            externalAccountId: externalAccount._id,
            userId: null
          });
          return res.redirect(routes.getConnectExternalAccountPath(redirect));
        }

        const updatedUser = (await this.userService.recordUserLogIn(user._id))!;
        await new Promise<void>((resolve, reject) => {
          req.login(updatedUser, err => (err ? reject(err) : resolve()));
        });

        delete req.session.externalAccount;
        return res.redirect(redirect ? redirect : routes.getHomeUrl());
      } catch (err) {
        if ((err as { code?: string }).code === ERROR_CODES.userAccountLocked) {
          delete req.session.externalAccount;
        }

        return next(err);
      }
    });
  }

  registerPages(router: Router) {
    router.get('/user-profile/:userId', (req, res) => this.handleGetUserProfilePage(req, res));

    router.get('/register', (req, res) => this.handleGetRegisterPage(req, res));

    router.get('/reset-password', (req, res) => this.handleGetResetPasswordPage(req, res));

    router.get('/login', (req, res) => this.handleGetLoginPage(req, res));

    router.get('/logout', (req, res) => this.handleGetLogoutPage(req, res));

    router.get('/connect-external-account', (req, res) => this.handleGetConnectExternalAccountPage(req, res));
  }

  registerApi(router: Router) {
    router.get('/api/v1/users', needsPermission(permissions.MANAGE_USERS), (req, res) => this.handleGetUsers(req, res));

    router.get(
      '/api/v1/users/search',
      needsPermission(permissions.BROWSE_USERS),
      validateQuery(getUsersBySearchQuerySchema),
      (req, res) => this.handleGetUsersBySearch(req, res)
    );

    router.get('/api/v1/users/external-accounts', needsPermission(permissions.MANAGE_USERS), (req, res) =>
      this.handleGetExternalUserAccounts(req, res)
    );

    router.delete(
      '/api/v1/users/external-accounts/:externalAccountId',
      needsPermission(permissions.MANAGE_USERS),
      validateParams(externalAccountIdParamsSchema),
      (req, res) => this.handleDeleteExternalUserAccount(req, res)
    );

    router.post(
      '/api/v1/users/request-registration',
      jsonParser,
      validateBody(postUserRegistrationRequestBodySchema),
      (req, res) => this.handlePostUserRegistrationRequest(req, res)
    );

    router.post(
      '/api/v1/users/complete-registration',
      jsonParser,
      validateBody(postUserRegistrationCompletionBodySchema),
      (req, res) => this.handlePostUserRegistrationCompletion(req, res)
    );

    router.post(
      '/api/v1/users/request-password-reset',
      rateLimit(this.antiBruteForceRequestLimitOptions),
      jsonParser,
      validateBody(postUserPasswordResetRequestBodySchema),
      (req, res) => this.handlePostUserPasswordResetRequest(req, res)
    );

    router.post(
      '/api/v1/users/complete-password-reset',
      rateLimit(this.antiBruteForceRequestLimitOptions),
      jsonParser,
      validateBody(postUserPasswordResetCompletionBodySchema),
      (req, res) => this.handlePostUserPasswordResetCompletion(req, res)
    );

    router.post(
      '/api/v1/users/account',
      needsAuthentication(),
      jsonParser,
      validateBody(postUserAccountBodySchema),
      (req, res) => this.handlePostUserAccount(req, res)
    );

    router.post(
      '/api/v1/users/profile',
      needsAuthentication(),
      jsonParser,
      validateBody(postUserProfileBodySchema),
      (req, res) => this.handlePostUserProfile(req, res)
    );

    router.post(
      '/api/v1/users/notification-settings',
      needsAuthentication(),
      jsonParser,
      validateBody(postUserNotificationSettingsBodySchema),
      (req, res) => this.handlePostUserNotificationSettings(req, res)
    );

    router.post(
      '/api/v1/users/login',
      rateLimit(this.antiBruteForceRequestLimitOptions),
      jsonParser,
      validateBody(loginBodySchema),
      (req, res, next) => this.handlePostUserLogin(req, res, next)
    );

    router.delete('/api/v1/users/abort-external-account-connection', (req, res) =>
      this.handleDeleteAbortExternalAccountConnection(req, res)
    );

    router.post(
      '/api/v1/users/:userId/role',
      needsPermission(permissions.MANAGE_USERS),
      jsonParser,
      validateParams(userIdParamsSchema),
      validateBody(postUserRoleBodySchema),
      (req, res) => this.handlePostUserRole(req, res)
    );

    router.post(
      '/api/v1/users/:userId/accountLockedOn',
      needsPermission(permissions.MANAGE_USERS),
      jsonParser,
      validateParams(userIdParamsSchema),
      validateBody(postUserAccountLockedOnBodySchema),
      (req, res) => this.handlePostUserAccountLockedOn(req, res)
    );

    router.post(
      '/api/v1/users/:userId/storagePlan',
      needsPermission(permissions.MANAGE_USERS),
      jsonParser,
      validateParams(userIdParamsSchema),
      validateBody(postUserStoragePlanBodySchema),
      (req, res) => this.handlePostUserStoragePlan(req, res)
    );

    router.post(
      '/api/v1/users/:userId/storageReminders',
      needsPermission(permissions.MANAGE_USERS),
      validateParams(userIdParamsSchema),
      (req, res) => this.handlePostUserStorageReminder(req, res)
    );

    router.delete(
      '/api/v1/users/:userId/storageReminders',
      needsPermission(permissions.MANAGE_USERS),
      validateParams(userIdParamsSchema),
      (req, res) => this.handleDeleteAllUserStorageReminders(req, res)
    );

    router.get('/api/v1/users/favorites', needsAuthentication(), (req, res) => this.handleGetFavorites(req, res));

    router.post(
      '/api/v1/users/favorites',
      needsAuthentication(),
      jsonParser,
      validateBody(favoriteBodySchema),
      (req, res) => this.handlePostFavorite(req, res)
    );

    router.delete(
      '/api/v1/users/favorites',
      needsAuthentication(),
      jsonParser,
      validateBody(favoriteBodySchema),
      (req, res) => this.handleDeleteFavorite(req, res)
    );

    router.post(
      '/api/v1/users/hidden-rooms',
      needsAuthentication(),
      jsonParser,
      validateBody(hiddenRoomsBodySchema),
      (req, res) => this.handlePostHiddenRoom(req, res)
    );

    router.delete(
      '/api/v1/users/hidden-rooms',
      needsAuthentication(),
      jsonParser,
      validateBody(hiddenRoomsBodySchema),
      (req, res) => this.handleDeleteHiddenRoom(req, res)
    );

    router.get('/api/v1/users/activities', needsAuthentication(), (req, res) => this.handleGetActivities(req, res));

    router.post(
      '/api/v1/users/contact-requests',
      needsAuthentication(),
      jsonParser,
      validateBody(contactRequestBodySchema),
      (req, res) => this.handlePostContactRequest(req, res)
    );

    router.delete('/api/v1/users/account', needsAuthentication(), (req, res) =>
      this.handleCloseOwnUserAccount(req, res)
    );
  }
}

export default UserController;

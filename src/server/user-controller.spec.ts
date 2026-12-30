import type { SinonStub } from 'sinon';
import { type Stubbed, type TestRequest, partial } from '../test-types.ts';
import type { Request, Response } from 'express';
import type PageRenderer from './page-renderer.tsx';
import type UserService from '../services/user-service.ts';
import type MailService from '../services/mail-service.ts';
import type ServerConfig from '../bootstrap/server-config.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { MockRequest, MockResponse } from 'node-mocks-http';
import type ContactRequestService from '../services/contact-request-service.ts';
import type ExternalAccountService from '../services/external-account-service.ts';
import type { DbContactRequest } from '../domain/schemas/contact-request-schemas.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import type RequestLimitRecordService from '../services/request-limit-record-service.ts';
import type PasswordResetRequestService from '../services/password-reset-request-service.ts';
import events from 'node:events';
import httpErrors from 'http-errors';
import httpMocks from 'node-mocks-http';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import cloneDeep from '../utils/clone-deep.ts';
import UserController from './user-controller.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FAVORITE_TYPE, SAVE_USER_RESULT } from '../domain/constants.ts';

const { NotFound, BadRequest } = httpErrors;

describe('user-controller', () => {
  const now = new Date();
  const sandbox = createSandbox();

  let passwordResetRequestService: Stubbed<PasswordResetRequestService>;
  let requestLimitRecordService: Stubbed<RequestLimitRecordService>;
  let clientDataMappingService: Stubbed<ClientDataMappingService>;
  let externalAccountService: Stubbed<ExternalAccountService>;
  let contactRequestService: Stubbed<ContactRequestService>;
  let pageRenderer: Stubbed<PageRenderer>;
  let serverConfig: ServerConfig;
  let userService: Stubbed<UserService>;
  let mailService: Stubbed<MailService>;
  let sut: UserController;

  beforeEach(() => {
    sandbox.useFakeTimers({ now, toFake: ['Date'] });

    serverConfig = {} as ServerConfig;
    userService = {
      createUser: sandbox.stub(),
      verifyUser: sandbox.stub(),
      updateUserAccount: sandbox.stub(),
      updateUserProfile: sandbox.stub(),
      getUserById: sandbox.stub(),
      getActiveConfirmedUserByEmail: sandbox.stub(),
      addUserStorageReminder: sandbox.stub(),
      createPasswordResetRequest: sandbox.stub(),
      deleteAllUserStorageReminders: sandbox.stub(),
      addFavorite: sandbox.stub(),
      deleteFavorite: sandbox.stub(),
      recordUserLogIn: sandbox.stub()
    } as unknown as Stubbed<UserService>;
    passwordResetRequestService = {
      getRequestById: sandbox.stub()
    } as unknown as Stubbed<PasswordResetRequestService>;
    requestLimitRecordService = {
      getCount: sandbox.stub(),
      incrementCount: sandbox.stub(),
      resetCount: sandbox.stub()
    } as unknown as Stubbed<RequestLimitRecordService>;
    externalAccountService = {
      getAllExternalAccounts: sandbox.stub(),
      deleteExternalAccount: sandbox.stub(),
      updateExternalAccountUserId: sandbox.stub()
    } as unknown as Stubbed<ExternalAccountService>;
    mailService = {
      sendRegistrationVerificationEmail: sandbox.stub(),
      sendPasswordResetEmail: sandbox.stub()
    } as unknown as Stubbed<MailService>;
    contactRequestService = {
      getContactRequestFromUserToUser: sandbox.stub()
    } as unknown as Stubbed<ContactRequestService>;
    clientDataMappingService = {
      mapWebsiteUser: sandbox.stub(),
      mapDocsOrRevisions: sandbox.stub(),
      mapWebsitePublicUser: sandbox.stub(),
      mapExternalAccountsForAdminArea: sandbox.stub()
    } as unknown as Stubbed<ClientDataMappingService>;
    pageRenderer = {
      sendPage: sandbox.stub()
    } as unknown as Stubbed<PageRenderer>;

    sut = new UserController(
      serverConfig,
      userService,
      passwordResetRequestService,
      requestLimitRecordService,
      externalAccountService,
      mailService,
      clientDataMappingService,
      partial({}),
      contactRequestService,
      pageRenderer,
      partial({})
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetUserProfilePage', () => {
    let req: TestRequest;
    let res: MockResponse<Response>;

    describe('when the viewed user does not exist', () => {
      beforeEach(() => {
        const userId = uniqueId.create();
        req = { params: { userId } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        userService.getUserById.withArgs(userId).resolves(null);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetUserProfilePage(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the viewed user exists', () => {
      let viewedUser: DbUser;
      let viewingUser: DbUser;
      let contactRequest: DbContactRequest;
      let mappedViewedUser: DbUser;

      beforeEach(() => {
        viewedUser = {
          _id: uniqueId.create(),
          email: 'educandu@test.com',
          organization: 'Educandu',
          profileOverview: 'About Educandu test user',
          shortDescription: 'Educandu test user',
          accountClosedOn: new Date()
        } as DbUser;
        viewingUser = { _id: uniqueId.create() } as DbUser;

        req = {
          user: viewingUser,
          params: { userId: viewedUser._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        mappedViewedUser = cloneDeep(viewedUser);

        userService.getUserById.withArgs(viewedUser._id).resolves(viewedUser);
        clientDataMappingService.mapWebsitePublicUser.withArgs({ viewingUser, viewedUser }).returns(mappedViewedUser);

        pageRenderer.sendPage.resolves();
      });

      describe('and a contact request does not exists', () => {
        beforeEach(() => {
          contactRequestService.getContactRequestFromUserToUser
            .withArgs({ fromUserId: viewingUser._id, toUserId: viewedUser._id })
            .resolves(null);

          return sut.handleGetUserProfilePage(req, res);
        });

        it('should call pageRenderer.sendPage', () => {
          assert.calledWith(pageRenderer.sendPage, req, res, 'user-profile', {
            user: mappedViewedUser,
            contactRequestSentOn: ''
          });
        });
      });

      describe('and a contact request exists as well', () => {
        beforeEach(() => {
          contactRequest = {
            _id: uniqueId.create(),
            fromUserId: viewingUser._id,
            toUserId: viewedUser._id,
            contactEmailAddress: 'write-me@test.com',
            createdOn: now
          } as DbContactRequest;

          contactRequestService.getContactRequestFromUserToUser
            .withArgs({ fromUserId: viewingUser._id, toUserId: viewedUser._id })
            .resolves(contactRequest);

          return sut.handleGetUserProfilePage(req, res);
        });

        it('should call pageRenderer.sendPage', () => {
          assert.calledWith(pageRenderer.sendPage, req, res, 'user-profile', {
            user: mappedViewedUser,
            contactRequestSentOn: contactRequest.createdOn.toISOString()
          });
        });
      });
    });
  });

  describe('handlePostUserRegistrationRequest', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const mappedUser = {};

    describe('with all data correctly provided', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              body: { email: 'test@test.com', password: 'abcd1234', displayName: 'Test 1234' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.createUser.resolves({
              result: SAVE_USER_RESULT.success,
              user: { verificationCode: 'je8ghFD7Gg88jkdhfjkh48' }
            });
            clientDataMappingService.mapWebsiteUser.returns(mappedUser);

            sut.handlePostUserRegistrationRequest(req!, res).catch(reject);
          })
      );

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should call sendRegistrationVerificationEmail', () => {
        assert.calledWith(mailService.sendRegistrationVerificationEmail, {
          email: 'test@test.com',
          displayName: 'Test 1234',
          verificationCode: 'je8ghFD7Gg88jkdhfjkh48'
        });
      });

      it('should return the result object', () => {
        const response = res._getData();
        expect(response.result).toBe(SAVE_USER_RESULT.success);
        expect(response.user).toEqual(mappedUser);
      });
    });

    describe('when user creation fails', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              body: { email: 'test@test.com', password: 'abcd1234', displayName: 'Test 1234' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.createUser.resolves({ result: SAVE_USER_RESULT.duplicateEmail, user: null });

            sut.handlePostUserRegistrationRequest(req!, res).catch(reject);
          })
      );

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should not call mailService.sendRegistrationVerificationEmail', () => {
        assert.notCalled(mailService.sendRegistrationVerificationEmail);
      });

      it('should not call clientDataMappingService.mapWebsiteUser', () => {
        assert.notCalled(clientDataMappingService.mapWebsiteUser);
      });

      it('should return the result object', () => {
        const response = res._getData();
        expect(response.result).toBe(SAVE_USER_RESULT.duplicateEmail);
        expect(response.user).toBe(null);
      });
    });
  });

  describe('handlePostUserRegistrationCompletion', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const dbUser = { _id: 'cnztc5ztm41mx03z' };
    const mappedUser = { _id: 'cnztc5ztm41mx03z' };

    describe('when a pending user with the specified verification code exists', () => {
      describe('and there is no external account in the session', () => {
        beforeEach(
          () =>
            new Promise((resolve, reject) => {
              req = httpMocks.createRequest({
                protocol: 'https',
                headers: { host: 'localhost' },
                session: { externalAccount: null },
                body: { userId: 'cnztc5ztm41mx03z', verificationCode: '3xzrxzt43z0xtm1' },
                login: sandbox.stub().callsArg(1)
              });
              res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

              res.on('end', resolve);

              const body = req.body as { userId: string; verificationCode: string };
              userService.verifyUser.withArgs(body.userId, body.verificationCode).resolves(dbUser);
              userService.recordUserLogIn.withArgs(body.userId).resolves(dbUser);
              clientDataMappingService.mapWebsiteUser.returns(mappedUser);

              sut.handlePostUserRegistrationCompletion(req!, res).catch(reject);
            })
        );

        it('should set the status code on the response to 201', () => {
          expect(res.statusCode).toBe(201);
        });

        it('should call clientDataMappingService.mapWebsiteUser', () => {
          assert.calledWith(clientDataMappingService.mapWebsiteUser, mappedUser);
        });

        it('should login the new user', () => {
          assert.calledWith(req.login as SinonStub, mappedUser);
        });

        it('should return the result object', () => {
          const response = res._getData();
          expect(response).toEqual({ user: mappedUser, connectedExternalAccountId: null });
        });
      });
      describe('and there is an external account in the session', () => {
        beforeEach(
          () =>
            new Promise((resolve, reject) => {
              req = httpMocks.createRequest({
                protocol: 'https',
                headers: { host: 'localhost' },
                session: { externalAccount: { _id: '8nTNn043zm7y02743zcn' } },
                body: { userId: 'cnztc5ztm41mx03z', verificationCode: '3xzrxzt43z0xtm1' },
                login: sandbox.stub().callsArg(1)
              });
              res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

              res.on('end', resolve);

              userService.verifyUser.resolves(dbUser);
              clientDataMappingService.mapWebsiteUser.returns(mappedUser);
              userService.recordUserLogIn.withArgs((req.body as { userId: string }).userId).resolves(dbUser);

              sut.handlePostUserRegistrationCompletion(req!, res).catch(reject);
            })
        );

        it('should set the status code on the response to 201', () => {
          expect(res.statusCode).toBe(201);
        });

        it('should call clientDataMappingService.mapWebsiteUser', () => {
          assert.calledWith(clientDataMappingService.mapWebsiteUser, dbUser);
        });

        it('should connect the external account with the newly created user', () => {
          assert.calledWith(externalAccountService.updateExternalAccountUserId, {
            externalAccountId: '8nTNn043zm7y02743zcn',
            userId: 'cnztc5ztm41mx03z'
          });
        });

        it('should remove the external account from the session', () => {
          expect(req.session.externalAccount).toBeNull();
        });

        it('should login the new user', () => {
          assert.calledWith(req.login as SinonStub, dbUser);
        });

        it('should return the result object', () => {
          const response = res._getData();
          expect(response).toEqual({ user: mappedUser, connectedExternalAccountId: '8nTNn043zm7y02743zcn' });
        });
      });
    });

    describe('when no pending user with the specified verification code exists', () => {
      beforeEach(() => {
        req = httpMocks.createRequest({
          protocol: 'https',
          headers: { host: 'localhost' },
          session: { externalAccount: null },
          body: { userId: 'cnztc5ztm41mx03z', verificationCode: '3xzrxzt43z0xtm1' },
          login: sandbox.stub().callsArg(1)
        });
        res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

        userService.verifyUser.resolves(null);
      });

      it('should throw a NotFound error', async () => {
        await expect(() => sut.handlePostUserRegistrationCompletion(req!, res)).rejects.toThrow(NotFound);
      });
    });
  });

  describe('handlePostUserAccount', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const mappedUser = {};

    describe('with all data correctly provided', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { email: 'test@test.com' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.updateUserAccount.resolves({ result: SAVE_USER_RESULT.success, user: {} });
            clientDataMappingService.mapWebsiteUser.returns(mappedUser);

            sut.handlePostUserAccount(req!, res).catch(reject);
          })
      );

      it('should call userService.updateUserAccount', () => {
        assert.calledWith(userService.updateUserAccount, { userId: 1234, email: 'test@test.com' });
      });

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should return the result object', () => {
        const response = res._getData();
        expect(response.result).toBe(SAVE_USER_RESULT.success);
        expect(response.user).toEqual(mappedUser);
      });
    });

    describe('when user creation fails', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { email: 'test@test.com' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.updateUserAccount.resolves({ result: SAVE_USER_RESULT.duplicateEmail, user: null });

            sut.handlePostUserAccount(req!, res).catch(reject);
          })
      );

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should not call clientDataMappingService.mapWebsiteUser', () => {
        assert.notCalled(clientDataMappingService.mapWebsiteUser);
      });

      it('should return the result object', () => {
        const response = res._getData();
        expect(response.result).toBe(SAVE_USER_RESULT.duplicateEmail);
        expect(response.user).toBe(null);
      });
    });
  });

  describe('handlePostUserProfile', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const mappedUser = { displayName: 'John Doe' };

    describe('with all data correctly provided', () => {
      const displayName = 'John Doe';
      const organization = 'Educandu';
      const profileOverview = 'About Educandu test user';
      const shortDescription = 'Educandu test user';

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { displayName, organization, profileOverview, shortDescription }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.updateUserProfile.resolves({});
            clientDataMappingService.mapWebsiteUser.returns(mappedUser);

            sut.handlePostUserProfile(req!, res).catch(reject);
          })
      );

      it('should call userService.updateUserProfile', () => {
        assert.calledWith(userService.updateUserProfile, {
          userId: 1234,
          displayName,
          organization,
          profileOverview,
          shortDescription
        });
      });

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should return the result object', () => {
        const response = res._getData();
        expect(response).toEqual({ user: mappedUser });
      });
    });

    describe('with invalid user id', () => {
      const displayName = 'John Doe';

      beforeEach(() => {
        req = httpMocks.createRequest({
          protocol: 'https',
          headers: { host: 'localhost' },
          user: { _id: 1234 },
          body: { displayName }
        });
        res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });
        userService.updateUserProfile.resolves(null);
      });

      it('should throw a not found error', async () => {
        await expect(() => sut.handlePostUserProfile(req!, res)).rejects.toThrowError(NotFound);
      });
    });
  });

  describe('handlePostUserPasswordResetRequest', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;

    describe('with known email', () => {
      const user = {
        displayName: 'johndoe',
        email: 'john.doe@gmail.com'
      };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { email: 'john.doe@gmail.com', password: 'hushhush' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.getActiveConfirmedUserByEmail.resolves(user);
            userService.createPasswordResetRequest.resolves({
              _id: 'resetRequestId',
              verificationCode: 'je8ghFD7Gg88jkdhfjkh48'
            });

            sut.handlePostUserPasswordResetRequest(req!, res).catch(reject);
          })
      );

      it('should call userService.createPasswordResetRequest', () => {
        assert.calledWith(userService.createPasswordResetRequest, user, 'hushhush');
      });

      it('should call mailService.sendPasswordResetEmail', () => {
        assert.calledWith(mailService.sendPasswordResetEmail, {
          email: user.email,
          displayName: user.displayName,
          verificationCode: 'je8ghFD7Gg88jkdhfjkh48'
        });
      });

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should return the passwordResetRequestId', () => {
        const response = res._getData();
        expect(response).toEqual({ passwordResetRequestId: 'resetRequestId' });
      });
    });

    describe('with known email of unconfirmed user', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { email: 'john.doe@gmail.com', password: 'hushhush' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.getActiveConfirmedUserByEmail.resolves(null);
            userService.createPasswordResetRequest.resolves({
              _id: 'resetRequestId',
              verificationCode: 'je8ghFD7Gg88jkdhfjkh48'
            });

            sut.handlePostUserPasswordResetRequest(req!, res).catch(reject);
          })
      );

      it('should no call userService.createPasswordResetRequest', () => {
        assert.notCalled(userService.createPasswordResetRequest);
      });

      it('should not call mailService.sendPasswordResetEmail', () => {
        assert.notCalled(mailService.sendPasswordResetEmail);
      });

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should return the empty result object', () => {
        const response = res._getData();
        expect(response).toEqual({});
      });
    });

    describe('with unknown email', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              user: { _id: 1234 },
              body: { email: 'john.doe@gmail.com' }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

            res.on('end', resolve);

            userService.getActiveConfirmedUserByEmail.resolves(null);

            sut.handlePostUserPasswordResetRequest(req!, res).catch(reject);
          })
      );

      it('should not call userService.createPasswordResetRequest', () => {
        assert.notCalled(userService.createPasswordResetRequest);
      });

      it('should not call mailService.sendPasswordResetEmail', () => {
        assert.notCalled(mailService.sendPasswordResetEmail);
      });

      it('should set the status code on the response to 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should return the empty result object', () => {
        const response = res._getData();
        expect(response).toEqual({});
      });
    });
  });

  describe('handlePostUserStorageReminder', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const serviceResponse = { reminders: [{ timestamp: new Date(), createdBy: '12345' }] };

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' },
            user: { _id: '12345' },
            params: { userId: 'abcde' }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

          res.on('end', resolve);

          userService.addUserStorageReminder.resolves(serviceResponse);

          sut.handlePostUserStorageReminder(req!, res).catch(reject);
        })
    );

    it('should call userService.addUserStorageReminder', () => {
      assert.calledWith(userService.addUserStorageReminder, 'abcde', { _id: '12345' });
    });

    it('should set the status code on the response to 201', () => {
      expect(res.statusCode).toBe(201);
    });

    it('should return the result object', () => {
      const response = res._getData();
      expect(response).toBe(serviceResponse);
    });
  });

  describe('handleDeleteAllUserStorageReminders', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const serviceResponse = { reminders: [{ timestamp: new Date(), createdBy: '12345' }] };

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' },
            user: { _id: '12345' },
            params: { userId: 'abcde' }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

          res.on('end', resolve);

          userService.deleteAllUserStorageReminders.resolves(serviceResponse);

          sut.handleDeleteAllUserStorageReminders(req!, res).catch(reject);
        })
    );

    it('should call userService.deleteAllUserStorageReminders', () => {
      assert.calledWith(userService.deleteAllUserStorageReminders, 'abcde');
    });

    it('should set the status code on the response to 200', () => {
      expect(res.statusCode).toBe(200);
    });

    it('should return the result object', () => {
      const response = res._getData();
      expect(response).toBe(serviceResponse);
    });
  });

  describe('handlePostFavorite', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const requestUser = {
      _id: 1234,
      favorites: []
    };
    const mappedUser = {
      ...requestUser,
      favorites: [
        {
          type: FAVORITE_TYPE.document,
          id: '4589ct29nr76n4x9214',
          setOn: new Date().toISOString()
        }
      ]
    };

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' },
            user: requestUser,
            body: { type: FAVORITE_TYPE.document, id: '4589ct29nr76n4x9214' }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

          res.on('end', resolve);

          userService.addFavorite.resolves();
          clientDataMappingService.mapWebsiteUser.returns(mappedUser);

          sut.handlePostFavorite(req!, res).catch(reject);
        })
    );

    it('should call userService.addFavorite', () => {
      assert.calledWith(userService.addFavorite, {
        type: FAVORITE_TYPE.document,
        id: '4589ct29nr76n4x9214',
        user: requestUser
      });
    });

    it('should set the status code on the response to 201', () => {
      expect(res.statusCode).toBe(201);
    });

    it('should return the result object', () => {
      const response = res._getData();
      expect(response).toBe(mappedUser);
    });
  });

  describe('handleDeleteFavorite', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const requestUser = {
      _id: 1234,
      favorites: [
        {
          type: FAVORITE_TYPE.document,
          id: '4589ct29nr76n4x9214',
          setOn: new Date()
        }
      ]
    };
    const mappedUser = {
      ...requestUser,
      favorites: []
    };

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' },
            user: requestUser,
            body: { type: FAVORITE_TYPE.document, id: '4589ct29nr76n4x9214' }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });

          res.on('end', resolve);

          userService.deleteFavorite.resolves();
          clientDataMappingService.mapWebsiteUser.returns(mappedUser);

          sut.handleDeleteFavorite(req!, res).catch(reject);
        })
    );

    it('should call userService.deleteFavorite', () => {
      assert.calledWith(userService.deleteFavorite, {
        type: FAVORITE_TYPE.document,
        id: '4589ct29nr76n4x9214',
        user: requestUser
      });
    });

    it('should set the status code on the response to 200', () => {
      expect(res.statusCode).toBe(200);
    });

    it('should return the result object', () => {
      const response = res._getData();
      expect(response).toBe(mappedUser);
    });
  });

  describe('handleDeleteAbortExternalAccountConnection', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;

    describe('when there is an externalAccount in the session', () => {
      beforeEach(
        () =>
          new Promise(resolve => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'localhost' },
              session: { externalAccount: {} }
            });
            res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });
            res.on('end', resolve);
            sut.handleDeleteAbortExternalAccountConnection(req!, res);
          })
      );
      it('should delete the externalAccount from the session', () => {
        expect(req.session).not.toHaveProperty('externalAccount');
      });
      it('should set the status code on the response to 204', () => {
        expect(res.statusCode).toBe(204);
      });
    });

    describe('when there is no externalAccount in the session', () => {
      beforeEach(() => {
        req = httpMocks.createRequest({
          protocol: 'https',
          headers: { host: 'localhost' },
          session: {}
        });
      });
      it('should throw BadRequest', async () => {
        await expect(() => sut.handleDeleteAbortExternalAccountConnection(req!, res)).toThrow(BadRequest);
      });
    });
  });

  describe('handleGetExternalUserAccounts', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const externalAccounts = [{ _id: 'original-account' }];
    const mappedExternalAccounts = [{ _id: 'mapped-account' }];

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });
          res.on('end', resolve);
          externalAccountService.getAllExternalAccounts.resolves(externalAccounts);
          clientDataMappingService.mapExternalAccountsForAdminArea.returns(mappedExternalAccounts);
          sut.handleGetExternalUserAccounts(req!, res).catch(reject);
        })
    );

    it('should call externalAccountService.getAllExternalAccounts', () => {
      assert.calledOnce(externalAccountService.getAllExternalAccounts);
    });

    it('should call clientDataMappingService.mapExternalAccountsForAdminArea', () => {
      assert.calledWith(clientDataMappingService.mapExternalAccountsForAdminArea, externalAccounts);
    });

    it('should set the status code on the response to 200', () => {
      expect(res.statusCode).toBe(200);
    });

    it('should return the external accounts', () => {
      expect(res._getData()).toEqual({ externalAccounts: mappedExternalAccounts });
    });
  });

  describe('handleDeleteExternalUserAccount', () => {
    let req: MockRequest<TestRequest>;
    let res: MockResponse<Response>;
    const externalAccountId = '23xjnzx7xtnxn8x1';

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'localhost' },
            params: { externalAccountId }
          });
          res = httpMocks.createResponse({ eventEmitter: events.EventEmitter });
          res.on('end', resolve);
          externalAccountService.deleteExternalAccount.withArgs({ externalAccountId }).resolves();
          sut.handleDeleteExternalUserAccount(req!, res).catch(reject);
        })
    );

    it('should call externalAccountService.deleteExternalAccount with the external account ID', () => {
      assert.calledWith(externalAccountService.deleteExternalAccount, { externalAccountId });
    });

    it('should set the status code on the response to 204', () => {
      expect(res.statusCode).toBe(204);
    });
  });
});

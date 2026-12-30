import type LockStore from '../stores/lock-store.ts';
import type Database from '../stores/database.ts';
import type { SinonStub } from 'sinon';
import type { Stubbed } from '../test-types.ts';
import type Cdn from '../stores/cdn.ts';
import { assert, createSandbox } from 'sinon';
import MaintenanceService from './maintenance-service.ts';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

describe('maintenance-service', () => {
  const sandbox = createSandbox();

  let sut: MaintenanceService;
  let cdn: Stubbed<Cdn>;
  let database: Database;
  let lockStore: LockStore;

  beforeAll(() => {
    cdn = {
      ensureDirectory: () => Promise.reject(new Error('not stubbed'))
    } as unknown as Stubbed<Cdn>;
    database = {
      runMigrationScripts: () => Promise.reject(new Error('not stubbed')),
      checkDb: () => Promise.reject(new Error('not stubbed'))
    } as unknown as Database;
    lockStore = {
      takeMaintenanceLock: () => Promise.reject(new Error('not stubbed')),
      releaseLock: () => Promise.reject(new Error('not stubbed'))
    } as unknown as LockStore;
    sut = new MaintenanceService(cdn, database, lockStore);
  });

  beforeEach(() => {
    sandbox.stub(cdn, 'ensureDirectory');
    sandbox.stub(database, 'runMigrationScripts');
    sandbox.stub(database, 'checkDb');
    sandbox.stub(lockStore, 'takeMaintenanceLock');
    sandbox.stub(lockStore, 'releaseLock');
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('runMaintenance', () => {
    describe('when no lock is taken', () => {
      beforeEach(async () => {
        (lockStore.takeMaintenanceLock as SinonStub).resolves({});
        (lockStore.releaseLock as SinonStub).resolves({});
        (database.runMigrationScripts as SinonStub).resolves();
        (database.checkDb as SinonStub).resolves();
        cdn.ensureDirectory.resolves();

        await sut.runMaintenance();
      });

      it('should have tried to take the lock', () => {
        assert.calledOnce(lockStore.takeMaintenanceLock as SinonStub);
      });

      it('should have released the lock', () => {
        assert.calledOnce(lockStore.releaseLock as SinonStub);
      });

      it('should have run the migrations', () => {
        assert.calledOnce(database.runMigrationScripts as SinonStub);
      });

      it('should have run the checks', () => {
        assert.calledOnce(database.checkDb as SinonStub);
      });

      it('should have created the initial CDN directories', () => {
        assert.callCount(cdn.ensureDirectory, 5);
      });
    });

    describe('when the lock is already taken on first try', () => {
      beforeEach(async () => {
        sandbox.stub(MaintenanceService, 'MAINTENANCE_LOCK_INTERVAL_IN_SEC').value(0);
        (lockStore.takeMaintenanceLock as SinonStub).onFirstCall().rejects({ code: 11000 }).onSecondCall().resolves({});

        (lockStore.releaseLock as SinonStub).resolves({});
        (database.runMigrationScripts as SinonStub).resolves();
        (database.checkDb as SinonStub).resolves();
        cdn.ensureDirectory.resolves();

        await sut.runMaintenance();
      });

      it('should have tried to take the lock twice', () => {
        assert.calledTwice(lockStore.takeMaintenanceLock as SinonStub);
      });

      it('should have released the lock once', () => {
        assert.calledOnce(lockStore.releaseLock as SinonStub);
      });

      it('should have run the migrations once', () => {
        assert.calledOnce(database.runMigrationScripts as SinonStub);
      });

      it('should have run the checks once', () => {
        assert.calledOnce(database.checkDb as SinonStub);
      });
    });

    describe('when an error occurs during migrations', () => {
      let caughtError: unknown;

      beforeEach(async () => {
        (lockStore.takeMaintenanceLock as SinonStub).resolves({});
        (lockStore.releaseLock as SinonStub).resolves({});
        (database.runMigrationScripts as SinonStub).rejects(new Error('Migration failed'));
        (database.checkDb as SinonStub).resolves();
        cdn.ensureDirectory.resolves();

        caughtError = null;
        try {
          await sut.runMaintenance();
        } catch (error) {
          caughtError = error;
        }
      });

      it('should have thrown an error', () => {
        expect(caughtError).toBeInstanceOf(Error);
      });

      it('should have tried to take the lock', () => {
        assert.calledOnce(lockStore.takeMaintenanceLock as SinonStub);
      });

      it('should have released the lock', () => {
        assert.calledOnce(lockStore.releaseLock as SinonStub);
      });

      it('should have tried run the migrations', () => {
        assert.calledOnce(database.runMigrationScripts as SinonStub);
      });

      it('should not have run the checks', () => {
        assert.notCalled(database.checkDb as SinonStub);
      });

      it('should not have created the initial CDN directories', () => {
        assert.notCalled(cdn.ensureDirectory);
      });
    });
  });
});

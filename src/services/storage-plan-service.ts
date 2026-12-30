import type { DbLock } from '../stores/lock-store.ts';
import httpErrors from 'http-errors';
import uniqueId from '../utils/unique-id.ts';
import UserStore from '../stores/user-store.ts';
import LockStore from '../stores/lock-store.ts';
import StoragePlanStore from '../stores/storage-plan-store.ts';

const { BadRequest } = httpErrors;

export default class StoragePlanService {
  static dependencies = [StoragePlanStore, UserStore, LockStore];

  lockStore: LockStore;
  userStore: UserStore;
  storagePlanStore: StoragePlanStore;

  constructor(storagePlanStore: StoragePlanStore, userStore: UserStore, lockStore: LockStore) {
    this.lockStore = lockStore;
    this.userStore = userStore;
    this.storagePlanStore = storagePlanStore;
  }

  getAllStoragePlans() {
    return this.storagePlanStore.getAllStoragePlans();
  }

  getAllStoragePlansWithAssignedUserCount() {
    return this.storagePlanStore.getAllStoragePlansWithAssignedUserCount();
  }

  getStoragePlanById(id: string) {
    return this.storagePlanStore.getStoragePlanById(id);
  }

  async createStoragePlan({ name, maxBytes }: { name: string; maxBytes: number }) {
    const storagePlan = {
      _id: uniqueId.create(),
      name,
      maxBytes
    };

    await this.storagePlanStore.saveStoragePlan(storagePlan);
    return storagePlan;
  }

  async updateStoragePlan(storagePlanId: string, { name, maxBytes }: { name: string; maxBytes: number }) {
    const updatedStoragePlan = {
      _id: storagePlanId,
      name,
      maxBytes
    };

    let lock: DbLock | null | undefined;
    try {
      lock = await this.lockStore.takeStoragePlanLock(storagePlanId);
      await this.storagePlanStore.saveStoragePlan(updatedStoragePlan);
    } finally {
      if (lock) {
        await this.lockStore.releaseLock(lock);
      }
    }

    return updatedStoragePlan;
  }

  async deleteStoragePlanById(storagePlanId: string) {
    let lock: DbLock | null | undefined;

    try {
      lock = await this.lockStore.takeStoragePlanLock(storagePlanId);
      const usersExist = await this.userStore.checkUsersWithStoragePlanExistByStoragePlanId(storagePlanId);
      if (usersExist) {
        throw new BadRequest('Storage plan cannot be deleted because it is still in use');
      }

      await this.storagePlanStore.deleteStoragePlanById(storagePlanId);
    } finally {
      if (lock) {
        await this.lockStore.releaseLock(lock);
      }
    }
  }
}

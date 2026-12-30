import type { Collection } from 'mongodb';
import Database, { type Projected, type StoreOptions } from './database.ts';

const cdnResourceUsageMetadataProjection = {
  _id: 1
};

type CdnResourceUsageMetadata = Projected<DbSetting, typeof cdnResourceUsageMetadataProjection>;

export type DbSetting = {
  _id: string;
  value: unknown;
  cdnResources: string[];
};

class SettingStore {
  static dependencies = [Database];

  collection: Collection<DbSetting>;

  constructor(db: Database) {
    this.collection = db.settings;
  }

  getAllSettingIds({ session }: StoreOptions = {}) {
    return this.collection.distinct('_id', {}, { session });
  }

  getSettingById(settingId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: settingId }, { session });
  }

  getAllSettings() {
    return this.collection.find({}).toArray();
  }

  getAllCdnResourcesReferencedFromSettings() {
    return this.collection.distinct('cdnResources');
  }

  getAllSettingsByReferencedCdnResourceName(cdnResourceName: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<CdnResourceUsageMetadata>(
        { cdnResources: cdnResourceName },
        { projection: cdnResourceUsageMetadataProjection, session }
      )
      .toArray();
  }

  saveSetting(setting: DbSetting, { session }: StoreOptions = {}) {
    return this.collection.replaceOne({ _id: setting._id }, setting, { session, upsert: true });
  }

  saveSettings(settings: DbSetting[], { session }: StoreOptions = {}) {
    return Promise.all(
      settings.map(setting => {
        return this.collection.replaceOne({ _id: setting._id }, setting, { session, upsert: true });
      })
    );
  }
}

export default SettingStore;

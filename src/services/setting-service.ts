import type { DbSetting } from '../stores/setting-store.ts';
import SettingStore from '../stores/setting-store.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import GithubFlavoredMarkdown from '../common/github-flavored-markdown.ts';
import { consolidateCdnResourcesForSaving } from '../utils/cdn-resource-utils.ts';

// The texts by language
type ConsentText = Record<string, string>;

// The texts by plugin type and language
type PluginsHelpTexts = Record<string, Record<string, string>>;

class SettingService {
  static dependencies = [SettingStore, TransactionRunner, GithubFlavoredMarkdown];

  settingStore: SettingStore;
  transactionRunner: TransactionRunner;
  githubFlavoredMarkdown: GithubFlavoredMarkdown;

  constructor(
    settingStore: SettingStore,
    transactionRunner: TransactionRunner,
    githubFlavoredMarkdown: GithubFlavoredMarkdown
  ) {
    this.settingStore = settingStore;
    this.transactionRunner = transactionRunner;
    this.githubFlavoredMarkdown = githubFlavoredMarkdown;
  }

  async getAllSettings() {
    const settings = await this.settingStore.getAllSettings();
    return Object.fromEntries(settings.map(({ _id, value }) => [_id, value]));
  }

  async getPluginHelpText({ pluginType, language }: { pluginType: string; language: string }) {
    const setting = await this.settingStore.getSettingById('pluginsHelpTexts');
    const helpTexts = new Map(Object.entries((setting?.value ?? {}) as PluginsHelpTexts));
    return helpTexts.get(pluginType)?.[language] || null;
  }

  saveSettings(settings: Record<string, unknown>) {
    const updatedSettings = Object.entries(settings).map(([_id, value]) => ({
      _id,
      value,
      cdnResources: this._extractCdnResources({ _id, value })
    }));

    return this.settingStore.saveSettings(updatedSettings);
  }

  async consolidateCdnResources(settingId: string) {
    await this.transactionRunner.run(async session => {
      const setting = await this.settingStore.getSettingById(settingId, { session });
      const consolidatedSetting = { ...setting!, cdnResources: this._extractCdnResources(setting!) };
      await this.settingStore.saveSetting(consolidatedSetting, { session });
    });
  }

  _extractCdnResources({ _id, value }: Pick<DbSetting, '_id' | 'value'>) {
    switch (_id) {
      case 'consentText':
        return this._getFlattenedCdnResources(Object.values(value as ConsentText));
      case 'pluginsHelpTexts':
        return this._getFlattenedCdnResources(
          Object.values(value as PluginsHelpTexts).flatMap(plugin => Object.values(plugin))
        );
      default:
        return [];
    }
  }

  _getFlattenedCdnResources(texts: string[]) {
    const rawCdnResources = texts.flatMap(text => this.githubFlavoredMarkdown.extractCdnResources(text));
    return consolidateCdnResourcesForSaving(rawCdnResources);
  }
}

export default SettingService;

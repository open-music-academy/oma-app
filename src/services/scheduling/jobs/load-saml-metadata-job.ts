import type { SimpleIntervalSchedule } from 'toad-scheduler';
import type { IntervalBasedJob } from '../job-types.ts';
import SamlConfigService from '../../saml-config-service.ts';

export default class LoadSamlMetadataJob implements IntervalBasedJob {
  static dependencies = [SamlConfigService];

  name: string;
  schedule: SimpleIntervalSchedule;
  preventOverrun: boolean;
  samlConfigService: SamlConfigService;

  constructor(samlConfigService: SamlConfigService) {
    this.preventOverrun = true;
    this.name = 'load-saml-metadata';
    this.samlConfigService = samlConfigService;
    this.schedule = { minutes: 60, runImmediately: true };
  }

  process() {
    return this.samlConfigService.resolveIdentityProviderMetadata();
  }
}

import HttpClient from './http-client.ts';

class SettingsApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getSettings() {
    return this.httpClient.get('/api/v1/settings', { responseType: 'json' }).then(res => res.data);
  }

  getPluginHelpText({ pluginType, language }: { pluginType: string; language: string }) {
    return this.httpClient
      .get(`/api/v1/settings/plugin-help-texts/${encodeURIComponent(pluginType)}`, {
        params: { language },
        responseType: 'json'
      })
      .then(res => res.data);
  }

  saveSettings({ settings }: { settings: Record<string, unknown> }) {
    return this.httpClient.post('/api/v1/settings', { settings }, { responseType: 'json' }).then(res => res.data);
  }
}

export default SettingsApiClient;

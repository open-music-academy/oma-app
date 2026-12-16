import { ObjectId } from 'mongodb';
import dayjs from 'dayjs';
import ServerConfig from '../bootstrap/server-config.js';
import SearchRequestStore from '../stores/search-request-store.js';

class SearchRequestService {
  static dependencies = [SearchRequestStore, ServerConfig];

  constructor(searchRequestStore, serverConfig) {
    this.searchRequestStore = searchRequestStore;
    this.serverConfig = serverConfig;
  }

  async createSearchRequest({ query, documentMatchCount, mediaLibraryItemMatchCount }) {
    const registeredOn = new Date();
    const expiresOn = dayjs(registeredOn).add(this.serverConfig.searchRequestExpiryTimeoutInDays, 'days').toDate();

    const newSearchRequest = {
      _id: new ObjectId(),
      query,
      documentMatchCount,
      mediaLibraryItemMatchCount,
      registeredOn,
      expiresOn
    };

    await this.searchRequestStore.saveSearchRequest(newSearchRequest);

    return newSearchRequest;
  }
}

export default SearchRequestService;

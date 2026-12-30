import { ObjectId } from 'mongodb';
import dayjs from 'dayjs';
import ServerConfig from '../bootstrap/server-config.ts';
import SearchRequestStore from '../stores/search-request-store.ts';

class SearchRequestService {
  static dependencies = [SearchRequestStore, ServerConfig];

  searchRequestStore: SearchRequestStore;
  serverConfig: ServerConfig;

  constructor(searchRequestStore: SearchRequestStore, serverConfig: ServerConfig) {
    this.searchRequestStore = searchRequestStore;
    this.serverConfig = serverConfig;
  }

  async createSearchRequest({
    query,
    documentMatchCount,
    mediaLibraryItemMatchCount
  }: {
    query: string;
    documentMatchCount: number;
    mediaLibraryItemMatchCount: number;
  }) {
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

import type { Request, Response, Router } from 'express';
import Database from '../stores/database.ts';
import AmbService from '../services/amb-service.ts';
import requestUtils from '../utils/request-utils.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import needsApiKey from '../domain/needs-api-key-middleware.ts';

class AmbController {
  static dependencies = [ServerConfig, AmbService, Database];

  serverConfig: ServerConfig;
  ambService: AmbService;
  database: Database;

  constructor(serverConfig: ServerConfig, ambService: AmbService, database: Database) {
    this.serverConfig = serverConfig;
    this.ambService = ambService;
    this.database = database;
  }

  async handleGetAmbMetadata(req: Request, res: Response) {
    const { hostInfo } = requestUtils.expressReqToRequest(req);
    const metadata = await this.ambService.getDocumentsAmbMetadata({ origin: hostInfo.origin });
    return res.send(metadata);
  }

  registerApi(router: Router) {
    const expectedApiKey = this.serverConfig.ambConfig?.apiKey || null;
    if (expectedApiKey) {
      router.get('/api/v1/amb/metadata', needsApiKey(expectedApiKey), (req, res) =>
        this.handleGetAmbMetadata(req, res)
      );
    }
  }
}

export default AmbController;

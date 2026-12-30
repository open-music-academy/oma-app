import http, { type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import httpProxy from 'http-proxy';
import { noop } from './helpers.ts';

type ProxiedRequest = IncomingMessage & { targetIndex?: string };
type OnProxy = (params: { index: number; target: string; req: IncomingMessage }) => void;

export class LoadBalancer {
  port: number;
  targets: string[];
  onProxy: OnProxy;
  _cursor: number;
  _proxy: httpProxy<IncomingMessage, ServerResponse> | null;
  _server: Server | null;

  constructor({ port, targets, onProxy = noop }: { port: number; targets: string[]; onProxy?: OnProxy }) {
    this.port = port;
    this.targets = targets;
    this.onProxy = onProxy;
    this._cursor = targets.length - 1;
    this._proxy = null;
    this._server = null;
  }

  _getNextTarget() {
    const nextIndex = (this._cursor + 1) % this.targets.length;
    this._cursor = nextIndex;
    return { index: nextIndex, target: this.targets[nextIndex] };
  }

  start() {
    this._proxy = httpProxy.createProxyServer({});
    this._proxy.on('proxyRes', (proxyRes, req) => {
      proxyRes.headers['x-proxy-target'] = (req as ProxiedRequest).targetIndex;
    });
    return new Promise<void>((resolve, reject) => {
      this._server = http.createServer((req: ProxiedRequest, res) => {
        const { index, target } = this._getNextTarget();
        req.targetIndex = `#${index}`;
        this.onProxy({ index, target, req });
        this._proxy!.web(req, res, { target });
      });
      this._server.listen(this.port, (err?: Error) => (err ? reject(err) : resolve()));
    });
  }

  async stop() {
    await new Promise<void>((resolve, reject) => {
      this._server!.close(err => (err ? reject(err) : resolve()));
    });
    this._proxy = null;
    this._server = null;
  }
}

import type { Request } from 'express';
import cloneDeep from './clone-deep.ts';
import fastSafeStringifyNs from 'fast-safe-stringify';

// The types describe the default export of an ES module, but the import is the function itself
const fastSafeStringify = fastSafeStringifyNs as unknown as typeof fastSafeStringifyNs.default;

const requestPropsToSerialize = [
  'aborted',
  'httpVersion',
  'complete',
  'headers',
  'trailers',
  'statusCode',
  'statusMessage',
  'method',
  'url',
  'query',
  'originalUrl',
  'protocol',
  'secure',
  'ip',
  'ips',
  'subdomains',
  'path',
  'hostname',
  'fresh',
  'stale',
  'xhr',
  'body',
  'cookies',
  'params',
  'query',
  'route',
  'signedCookies',
  'originalUrl',
  'baseUrl'
];

function getHostInfo(req: Request) {
  const proto = req.protocol;
  const host = req.headers.host!;
  const origin = `${proto}://${host}`;
  const domain = host.split(':')[0];
  return { proto, host, origin, domain };
}

function expressReqToRequest(req: Request) {
  return {
    ip: req.ip,
    path: req.path,
    protocol: req.protocol,
    originalUrl: req.originalUrl,
    query: cloneDeep(req.query),
    hostInfo: getHostInfo(req),
    useragent: req.useragent,
    timestamp: new Date().toISOString()
  };
}

function requestToPlainObject(req: Request) {
  // biome-ignore lint/suspicious/noExplicitAny: the values are whatever the request contains
  const result: Record<string, any> = {};

  for (const propName of requestPropsToSerialize) {
    const value = req[propName as keyof Request];
    if (typeof value !== 'undefined') {
      result[propName] = typeof value === 'object' && value !== null ? JSON.parse(fastSafeStringify(value)) : value;
    }
  }

  if (result.cookies) {
    delete result.cookies.request;
    delete result.cookies.response;
  }

  return result;
}

export default {
  getHostInfo,
  expressReqToRequest,
  requestToPlainObject
};

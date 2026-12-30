import httpErrors from 'http-errors';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

const { Forbidden } = httpErrors;

function checkApiKey(expectedApiKey: string, req: Request, _res: Response, next: NextFunction) {
  return req.get('x-api-key') !== expectedApiKey ? next(new Forbidden()) : next();
}

function needsApiKey(expectedApiKey: string): RequestHandler {
  return checkApiKey.bind(null, expectedApiKey);
}

export default needsApiKey;

import httpErrors from 'http-errors';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

const { Unauthorized } = httpErrors;

function requestHandler(req: Request, _res: Response, next: NextFunction) {
  return req.isAuthenticated() ? next() : next(new Unauthorized());
}

function needsAuthentication(): RequestHandler {
  return requestHandler;
}

export default needsAuthentication;

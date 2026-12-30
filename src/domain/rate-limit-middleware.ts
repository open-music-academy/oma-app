import httpErrors from 'http-errors';
import type { Request, RequestHandler } from 'express';

const { TooManyRequests } = httpErrors;

type RateLimitOptions = {
  maxRequests: number;
  expiresInMs: number;
  service: {
    incrementCount(params: { req: Request; expiresInMs: number; maxRequests: number }): Promise<number>;
  };
};

function createRateLimitMiddleware({ maxRequests, expiresInMs, service }: RateLimitOptions): RequestHandler {
  return async function rateLimitMiddleware(req, _res, next) {
    try {
      const newCount = await service.incrementCount({ req, expiresInMs, maxRequests });
      return newCount === maxRequests ? next(new TooManyRequests()) : next();
    } catch (error) {
      return next(error);
    }
  };
}

export default createRateLimitMiddleware;

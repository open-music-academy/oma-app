import type { ZodType } from 'zod';
import type { RequestHandler } from 'express';
import { validate } from './validation.ts';

type ValidatedPart = 'params' | 'query' | 'body';

// A valid value is passed on as it is. A validation error reaches the error handler as { error, value, type },
// which answers with status 400.
function validateRequestPart(type: ValidatedPart, schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const value = req[type];
    try {
      validate(value, schema);
    } catch (error) {
      next({ error, value, type });
      return;
    }
    next();
  };
}

export function validateParams(schema: ZodType) {
  return validateRequestPart('params', schema);
}

export function validateQuery(schema: ZodType) {
  return validateRequestPart('query', schema);
}

export function validateBody(schema: ZodType): RequestHandler {
  const validateRequestBody = validateRequestPart('body', schema);
  return (req, res, next) => {
    // Express leaves the body undefined when the request has none or it is of another type than the parser's
    req.body ??= {};
    return validateRequestBody(req, res, next);
  };
}

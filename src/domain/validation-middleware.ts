import type { Schema } from 'joi';
import type { RequestHandler } from 'express';
import { defaultValidationOptions } from './validation.js';

type ValidatedPart = 'params' | 'query' | 'body';

// The options neither convert values nor add defaults, so a valid value is passed on as it is. A validation error
// reaches the error handler as { error, value, type }, which answers with status 400.
function validateRequestPart(type: ValidatedPart, schema: Schema): RequestHandler {
  return (req, _res, next) => {
    const result = schema.validate(req[type], defaultValidationOptions);
    return result.error ? next({ ...result, type }) : next();
  };
}

export function validateParams(schema: Schema) {
  return validateRequestPart('params', schema);
}

export function validateQuery(schema: Schema) {
  return validateRequestPart('query', schema);
}

export function validateBody(schema: Schema): RequestHandler {
  const validate = validateRequestPart('body', schema);
  return (req, res, next) => {
    // Express leaves the body undefined when the request has none or it is of another type than the parser's
    req.body ??= {};
    return validate(req, res, next);
  };
}

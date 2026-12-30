import httpErrors from 'http-errors';
import { hasUserPermission, type Permission } from './permissions.ts';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

type ConditionalPermission = {
  value: Permission;
  // The permission is only required if the condition is true for the request
  condition?: ((req: Request) => boolean) | null;
};

const { Unauthorized, Forbidden } = httpErrors;

function evaluatePermission(
  permission: Permission | ConditionalPermission,
  req: Request,
  _res: Response,
  next: NextFunction
) {
  let value: Permission;
  let condition: ConditionalPermission['condition'];
  if (permission && typeof permission === 'object') {
    value = permission.value;
    condition = permission.condition;
  } else {
    value = permission;
    condition = null;
  }

  if (condition && !condition(req)) {
    return next();
  }

  if (!req.isAuthenticated()) {
    return next(new Unauthorized());
  }

  if (!hasUserPermission(req.user, value)) {
    const forbidden = new Forbidden();
    forbidden.requiredPermission = value;
    return next(forbidden);
  }

  return next();
}

function needsPermission(permission: Permission | ConditionalPermission): RequestHandler {
  return evaluatePermission.bind(null, permission);
}

export default needsPermission;

import type { Request } from 'express';
import md5 from 'md5';
import uniqueId from './unique-id.ts';

export function generateSessionId(req: Pick<Request, 'ip'>) {
  return `${md5(req.ip!).slice(0, 4)}${uniqueId.create(4)}`;
}

export function isSessionValid(req: Request, serverConfig: { xRoomsAuthSecret: string | null }) {
  if (!req.session) {
    return true;
  }

  const xRoomsAuthSecret = req.get('x-rooms-auth-secret');
  if (!!xRoomsAuthSecret && xRoomsAuthSecret === serverConfig.xRoomsAuthSecret) {
    return true;
  }

  return req.session.id.slice(0, 4) === md5(req.ip!).slice(0, 4);
}

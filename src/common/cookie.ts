import cookie from 'js-cookie';
import { COOKIE_SAME_SITE_POLICY } from '../domain/constants.ts';

const LONG_LASTING_COOKIE_EXPIRATION_TIME_IN_MS = 365 * 24 * 60 * 60 * 1000;

export function getLongLastingExpirationDateFromNow() {
  return new Date(new Date().getTime() + LONG_LASTING_COOKIE_EXPIRATION_TIME_IN_MS);
}

export function getCookie(name: string) {
  return cookie.get(name);
}

export function setLongLastingCookie(name: string, value: string) {
  cookie.set(name, value, { expires: getLongLastingExpirationDateFromNow(), sameSite: COOKIE_SAME_SITE_POLICY });
}

export function setSessionCookie(name: string, value: string) {
  cookie.set(name, value, { sameSite: COOKIE_SAME_SITE_POLICY });
}

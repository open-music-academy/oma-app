import md5 from 'md5';
import { AVATAR_SIZE } from '../domain/constants.ts';

// Copied from: https://urlregex.com/
const URL_REGEX =
  /((([A-Za-z]{3,9}:(?:\/\/)?)(?:[-;:&=+$,\w]+@)?[A-Za-z0-9.-]+|(?:www\.|[-;:&=+$,\w]+@)[A-Za-z0-9.-]+)((?:\/[+~%/.\w\-_]*)?\??(?:[-+=&;%@.\w_]*)#?(?:[.!/\\\w]*))?)/;

function ensureTrailingSlash(path: unknown) {
  const basePath = String(path).replace(/\/*$/, '');
  return basePath ? `${basePath}/` : '';
}

function removeTrailingSlashes(path: unknown) {
  return String(path).replace(/\/*$/, '');
}

function removeLeadingSlashes(path: unknown) {
  return String(path).replace(/^\/*/, '');
}

function encodeURIParts(path: string | null | undefined) {
  return (path || '')
    .split('/')
    .map(x => encodeURIComponent(x))
    .join('/');
}

function composeQueryString(keyValueMap: Record<string, unknown>) {
  const cleanedUpKeyValuePairs = Object.entries(keyValueMap)
    .filter(([, value]) => typeof value !== 'undefined' && value !== null)
    .map(([key, value]) => [key, value instanceof Date ? value.toISOString() : (value as object).toString()]);

  return new URLSearchParams(cleanedUpKeyValuePairs).toString();
}

function createFullyQualifiedUrl(pathname: string) {
  const url = new URL(document.location.href);
  url.pathname = pathname;
  url.search = '';
  return url.href;
}

function concatParts(...parts: unknown[]) {
  const nonEmptyParts = parts.map(part => (part as object | null | undefined)?.toString() || '').filter(part => part);
  return nonEmptyParts.length
    ? nonEmptyParts.reduce((prev, next) => `${removeTrailingSlashes(prev)}/${removeLeadingSlashes(next)}`)
    : '';
}

function splitAtExtension(pathOrUrl: string | null | undefined) {
  const sanitizedUrl = (pathOrUrl || '').trim();
  const matches = sanitizedUrl.match(/^(.*[^/])(\.[^./]+)$/i);
  return matches ? { baseName: matches[1], extension: matches[2] } : { baseName: sanitizedUrl, extension: '' };
}

function getFileName(pathOrUrl: string | null | undefined) {
  const sanitizedUrl = (pathOrUrl || '').trim();
  return sanitizedUrl.split('/').pop()!;
}

function createRedirectUrl(path: string, redirect: string) {
  return `${path}?redirect=${encodeURIComponent(redirect)}`;
}

function isFullyQualifiedUrl(pathOrUrl: string | null | undefined): pathOrUrl is string {
  return /^\w+?:\//.test(pathOrUrl as string);
}

function isValidUrl(url: string) {
  return URL_REGEX.test(url);
}

function ensureIsFullyQualifiedUrl(pathOrUrl: string, fallbackBase?: string) {
  return isFullyQualifiedUrl(pathOrUrl) ? pathOrUrl : new URL(pathOrUrl, fallbackBase).href;
}

// Without an email address, Gravatar shows its default picture ("mp": a person's outline)
function getGravatarUrl(userEmail: string | null | undefined, size = AVATAR_SIZE) {
  const hash = md5(userEmail?.trim().toLowerCase() ?? 'unspecified');
  return `//www.gravatar.com/avatar/${hash}?s=${size}&d=mp`;
}

export default {
  ensureTrailingSlash,
  removeTrailingSlashes,
  removeLeadingSlashes,
  encodeURIParts,
  composeQueryString,
  createFullyQualifiedUrl,
  concatParts,
  splitAtExtension,
  getFileName,
  createRedirectUrl,
  isFullyQualifiedUrl,
  ensureIsFullyQualifiedUrl,
  getGravatarUrl,
  isValidUrl
};

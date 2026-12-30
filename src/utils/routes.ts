import urlUtils from './url-utils.ts';
import escapeStringRegexp from 'escape-string-regexp';

const homePath = '/';
const adminPath = '/admin';
const loginPath = '/login';
const logoutPath = '/logout';
const searchPath = '/search';
const batchesPath = '/batches';
const registerPath = '/register';
const dashboardPath = '/dashboard';
const statisticsPath = '/statistics';
const resetPasswordPath = '/reset-password';
const contentManagementPath = '/content-management';
const recentContributionsPath = '/recent-contributions';
const connectExternalAccountPath = '/connect-external-account';

const apiPrefix = '/api/';
const docsPrefix = '/docs/';
const roomsPrefix = '/rooms/';
const revisionPrefix = '/revs/';
const comparisonPrefix = '/comparison/';
const userProfilePrefix = '/user-profile/';
const documentInputPrefix = '/doc-inputs/';
const mediaLibraryPrefix = '/media-library/';
const samlAuthLoginPrefix = '/saml-auth/login/';
const documentCategoriesPrefix = '/document-categories/';
const samlAuthLoginCallbackPrefix = '/saml-auth/login-callback/';
const roomMembershipConfirmationPrefix = '/room-membership-confirmation/';

type SearchUrlParams = {
  query?: string | null;
  tags?: string[] | null;
  type?: string;
  text?: string | null;
  sorting?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
};

const docPageRegex = new RegExp(`^(?:${escapeStringRegexp(docsPrefix)})([a-zA-Z0-9]+)\\b`, 'i');

function getUserProfileUrl(id: string) {
  return urlUtils.concatParts(userProfilePrefix, encodeURIComponent(id));
}

function getDocUrl({
  id,
  slug,
  view,
  templateDocumentId
}: {
  id: string;
  slug?: string | null;
  view?: string | null;
  templateDocumentId?: string | null;
}) {
  const idAndSlugPart = urlUtils.concatParts(encodeURIComponent(id), urlUtils.encodeURIParts(slug));

  const url = urlUtils.concatParts(docsPrefix, idAndSlugPart);
  const queryString = urlUtils.composeQueryString({ view, templateDocumentId });
  return queryString ? `${url}?${queryString}` : url;
}

function getDocumentInputUrl(documentInputId: string) {
  return urlUtils.concatParts(documentInputPrefix, documentInputId);
}

function getDocumentCategoryUrl({ id, slug }: { id: string; slug?: string | null }) {
  return urlUtils.concatParts(documentCategoriesPrefix, encodeURIComponent(id), urlUtils.encodeURIParts(slug));
}

function getDocumentRevisionUrl(revisionId: string) {
  return urlUtils.concatParts(revisionPrefix, revisionId);
}

function getDocumentRevisionComparisonUrl({
  documentId,
  oldId,
  newId
}: {
  documentId: string;
  oldId: string;
  newId?: string | null;
}) {
  const queryString = urlUtils.composeQueryString({ oldId, newId });
  return `${urlUtils.concatParts(comparisonPrefix, documentId)}?${queryString}`;
}

function getRecentContributionsUrl({ tab, page, pageSize }: { tab?: string; page?: number; pageSize?: number } = {}) {
  const queryString = urlUtils.composeQueryString({ tab, page, pageSize });
  return queryString ? `${recentContributionsPath}?${queryString}` : recentContributionsPath;
}

function getContentManagementUrl(tab?: string | null, params?: Record<string, unknown>) {
  const queryString = urlUtils.composeQueryString({ tab, ...params });
  return queryString ? `${contentManagementPath}?${queryString}` : contentManagementPath;
}

function getStatisticsUrl(tab?: string | null, params?: Record<string, unknown>) {
  const queryString = urlUtils.composeQueryString({ tab, ...params });
  return queryString ? `${statisticsPath}?${queryString}` : statisticsPath;
}

function getAdminUrl({ tab }: { tab?: string } = {}) {
  const queryString = urlUtils.composeQueryString({ tab });
  return queryString ? `${adminPath}?${queryString}` : adminPath;
}

function getBatchUrl(id: string) {
  return urlUtils.concatParts(batchesPath, id);
}

function getRoomMembershipConfirmationUrl(token: string) {
  return urlUtils.concatParts(roomMembershipConfirmationPrefix, token);
}

function getDefaultLoginRedirectUrl() {
  return dashboardPath;
}

function getDefaultLogoutRedirectUrl() {
  return homePath;
}

function getHomeUrl(language: string | null = null) {
  return language ? `${homePath}?language=${encodeURIComponent(language)}` : homePath;
}

function getLoginUrl({
  currentUrl,
  suppressRedirect = false
}: {
  currentUrl?: string | null;
  suppressRedirect?: boolean;
}) {
  const redirect = suppressRedirect || currentUrl === homePath ? null : currentUrl;
  return redirect ? urlUtils.createRedirectUrl(loginPath, redirect) : loginPath;
}

function getLogoutUrl() {
  return logoutPath;
}

function getDashboardUrl({ tab }: { tab?: string } = {}) {
  const queryString = urlUtils.composeQueryString({ tab });
  return queryString ? `${dashboardPath}?${queryString}` : dashboardPath;
}

function getRegisterUrl() {
  return registerPath;
}

function getResetPasswordUrl() {
  return resetPasswordPath;
}

function getConnectExternalAccountPath(redirect: string | null = null) {
  return redirect ? urlUtils.createRedirectUrl(connectExternalAccountPath, redirect) : connectExternalAccountPath;
}

function getSearchUrl({ query, tags, type, text, sorting, direction, page, pageSize }: SearchUrlParams) {
  const queryString = urlUtils.composeQueryString({
    query: (query || '').trim(),
    tags: (tags || []).filter(tag => tag).join(','),
    type,
    text: (text || '').trim(),
    sorting,
    direction,
    page,
    pageSize
  });

  return `${searchPath}?${queryString}`;
}

function getRoomUrl({ id, slug, tab }: { id: string; slug?: string | null; tab?: string }) {
  const queryString = urlUtils.composeQueryString({ tab });
  const path = urlUtils.concatParts(roomsPrefix, encodeURIComponent(id), urlUtils.encodeURIParts(slug));
  return queryString ? `${path}?${queryString}` : path;
}

function getDocIdIfDocUrl(url: string) {
  const documentId = url.match(docPageRegex)?.[1];
  return documentId || null;
}

function getSamlAuthLoginPath(providerKey: string, redirect: string | null = null) {
  const fullPath = urlUtils.concatParts(samlAuthLoginPrefix, encodeURIComponent(providerKey));
  return redirect ? urlUtils.createRedirectUrl(fullPath, redirect) : fullPath;
}

function getSamlAuthLoginCallbackPath(providerKey: string) {
  return urlUtils.concatParts(samlAuthLoginCallbackPrefix, encodeURIComponent(providerKey));
}

function getMediaLibraryItemUrl(mediaLibraryItemId: string) {
  return urlUtils.concatParts(mediaLibraryPrefix, mediaLibraryItemId);
}

function isApiPath(path: string) {
  return path.startsWith(apiPrefix);
}

function isResetPasswordPath(path: string) {
  return path === resetPasswordPath;
}

function isConnectExternalAccountPath(path: string) {
  return path === connectExternalAccountPath;
}

export default {
  getUserProfileUrl,
  getContentManagementUrl,
  getStatisticsUrl,
  getDocUrl,
  getDocumentInputUrl,
  getDocumentCategoryUrl,
  getDocumentRevisionUrl,
  getDocumentRevisionComparisonUrl,
  getRoomUrl,
  getAdminUrl,
  getRoomMembershipConfirmationUrl,
  getDefaultLoginRedirectUrl,
  getDefaultLogoutRedirectUrl,
  getHomeUrl,
  getLoginUrl,
  getLogoutUrl,
  getDashboardUrl,
  getRegisterUrl,
  getResetPasswordUrl,
  getConnectExternalAccountPath,
  getSearchUrl,
  getBatchUrl,
  getDocIdIfDocUrl,
  getSamlAuthLoginPath,
  getSamlAuthLoginCallbackPath,
  getMediaLibraryItemUrl,
  getRecentContributionsUrl,
  isApiPath,
  isResetPasswordPath,
  isConnectExternalAccountPath
};

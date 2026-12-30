// URL builders for the app's pages. Arguments are entries of the fixture (see getFixture()).

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const docUrl = doc => `/docs/${doc._id}/${doc.slug}`;
export const docEditUrl = doc => `/docs/${doc._id}/${doc.slug}?view=edit`;
export const docInputsUrl = documentInputId => `/doc-inputs/${documentInputId}`;
export const revisionUrl = revisionId => `/revs/${revisionId}`;
export const comparisonUrl = (documentId, oldId, newId) => `/comparison/${documentId}?oldId=${oldId}&newId=${newId}`;
export const roomUrl = (room, tab = null) => `/rooms/${room._id}/${room.slug}${tab ? `?tab=${tab}` : ''}`;
export const categoryUrl = category => `/document-categories/${category._id}`;
export const mediaLibraryItemUrl = item => `/media-library/${item._id}`;
export const userProfileUrl = user => `/user-profile/${user._id}`;
export const dashboardUrl = (tab = null) => `/dashboard${tab ? `?tab=${tab}` : ''}`;
export const adminUrl = (tab = null) => `/admin${tab ? `?tab=${tab}` : ''}`;
export const searchUrl = query => `/search?query=${encodeURIComponent(query)}`;

// The app redirects anonymous users to the login page and keeps the original target.
export const loginRedirectPattern = target =>
  new RegExp(`/login\\?redirect=${escapeRegExp(encodeURIComponent(target))}$`);

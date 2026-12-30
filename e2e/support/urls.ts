// URL builders for the app's pages. Arguments are entries of the fixture (see getFixture()).

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type DocumentRef = { _id: string; slug: string };
type RoomRef = { _id: string; slug: string };

export const docUrl = (doc: DocumentRef) => `/docs/${doc._id}/${doc.slug}`;
export const docEditUrl = (doc: DocumentRef) => `/docs/${doc._id}/${doc.slug}?view=edit`;
export const docInputsUrl = (documentInputId: string) => `/doc-inputs/${documentInputId}`;
export const revisionUrl = (revisionId: string) => `/revs/${revisionId}`;
export const comparisonUrl = (documentId: string, oldId: string, newId: string) =>
  `/comparison/${documentId}?oldId=${oldId}&newId=${newId}`;
export const roomUrl = (room: RoomRef, tab: string | null = null) =>
  `/rooms/${room._id}/${room.slug}${tab ? `?tab=${tab}` : ''}`;
export const categoryUrl = (category: { _id: string }) => `/document-categories/${category._id}`;
export const mediaLibraryItemUrl = (item: { _id: string }) => `/media-library/${item._id}`;
export const userProfileUrl = (user: { _id: string }) => `/user-profile/${user._id}`;
export const dashboardUrl = (tab: string | null = null) => `/dashboard${tab ? `?tab=${tab}` : ''}`;
export const adminUrl = (tab: string | null = null) => `/admin${tab ? `?tab=${tab}` : ''}`;
export const searchUrl = (query: string) => `/search?query=${encodeURIComponent(query)}`;

// The app redirects anonymous users to the login page and keeps the original target.
export const loginRedirectPattern = (target: string) =>
  new RegExp(`/login\\?redirect=${escapeRegExp(encodeURIComponent(target))}$`);

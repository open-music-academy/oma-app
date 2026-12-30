# Security

How authentication, permissions, uploads and validation work, and what a change has to respect. This page describes the mechanisms; it is not an audit.

If a change makes a statement here wrong, correct it in the same commit.

## Checklist for changes

- A new route has `needsPermission(…)` or `needsAuthentication()`, unless everyone may use it.
- **A permission says what a role may do, not which records a user may see.** A route that returns or changes something in a room (documents, revisions, comments, inputs, media) also checks membership, with the helpers in `src/utils/room-utils.ts`, `document-utils.ts` and `revision-utils.ts`.
- Params, query and body are validated with a strict Zod schema.
- Records leave the server only through `ClientDataMappingService`, which picks the fields. Never send a user record as it is.
- Nothing secret goes into `ClientConfig`, the settings or `initialState`: they are part of the page.
- No `dangerouslySetInnerHTML` or `innerHTML` with text that did not come from `GithubFlavoredMarkdown`.

## Login

- **Passwords:** passport's local strategy with email and password (`src/server/user-controller.ts`), hashed with bcrypt in `src/services/user-service.ts`.
- **SAML:** `@node-saml/passport-saml` with several identity providers. The providers are listed in `src/bootstrap/app-config.ts` and enabled by `OMA_SAML_IDENTITY_PROVIDER_KEYS`. `SamlConfigService` loads their metadata (login URL, certificates); the job `load-saml-metadata` repeats that every hour. A first login leads to `/connect-external-account`, where the user connects it to an account.
- **Rate limit:** login and password reset are limited by path and IP address (`ANTI_BRUTE_FORCE_…` in `src/domain/constants.ts`), counted in the collection `requestLimitRecords`.

## Sessions

- `express-session`, stored in MongoDB. The cookie is `httpOnly` and `SameSite=Lax`; name, domain, `secure` flag and duration are configured.
- A session ID begins with a hash of the client's IP address. A session used from another address is replaced by an empty one (`src/utils/session-utils.ts`). Behind a proxy, `OMA_TRUST_PROXY` must be set, so that `req.ip` is the client's address.
- `OMA_SESSION_SECRET` must be set in production. Without it, a random secret is created at every start, which ends all sessions and does not work with several instances.
- There are no CSRF tokens: protection rests on `SameSite=Lax` and on JSON bodies. So a `GET` route must never change data.

## Permissions

`src/domain/permissions.ts` assigns permissions to the roles `user`, `accredited-author`, `editor`, `maintainer` and `admin`; each role has all permissions of the one before it. Check with `needsPermission(permissions.X)` in routes and `hasUserPermission(user, permissions.X)` in code; never compare roles.

`needsPermission` answers 401 without a login and 403 without the permission. With `{ value, condition }` it checks only requests for which `condition(req)` is true, for example only the edit view of a document.

In rooms, the role in the room counts: owner, collaborator or member (`src/utils/room-utils.ts`). Drafts are visible to the owner only.

## Media files

- Public files are in the CDN folder `media-library`. Files of rooms (`room-media`), of document inputs (`document-input-media`) and in the trash (`media-trash`) are protected: a Lambda function in front of the CDN (repository `rooms-auth-lambda`) asks the application's `…/authorize-resources-access` routes whether the user may read a file, and identifies itself with `OMA_X_ROOMS_AUTH_SECRET`. In development, its dev server runs on port 10000.
- **Uploads** go through `src/domain/multipart-middleware.ts` straight to the CDN folder `temporary-uploads`, then the service moves them. The limit is `STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES`; some routes lift it for users with `UPLOAD_WITHOUT_RESTRICTION`. The content type comes from the file name, not from the content.
- Room media count against the storage plan of the room's owner.

## Validation

- `validateParams`, `validateQuery` and `validateBody` (`src/domain/validation-middleware.ts`) check a request against a schema of `src/domain/schemas/` and answer 400. They don't convert values: query values stay strings.
- Objects are strict (`z.strictObject`): unknown keys are an error.
- Stores validate every record before saving it. The content of sections is not part of the document schema; `DocumentService` has the section's plugin validate it (`validateContent`).

## HTML and scripts from users

- **Markdown** is rendered by markdown-it without HTML: tags in the text are escaped, and links with `javascript:` and similar protocols are not created.
- **Embedded HTML** (plugin `embedded-html`) runs scripts of authors in an iframe with `sandbox` and without `allow-same-origin`, so they reach neither the session nor the page. Never add `allow-same-origin`.
- Data in the page's inline script is escaped with `htmlescape`.

## Secrets

Secrets come from environment variables only (`src/bootstrap/environment-config.ts`, there is no `.env` file). The values in `dev-tools/tasks.js` are for local development. This repository is public: report security problems privately, not in issues, commits or comments.

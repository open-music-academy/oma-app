# Configuration

The server is configured in two places:

- **Environment variables `OMA_*`** for everything that differs between environments (local development, e2e, staging, production). [src/bootstrap/environment-config.js](../src/bootstrap/environment-config.js) reads them.
- **[src/bootstrap/app-config.js](../src/bootstrap/app-config.js)** for the fixed values of the application: its name, the enabled plugins and their order, the e-mail ignore pattern, the AMB metadata and the SAML identity providers that can be enabled.

[src/bootstrap/server-config.js](../src/bootstrap/server-config.js) (`ServerConfig`) combines both and validates the result with Zod; the server does not start if a value is missing or invalid. A few values go to the browser as well (`exportClientConfigValues`): the application name, the CDN root URL, the disabled features, the admin e-mail address, the cookie names and the plugins.

`dev-tools/tasks.js` (`omaEnv`) sets the variables for local development, `e2e/harness/config.js` (`getAppEnv`) for the e2e tests. Staging and production set them in their deployment.

History: until Phase 2 this was the option reference of the npm package educandu, which the application `oma-web` called with its options. The options through which a host application extended educandu were removed in Phase 2b (D-036); the fixed values moved from the options to `app-config.js` in Phase 2c.

## Environment variables

Boolean values are `true` or `false`; lists are comma-separated, and spaces around the items are ignored.

### Server

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_APP_ROOT_URL` | Public URL of the application, for example `https://openmusic.academy`; used for links in e-mails | required |
| `OMA_PORT` | Port the server listens on | `3000` |
| `OMA_TRUST_PROXY` | Whether to trust proxies (`true`/`false`), or how many consecutive proxies to trust (a number) | `false` |
| `OMA_SKIP_MAINTENANCE` | `true` skips the maintenance on startup; otherwise the server starts in maintenance mode, runs the database migrations and checks, then opens | `false` |
| `OMA_DISABLE_SCHEDULING` | `true` does not start the job scheduler | `false` |
| `OMA_EXPOSE_ERROR_DETAILS` | `true` shows error details (for example the stack trace) in error responses | `false` |
| `OMA_X_FRAME_OPTIONS` | Value of the `X-Frame-Options` header of the pages: `DENY` or `SAMEORIGIN` | header not set |
| `OMA_BASIC_AUTH_USERS` | JSON object with user names as keys and passwords as values; when set, all pages are protected by basic authentication (used on staging) | `{}` (no protection) |

### Database and CDN

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_WEB_CONNECTION_STRING` | MongoDB connection string (the database needs a replica set) | required |
| `OMA_CDN_ENDPOINT` | Endpoint of the S3-compatible storage | required |
| `OMA_CDN_REGION` | Region of the storage | required |
| `OMA_CDN_ACCESS_KEY` | Access key of the storage | required |
| `OMA_CDN_SECRET_KEY` | Secret key of the storage | required |
| `OMA_CDN_BUCKET_NAME` | Bucket that holds the media files | required |
| `OMA_CDN_ROOT_URL` | URL under which the browser loads the media files | required |
| `OMA_X_ROOMS_AUTH_SECRET` | Secret that `rooms-auth-lambda` sends in the `x-rooms-auth-secret` header when it asks whether a user may access a room's media files | not set: such requests are not recognized, and the session cookie is invalidated and created again |

### Sessions and cookies

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_SESSION_SECRET` | Secret that signs the session cookie | a random value per process start (sessions do not survive a restart and are not shared between instances) |
| `OMA_SESSION_COOKIE_NAME` | Name of the session cookie | required |
| `OMA_SESSION_COOKIE_DOMAIN` | Domain attribute of the session cookie | the domain of the request |
| `OMA_SESSION_COOKIE_SECURE` | `true` sets the cookie's secure flag (it is then only sent over HTTPS) | `false` |
| `OMA_SESSION_DURATION_IN_MINUTES` | How long a session stays valid | `60` |
| `OMA_CONSENT_COOKIE_NAME_PREFIX` | Prefix of the name of the consent cookie | required |
| `OMA_UPLOAD_LIABILITY_COOKIE_NAME` | Name of the cookie that records the upload liability confirmation for the public media library | required |
| `OMA_ANNOUNCEMENT_COOKIE_NAME_PREFIX` | Prefix of the name of the cookie that records dismissed announcements | required |

### E-mail and users

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_SMTP_OPTIONS` | SMTP connection for e-mails (registration, password reset, notifications), for example `smtp://host:port` | required |
| `OMA_EMAIL_SENDER_ADDRESS` | Sender address of the e-mails | required |
| `OMA_ADMIN_EMAIL_ADDRESS` | Admin address shown to users | not shown |
| `OMA_INITIAL_USER` | JSON object `{ "email", "password", "displayName" }`; on startup an admin with this e-mail address is created if none exists | no initial user |

### Content

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_ALLOWED_LICENSES` | List of SPDX license identifiers that authors can choose for their content | empty list |
| `OMA_DISABLED_PLUGINS` | List of plugin type names (see `app-config.js`) that are not offered | all plugins of `app-config.js` |
| `OMA_DISABLED_FEATURES` | List of disabled features; the application has no feature toggles at the moment, so it has no effect (I-010) | `[]` |

### Integrations

| Variable | Meaning | Required / default |
| --- | --- | --- |
| `OMA_AMB_API_KEY` | API key that clients of the AMB endpoint `/api/v1/amb/metadata` must send; the endpoint delivers the metadata of the public documents in the [AMB](https://dini-ag-kim.github.io/amb/) format, for example for [OERSI](https://oersi.org/resources/?provider=%5B%22Open+Music+Academy%22%5D). The other AMB values (publisher, subject, image) are in `app-config.js` | required |
| `OMA_SAML_AUTH_DECRYPTION` | JSON object `{ "pvk", "cert" }` with the private key and certificate of the SAML service provider; enables the login through SAML identity providers | SAML login disabled |
| `OMA_SAML_IDENTITY_PROVIDER_KEYS` | List of keys of the identity providers in `app-config.js` that are offered for the SAML login (for example `hfmutm, hfmn`); unknown keys are ignored. Only used when `OMA_SAML_AUTH_DECRYPTION` is set | none |

## Fixed values (`app-config.js`)

| Value | Meaning |
| --- | --- |
| `appName` | Name of the application (`Open Music Academy`), used in page titles and e-mails |
| `plugins` | The plugins that authors can use, in the order in which they are offered; `OMA_DISABLED_PLUGINS` removes some. The plugins themselves are registered in [src/plugins/plugin-registry.js](../src/plugins/plugin-registry.js) |
| `emailAddressIgnorePattern` | Regular expression for recipient addresses to which no e-mail is sent (`^.+@test\.com$`) |
| `ambMetadata` | Publisher, subject (`about`) and image of the AMB metadata |
| `samlIdentityProviders` | The SAML identity providers that `OMA_SAML_IDENTITY_PROVIDER_KEYS` can enable: key, display name, logo, how long an external account stays connected, metadata URL and entity id |

The unit tests (`src/test-helper.js`) start the container with their own values for these: their own name and plugin list, e-mails to all addresses, no AMB metadata.

## Styles

`src/main.less` is the LESS entry; it imports all styles below `src/` (base styles and components, then the plugins). `src/tailwind.css` is the entry of Tailwind CSS and shadcn/ui (Phase 5). OMA's design values (colors, font, radius, control heights) are defined once, as `--oma-*` custom properties in `src/styles/theme.css`; the LESS variables in `src/styles/global-variables.less` build on them, and the server reads both to build the Ant Design theme.

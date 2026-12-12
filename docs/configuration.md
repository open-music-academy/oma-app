# Server configuration

`app/src/index.js` starts the server with `educandu(config)` (from `src/index.js`); `config` holds the options below. In the OMA app they come from `OMA_*` environment variables (for example `mongoConnectionString` from `OMA_WEB_CONNECTION_STRING`, `cdnRootUrl` from `OMA_CDN_ROOT_URL`); `app/src/index.js` shows which variable feeds which option. `src/bootstrap/server-config.js` validates the options with Joi.

This reference was the configuration section of educandu's README; it moved here when `oma-app` stopped being an npm package (Phase 2, D-028).

## Options

| Option | Description | Type | Required |
| --- | --- | --- | --- |
| appName | The name of the application using educandu | `string` | yes |
| port | Port on which the project is run | `number`, mininum 1 | no, defaults to 80 |
| trustProxy | Whether to trust proxies at all or how many maximum consecutive proxy hubs to trust | `boolean` or `number` (mininum 0) | no, defaults to `false` |
| mongoConnectionString | The URI for the project's MongoDB | `string` | yes |
| skipMaintenance | Whether or not to run MongoDB migrations and checks on startup | `boolean` | no, defaults to `false` |
| cdnEndpoint | The URL of the AWS-hosted CDN | `string` | yes |
| cdnRegion | The region of the AWS-hosted CDN | `string` | yes |
| cdnAccessKey | The access key of the AWS-hosted CDN | `string` | yes |
| cdnSecretKey | The secret key of the AWS-hosted CDN | `string` | yes |
| cdnBucketName | The name of the AWS S3 bucket storing the CDN data | `string` | yes |
| cdnRootUrl | The root url of the CDN | `string` | yes |
| customResolvers | The same object that is also used to hydrate the app on the client side | `{ resolveCustomPageTemplate, resolveCustomHomePageTemplate, resolveCustomSiteLogo, resolveCustomPluginInfos }` | yes, accepts `null` for either property and it will default to the internal setup
| publicFolders | The project-specific public folders that need to be accesible on the project domain | `array` of `{ publicPath: <string>, destination: <string>, setHeaders: <function(res, path){}> }` | no, also `setHeaders` is optional |
| resources | URLs to additional resource bundles, e.g. extra translations  | `array` of string  | no |
| themeFile | URL to overrides of educandu LESS variables, through which the AntDesign theme is set | `string`  | no |
| additionalControllers | Custom controllers | arrayOfControllers: [] | no, defaults to [] |
| additionalHeadHtml | Custom HTML to inject in the `<head>` of the document | `string` | no |
| sessionSecret | The unique ID of the user session | `string` | no, defaults to a generated unique id |
| sessionCookieDomain | The domain attribute to be set on the session cookie | `string` | no, defaults to the request's host header domain |
| sessionCookieName | The name to be used for the session cookie | `string` | yes |
| sessionCookieSecure | The value of the cookie's "secure" flag. Note: When set to `true`, the cookie only gets set over an HTTPS connection | `boolean`, defaults to `false` | no |
| sessionDurationInMinutes | The validity of the user session in minutes | `number`, minumum 1 | no, defaults to 60 |
| consentCookieNamePrefix | Prefix for the consent cookie name | `string` | yes |
| uploadLiabilityCookieName | Name for the public storage upload liability cookie | `string` | yes |
| announcementCookieNamePrefix | Prefix for the admin-set announcement cookie | `string` | yes |
| xFrameOptions | Value for the `x-frame-options` header set on pages response | `string` ('DENY' or 'SAMEORIGIN') | no, by default the header is not set |
| xRoomsAuthSecret | Value for the `x-rooms-auth-secret` header expected from `rooms-auth-lambda` authorization requests upon accessing rooms CDN resources | `string` | no, when not provided the effect of the request is an automatic session cookie invalidation/regeneration |
| mediaTrashExpiryTimeoutInDays | The time after that an item should be cleared from the media trash | `number`, minumum 1 | no, defaults to 365 |
| searchRequestExpiryTimeoutInDays | The time after that an item should be cleared from the search request statistics | `number`, minumum 1 | no, defaults to 365 |
| documentRequestExpiryTimeoutInDays | The time after that an item should be cleared from the document request statistics | `number`, minumum 1 | no, defaults to 365 |
| smtpOptions | The SMTP setup for sending emails to users upon registration or password reset | anything | yes |
| emailSenderAddress | The email address from which emails are sent | `string` | yes |
| adminEmailAddress | The email address to show to users as the admin email address | `string` | no |
| emailAddressIgnorePattern | A RegExp pattern to match receiver addresses of emails that should not be sent, defaults to `^.+@test\.com$` | `string` | no |
| initialUser | The first user account, with admin role | `{ email, password, displayName }` or `null` | no |
| basicAuthUsers | When provided, the web pages become protected by a basic auth layer through which the provided users can authenticate. This way non-production environments can be protected. | `object` with usernames as keys and passwords as values | no |
| plugins | List of plugins available to platform users when they create website content | `array` of `string` | no, defaults to `['markdown', 'image']` |
| allowedLicenses | A list of SPDX license names that should be usable inside the app (defaults to the whole currently "known" list) | `string[]` | no |
| disabledFeatures | A list of names of disabled features | `string[]` | no |
| exposeErrorDetails | Whether or not to expose details of thrown errors (e.g. stack trace) | `boolean` | no, defaults to `false` |
| disableScheduling | Whether or not to run job schedulers | `boolean` | no, defaults to `false` |
| ambConfig | Configuration for the AMB endpoint (https://dini-ag-kim.github.io/amb/) | `{ apiKey: <string>, image: <string>, publisher: [{ type: <'Organization'/'Person'>, name: <string> }], about: [{ id: <category URL from https://skohub.io/dini-ag-kim/hochschulfaechersystematik/heads/master/w3id.org/kim/hochschulfaechersystematik/scheme.en.html>}] }` | no, however if provided, `apiKey` is mandatory |
| samlAuth | Configuration for SAML authentication | `{ decryption: { pvk: <string>, cert: <string> }, identityProviders: [{ key: <string>, displayName: <string>, entryPoint: <string>,  cert: <string>, logoUrl: <string>, expiryTimeoutInDays: <number> }] }` | no, however if provided, `decryption.pvk`, `decryption.cert`, `identityProviders.key`, `identityProviders.displayName`, `identityProviders.entryPoint` and `identityProviders.cert` are mandatory, while `identityProviders.logoUrl` defaults to null and `identityProviders.expiryTimeoutInDays` defaults to 180 days |

## Styles

The Ant Design theme and the LESS variables are set in `app/src/theme.less` (option `themeFile`); `app/src/main.less` imports the styles of `src/` and of the plugins. `src/styles/global-variables.less` lists the variables that can be overridden.

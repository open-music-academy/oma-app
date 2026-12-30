# Add a setting

Settings are values that administrators change on `/admin`, stored in the collection `settings`, one record each. Values that differ between environments or are secret are configuration instead: [configuration.md](../configuration.md).

Example: `announcement`.

1. **Editor:** a component in `src/components/admin/`, like `announcement-settings.tsx`, shown in `admin-settings-tab.tsx` with its own handler that calls `handleChange('<key>', value)`. Clean the value before saving where the tab does so for others.
2. **Use:** components read it with `useSettings()`, on the server too; code in services with `settingService.getAllSettings()`. It is undefined until an administrator saves it for the first time.
3. **Shape:** add it to `settingsShape` in `src/ui/default-prop-types.js`.
4. **Size and secrecy:** every page contains all settings, visible to everyone. A large one is taken out in `getPageSettings` (`src/domain/page-settings.ts`) and loaded by API, as the plugins' help texts are.
5. **Media files in the value:** add the key to `_extractCdnResources` in `src/services/setting-service.ts`; otherwise the files count as unused.
6. **e2e test** in `e2e/tests/admin/global-settings.spec.js`: tests that change settings affect all others, so they run last and restore the old value.

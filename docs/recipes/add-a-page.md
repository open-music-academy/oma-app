# Add a page

Examples: `content-management` (the page loads its data by API) and `document-category` (the controller supplies the data).

1. **Name:** add it to `PAGE_NAME` in `src/domain/page-name.js`. The value is in kebab case and equals the file name of the component.
2. **Component** `src/components/pages/<name>.tsx`, with a default export. It gets `initialState` and wraps its content in `PageTemplate`. As long as `page-template.jsx` is JavaScript, a TypeScript page has to give it a type, as `src/components/pages/room.tsx` does: `const PageTemplate = JsPageTemplate as unknown as ComponentType<{ children: ReactNode }>`.
3. **Resolver:** add the dynamic import to `pageImporters` in `src/domain/page-resolver.js`. The page is then a chunk of its own, and the server preloads its files.
4. **URL:** add a function to `src/utils/routes.js` and use it for all links.
5. **Controller** `src/server/<name>-controller.js` or an existing one that fits: `registerPages(router)` with the permission, and a handler that calls `this.pageRenderer.sendPage(req, res, PAGE_NAME.x, initialState)`. List a new controller in `pageAndApiControllers` in `src/server/controller-factory.js`.
6. **Data in `initialState`** goes through `ClientDataMappingService` and must be serializable: dates as ISO strings. Everything in it is visible in the page's source.
7. **Translations:** the page's title in `src/resources/page-names.yml`, its texts in `src/components/pages/<name>.yml`.
8. **Styles:** an `@source` line in `src/tailwind.css`. The page title has a shared class, `pageTitleClassName` in `src/components/utility-classes.ts`.
9. **Menu:** if the page belongs there, `src/components/navigation-utils.jsx`.
10. **Tests:** open the page in `e2e/tests/smoke/` with a role that may see it, and check a role that may not. Add it to `getPages()` in `e2e/support/views.js` for the screenshot comparison.

If the page shows sections of documents, it needs a `clientPreloader`, see `src/components/pages/revision.jsx` and [architecture.md](../architecture.md#pages-server-rendering-and-hydration).

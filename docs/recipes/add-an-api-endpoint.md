# Add an API endpoint

Example: document categories, `src/server/document-category-controller.js` with its service, store, schemas and API client.

1. **Schemas** in `src/domain/schemas/<area>-schemas`: for params, query and body, strict (`z.strictObject`). Query values are strings; the handler converts them.
2. **Store**, if data is saved: a method that takes `{ session }` and validates the record with its `…DbSchema`. A new property belongs in that schema and, for existing records, in a [migration](write-a-migration.md).
3. **Service:** the logic. Changes to several records run in `transactionRunner.run`, with the lock of the record they change.
4. **Route** in the controller's `registerApi`, in this order: `needsPermission(permissions.X)` or `needsAuthentication()`, `jsonParser` for a body, `validateParams` / `validateQuery` / `validateBody`, the handler.
5. **Access:** the permission only says what the role may do. If the data belongs to a room, a document or a user, the handler or service also checks that this user may see or change it ([security.md](../security.md#checklist-for-changes)).
6. **Response:** records go through `ClientDataMappingService`. Errors are thrown as `http-errors`.
7. **API client** in `src/api-clients/`: a method that returns `response.data`. Components use it with `useSessionAwareApiClient(SomeApiClient)`, which handles an expired session.
8. **Unit tests** for the service and for handlers with logic of their own. Examples: `src/services/document-category-service.spec.js` (with a database) and `src/server/batch-controller.spec.js` (with stubs).

A `GET` route never changes data.

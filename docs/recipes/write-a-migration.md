# Write a migration

Examples in `migrations/`: `educandu-2025-04-02-01-add-hover-and-reveal-action-in-image-plugin.js` (a plugin's content), `educandu-2025-04-10-01-add-searchRequests-collection.js` (a collection).

1. **File** `migrations/educandu-YYYY-MM-DD-NN-<what-it-does>.js` (or `.ts`), with today's date and a number for the order within the day. Files with other names are ignored. Migrations run in the order of their names.
2. **Class** as the default export; the constructor gets the database (`db`), and as second argument the MongoDB client. `up()` makes the change; `down()` undoes it or throws `Not supported`.
3. **Use the driver only** (`this.db.collection(…)`), no stores, services, schemas or constants of the application: they change later, the migration must not.
4. **Content of plugins** is stored in `documents` and in `documentRevisions`: change both. The content of a deleted section is `null`. Select sections with `arrayFilters`, not by loading all documents.
5. **It may run twice.** If it fails halfway, it starts again from the beginning at the next start. Write it so that this does no harm.
6. **Adapt the code** in the same commit: the schema in `src/domain/schemas/` or the plugin's schema, default values, e2e fixtures (`e2e/fixture/`).
7. **New collection or index:** `src/stores/collection-specs/`, listed in `src/stores/database.ts`. The server creates both at the start, so a migration is needed only to change existing data.
8. **Spec** next to the migration (`….spec.js`), if it does more than one simple update.

Migrations run at every start of the server, before it accepts requests, so `pnpm dev` runs a new one. `pnpm migrate` runs or reverts single ones interactively; use it with the local database only.

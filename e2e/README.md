# End-to-end tests

(Work in progress; completed in Phase 1, block 12.)

## App bugs found by the suite

Tests that hit a known bug are marked with `test.fail()` and a comment. When the bug is fixed, the test
reports "expected to fail, but passed"; then remove `test.fail()`.

| Area | Bug | Test |
|---|---|---|
| Document categories | Creating a category with a name that is already in use answers HTTP 500 (`TypeError: Cannot read properties of null (reading 'createdBy')` in `ClientDataMappingService._getUserMapForDocumentCategories`). The dialog never shows "The category name is already used". | `tests/categories/categories.spec.js` › category names must be unique |

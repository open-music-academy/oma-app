# Add or change a translation

1. **Find the file:** the `.yml` next to the component. Its top key is the namespace: `useTranslation('separator')`, then `t('titlePosition')`. Texts used in several places are in `src/resources/common.yml` (`t('common:title')`), page titles in `src/resources/page-names.yml`.
2. **Add the key with `en` and `de`.** Both are required; a missing language shows the key.
3. **Values and plurals** use the ICU format, with single braces: `'{fileName} was uploaded'`, `'{count, plural, =1 {1 vote} other {# votes}}'`. Quote texts with braces or colons in YAML.
4. **A new file** is found by itself (`src/**/*.yml`). A namespace may exist in one file only: the build merges top keys, and a second file with the same one replaces the first.

`pnpm dev` rebuilds the translations when a `.yml` file changes. Outside of it, `pnpm build` does.

Names for assistive technology (`aria-label`) of icon-only controls are English and not translated.

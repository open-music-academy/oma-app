module.exports = {
  extends: ['./.eslint-config.cjs'],
  rules: {
    // These packages only declare "exports" (no "main"), which eslint-plugin-import 2 cannot resolve
    'import/no-unresolved': ['error', { ignore: ['^vitest/*', '^p-queue$', '^@educandu/abc-tools$', '^@educandu/multitrack-audio-player$'] }]
  },
  overrides: [
    {
      files: ['e2e/**/*.js'],
      rules: {
        'no-console': ['off']
      }
    },
    {
      // Console tools (from the dev-tools and tools repositories, whose own configs turned the rule off)
      files: ['dev-tools/**/*.js', 'tools/**/*.js'],
      rules: {
        'no-console': ['off']
      }
    },
    {
      // eslint-plugin-import cannot resolve package "exports" subpaths (verovio/wasm, verovio/esm);
      // mei-studio's own config ignored them. For the ESLint migration in Phase 3.
      files: ['src/plugins/mei-studio/**/*.{js,jsx}'],
      rules: {
        'import/no-unresolved': ['error', { ignore: ['^vitest/*', '^p-queue$', '^@educandu/abc-tools$', '^@educandu/multitrack-audio-player$', '^verovio/'] }]
      }
    },
    {
      files: ['migrations/**/*.js'],
      rules: {
        'camelcase': ['off'],
        'no-console': ['off']
      }
    }
  ]
};

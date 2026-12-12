module.exports = {
  extends: ['./.eslint-config.cjs'],
  rules: {
    'import/no-unresolved': ['error', { ignore: ['^@educandu/*', '^@benewagner/*', '^@musikisum/*', '^vitest/*', '^p-queue$'] }]
  },
  overrides: [
    {
      files: ['e2e/**/*.js'],
      rules: {
        'no-console': ['off']
      }
    },
    {
      // Console tools (from the dev-tools repository, whose own config turned the rule off)
      files: ['dev-tools/**/*.js'],
      rules: {
        'no-console': ['off']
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

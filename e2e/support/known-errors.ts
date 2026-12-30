// Console messages that occur in the app as it is today and are not a reason to fail a test.
// Every entry needs a reason; prefer test-specific `allowedErrors` over global entries.
export const KNOWN_CONSOLE_ERRORS: (string | RegExp)[] = [
  // pdf.js reports this for what it is still loading when a PDF disappears from the page, for example when the edit
  // mode is left early; nobody catches it, and the user doesn't notice it
  'Uncaught error: Worker was terminated'
];

// The charts plugin (musikisum/educandu-plugin-charts) renders different markup on the server and
// in the browser, so React reports a hydration mismatch on every page that contains it.
// Tests that open such pages use: test.use({ allowedErrors: CHARTS_HYDRATION_ERRORS }).
// Keep this a one-element array: Playwright reads a two-element array whose second entry is an
// object (a RegExp is one) as a [value, fixtureOptions] tuple.
export const CHARTS_HYDRATION_ERRORS = [/Minified React error #(418|423)/];

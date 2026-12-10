/**
 * Rules for UI apps (apps/web and apps/mobile). Import into the app's eslint.config.mjs.
 *
 * Markable places: the UI uses only getMarkable / listMarkable / getMarkableByContinent.
 * getCountry, listCountries and getCountriesByContinent return countries only and would leave
 * out Antarctica, which can be marked (ADR 0005, CLAUDE.md).
 */
const MARKABLE_ONLY =
  'UI uses getMarkable / listMarkable / getMarkableByContinent for markable places (CLAUDE.md, ADR 0005).';

const BRAND_ONLY =
  'The app name, domain and handle come from BRAND in @postcards/core (SPEC.md §5.15); the name is not final.';
// "Postcards" with a capital P, the domain and the Instagram handle. Package imports
// ("@postcards/core") are lowercase and do not match.
const BRAND_PATTERN = '/Postcards|postcardsfrom\\.world|postcards\\.fromworld/';

/** The brand rule's selectors, for configs that add their own (the phone's Hermes rule). */
export const BRAND_SYNTAX = [
  { selector: `Literal[value=${BRAND_PATTERN}]`, message: BRAND_ONLY },
  { selector: `TemplateElement[value.raw=${BRAND_PATTERN}]`, message: BRAND_ONLY },
  { selector: `JSXText[value=${BRAND_PATTERN}]`, message: BRAND_ONLY },
];

export default [
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@postcards/core',
              importNames: ['getCountry', 'listCountries', 'getCountriesByContinent'],
              message: MARKABLE_ONLY,
            },
          ],
        },
      ],
      'no-restricted-syntax': ['error', ...BRAND_SYNTAX],
    },
  },
  {
    // Tests may name the brand to check it.
    files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-syntax': 'off' },
  },
];

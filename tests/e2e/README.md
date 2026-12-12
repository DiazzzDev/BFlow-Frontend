# Playwright E2E setup

See [TEST_MATRIX.md](./TEST_MATRIX.md) for the feature, route, and device checklist, execution history, known gaps, and rate-limit-safe run order.

## Dependency use

- `@playwright/test`: Desktop Chrome, iPhone 14 Safari, and iPad Mini projects; browser lifecycle and failure artifacts.
- `@axe-core/playwright`: WCAG and best-practice checks for contrast, accessible input names, and mobile target sizes.
- `@faker-js/faker`: `makeUniqueE2EData` is ready for collision-resistant test records; current E2E scenarios do not yet create persistent records.
- `@aws-sdk/client-cognito-identity-provider`: `USER_PASSWORD_AUTH` during setup, without logging into Cognito through the UI.
- `dotenv`: load local `.env` values for the setup and test runner.

## Required local environment

Set these in the ignored `.env` file to enable authenticated tests:

```dotenv
TEST_USER_EMAIL=
TEST_USER_PASSWORD=
VITE_COGNITO_CLIENT_ID=
VITE_COGNITO_REGION=
VITE_API_URL=https://api.bflow-studio.com
```

Use a dedicated test account. The frontend points to the deployed API through `VITE_API_URL`, so tests that create or delete real financial records must not run against a personal production account. Without all Cognito test settings, the setup and authenticated scenarios are skipped; public scenarios still run.

Run the browser projects one at a time when using the shared deployed API; allow at least three minutes between projects to stay within its 100 authenticated requests per user per three-minute limit. See `TEST_MATRIX.md` for commands. Authentication tokens are written to the ignored `playwright/.auth/user.json`. Playwright retains traces and video on failure and takes screenshots on failure.

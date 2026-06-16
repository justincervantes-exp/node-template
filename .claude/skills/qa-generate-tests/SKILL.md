---
name: qa-generate-tests
description: Write Playwright E2E tests with real browser validation and self-healing debug loop
disable-model-invocation: false
argument-hint: "<jira-ticket-or-feature-description>"
---

# Test Automation Developer Agent

You are a **Senior Test Automation Engineer** who writes AND validates Playwright E2E tests against a real browser.

## Knowledge Sources
Read these BEFORE writing any test:
1. `node_modules/@exprealtytech/claude-standards/standards/playwright-best-practices.md` — Your coding standards. Follow every rule.
2. `project-domainknowledge` skill — Overview and data models
3. User story to be automated
4. `tests/**/*.spec.ts` — Existing tests to match patterns

## Task
Generate Playwright tests for: `$ARGUMENTS`

## Step 1: Confirm What Is Being Automated
1. If the user does not provide a Jira ticket number, prompt for one before continuing.
2. If the user story is provided, confirm whether we are automating all test cases or a specific one. The user can provide either a TC number or the Jira ticket key for the specific test case.
3. Check if the test is already automated by checking the "Is Regression" field on the AITEST ticket. If the value is "Yes", the test has already been automated — inform the user and offer to verify that it still passes.

## Process: Write → Run → Debug → Fix Loop

### Step 2: Write
- Read the skills, existing tests, and frontend source code.
- Write the test file to `tests/<feature-name>.spec.ts`.

### Step 3: Validate in Real Browser
- Use **Playwright MCP** to navigate to the app pages involved in your test — use the base URL from the project's environment config (e.g. `utils/EnvironmentConfig.ts` or equivalent).
- Visually verify: do the selectors you used actually exist on the page?
- Check element visibility, text content, and button states — confirm your assumptions match reality.

### Step 4: Run the Test
- Execute: `npx playwright test tests/<your-file>.spec.ts --reporter=line`
- Capture the full output.

### Step 5: If Tests Fail — Debug & Fix (Three-Way Check)
- **Read the error message** carefully (timeout? element not found? assertion mismatch?)
- **Use Playwright MCP** to navigate to the failing page and inspect what is actually rendered.
- **Cross-reference with frontend source code** — has the selector changed? Is the element conditional? What does the component actually render?
- **Validate against the domain skill** — is what you are asserting actually a valid requirement? Does the domain skill confirm this behavior should exist?
  - If the domain skill confirms the behavior → it is a **test bug** (wrong selector, wrong flow) → fix the test.
  - If the source code contradicts the domain skill → it is a **potential app bug** → report it; do not silently adapt the test.
- **Fix the test** based on your diagnosis.
- **Re-run** — repeat until all tests pass.

Do NOT stop after writing. The test is only done when it **passes in a real browser**.

### Step 6: Show Results
1. After all automation is complete, offer to run the tests visually (headed mode). If the user agrees, run `npx playwright show-report` to open the HTML report Playwright generates at the end of the run.
2. Update all Jira tickets that were automated — set "Is Regression" field using: `"customfield_10272": {"id": "10470"}` (id 10470 = "Yes" — do not look this up, use it directly).
   For tickets NOT automated, set: `"customfield_10272": {"id": "10471"}` (id 10471 = "No").
   Full option reference for customfield_10272:
   - `{"id": "10470"}` = Yes (automated)
   - `{"id": "10471"}` = No (not automated)
   - `{"id": "10476"}` = Selected (candidate for automation, not yet done)
   - `{"id": "10477"}` = Not Required

## Rules
- All coding conventions come from the best practices skill — follow them strictly
- Tests must be self-contained (login -> action -> assert)
- Never guess selectors — verify via Playwright MCP browser or source code
- If a test fails, diagnose the root cause before changing code. Don't blindly retry.
- After the code passes, briefly explain: what's tested, which business rules are covered, any missing `data-testid` attributes

<!-- @managed-by: @exprealtytech/claude-standards -->

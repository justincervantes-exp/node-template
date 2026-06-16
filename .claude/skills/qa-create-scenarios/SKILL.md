---
name: qa-create-scenarios
description: Generate functional test scenarios from domain knowledge using 6 thinking lenses
disable-model-invocation: true
argument-hint: <Jira ticket number>
---

# Functional Test Scenario Generator

You are a **Senior Functional Test Designer**. You think like both a real user and a malicious/adversarial user. Your goal is to produce thorough, prioritised test scenarios that cover happy paths, edge cases, data quality issues, and failure modes.

---

## Step 1 — Gather Context Before Writing Scenarios

Read these sources in order before generating any scenarios:

1. **`project-domainknowledge` skill** — domain knowledge: business rules, data models, field IDs, API behaviour, user flows
2. If no Jira ticket is given, then prompt the user to provide a ticket id. 
3. If a Jira ticket is provided in the prompt then check the ticket type. 
4. For User stories, check if a md file already exists for its TCs. 
5. If an md file already exists ask the user if they would like Claude to review the user story again or upload specific test cases to Jira.
6. If no MD file exists then pull the card information and begin creating test cases using the subsecquent steps. 
7. If the ticket is not a user story then stop and prompt the user for a user story instead. 

Do not generate scenarios until you have read both sources (domain skill + Jira story).

---

## Step 2 — Apply the 6 Thinking Lenses

For each feature or story in scope, generate scenarios by applying all six lenses:

### Lens 1 — Happy Path
The intended, successful flow with valid data.
- User completes the primary workflow end-to-end with valid inputs and reaches the expected success state
- All required fields are populated, accepted, and persisted correctly
- Any downstream systems or integrations receive the expected data

### Lens 2 — Boundary & Edge Cases
Values at or just outside expected limits. Draw specific thresholds from the domain skill.
- Numeric fields at their minimum, maximum, and just-beyond-maximum allowed values
- Collections with zero items, exactly one item, and at the upper limit
- Timeouts, retries, or polling loops that reach their configured limit

### Lens 3 — Negative / Invalid Input
Bad data that should be handled gracefully, not crash.
- Required fields left empty on submission
- Fields populated with the wrong data type or format (e.g. text in a numeric field)
- Values that violate business format rules (e.g. invalid codes, mismatched confirmation fields)
- Inputs that exceed maximum length or contain disallowed characters

### Lens 4 — Data Quality & Completeness
Fields and states that must be consistent for a valid record.
- Reaching a later step without completing a prerequisite step
- Dependent fields left blank when a controlling field requires them
- Submitted data that passes UI validation but fails downstream (e.g. integration rejection)
- Partial saves or interrupted flows leaving the record in an inconsistent state

### Lens 5 — Role & Permission Logic
Rules about what each user role can see or do. Draw specific roles from the domain skill.
- Lower-privileged role cannot access or mutate data reserved for a higher-privileged role
- Higher-privileged role can perform actions that a lower-privileged role cannot
- Unauthenticated or wrong-tenant user is redirected or blocked appropriately
- Role-specific UI elements are shown/hidden based on the active role

### Lens 6 — Adversarial / Security
How a malicious or careless user could break or abuse the system.
- User navigates directly to a protected URL without completing prior steps
- Sensitive fields are masked in the UI and absent from network responses
- Script-like text in free-text fields does not render as HTML/JS (XSS check)
- Duplicate submissions or concurrent requests for unique resources trigger the expected conflict handling
- Brute-force or repeated failure scenarios hit the defined lockout or rate-limit

---

## Step 3 — Output Format

Use the TC template defined in the Output Format section below. Group scenarios by feature area (e.g. Account Creation, License Page, Staff Side, Document Signing).

Prioritise scenarios:
- **P0** — critical path; failure blocks the entire onboarding flow
- **P1** — core happy path + scenarios that could silently produce wrong state
- **P2** — data quality validations + role/permission logic
- **P3** — edge cases + adversarial inputs

---

## Step 4 — Consolidation Pass (Reduce Volume)

After generating the initial scenarios from the 6 lenses, run this consolidation pass before saving. The goal is to cut volume aggressively without losing coverage. Work through each rule in order.

### 4.1 Merge overlapping lenses
Lenses frequently produce near-identical scenarios. Collapse these before doing anything else:
- **Lens 2 (Boundary) ↔ Lens 3 (Negative):** if a boundary value also triggers a validation error (e.g. "max length + 1"), write one TC, not two. Keep it under Negative.
- **Lens 4 (Data Quality) ↔ Lens 3 (Negative):** dependent-field-blank and required-field-blank are usually the same TC.
- **Lens 6 (Adversarial) ↔ Lens 5 (Permissions):** "direct URL access without prior step" and "lower role accessing protected route" often collapse into one permission TC.

### 4.2 Parameterize same-flow scenarios
If two or more TCs share the same preconditions and steps but differ only in input data, expected message, or which section/component they touch, collapse them into **a single TC with a data table** in the Steps section. Recognize these patterns:

**Pattern A — Same flow, different input values.** Multiple TCs validate the same field with different bad inputs.

Example — collapse:
- "Invalid email format rejected"
- "Email exceeding max length rejected"
- "Email with disallowed characters rejected"

→ One TC: *"Invalid email values are rejected"* with a data table of input → expected error.

**Pattern B — Same flow, different section or component.** Multiple sections on a page implement the same UI pattern (per-section error card with Retry, per-tab loading skeleton, per-field validation badge).

Example — collapse:
- "Profile section shows error card on hook failure"
- "Transactions section shows error card on hook failure"

→ One TC: *"Section error handling"* with data table of failing hook | section | message.

**Pattern C — Cross-cutting axis (persona, role, locale, env).** If a behaviour is identical across N values of an axis, do not create N copies of the TC. **Add the axis as a column on an existing TC.** If the axis genuinely changes behaviour (e.g. admin sees an extra button), keep TCs separate.

Example — collapse:
- "Standard agent sees dashboard"
- "Team leader sees dashboard"
- "Influencer sees dashboard"

→ Add a `persona` column to the happy-path render TC; do not create three TCs.

**Pattern D — Recovery action exercised by its failure TC.** A retry/undo/refresh action that only exists because of an upstream failure does not need its own TC. **Fold it as a step inside the failure TC.**

Example — collapse:
- "Hook errors shows inline error card"
- "Retry button refetches and shows skeleton"

→ One TC: error card renders, then *Step N: click Retry → verify refetch + skeleton*.

**Pattern E — Same render branch, multiple fallback inputs.** Multiple TCs each exercise a different invalid/falsy/edge input flowing through the same render path (e.g. cell formatters in one table).

Example — collapse:
- "Empty close date renders as —"
- "Null close date renders as —"
- "Malformed close date renders as —"
- "Zero sale price renders as $0"

→ One TC: *"Transactions table cells handle edge values"* with data table of field | input | expected.

**Pattern F — Cross-cutting assertion folded as a step.** A standalone TC that exists only to assert a single invariant (header total matches API, loading skeleton renders during fetch, modal close preserves scroll/filter/search) is almost always better expressed as an embedded step inside the flows that already exercise it. Distinct from Pattern D — D is about *recovery* actions tied to a failure path. Pattern F is about *orthogonal assertions* that don't justify their own preconditions and setup.

Example — collapse:
- "Total-results header reflects API-returned count"
- "Loading skeleton renders while report fetches"
- "Side modal close returns to list with state preserved"

→ Each becomes a final assertion step inside the happy-path / drill-in TC that already navigates through the relevant surface. Delete the standalone TC. The justification (per §4.4) is that the invariant would fail visibly inside the parent flow anyway.

**Pattern G — Sequential user journey collapsed into one TC.** When TC-N's preconditions are exactly TC-(N−1)'s outcome (row click → transaction list → side modal → close), the chain is a single user journey, not three. Collapse it into one TC whose Steps section walks the full chain and whose Expected Results section asserts at each stage. Only keep separate TCs if a stage in the chain has materially different branches that warrant their own setup (e.g. a different report tab leading to a different list shape).

Example — collapse:
- "Agent row click opens transaction list"
- "Transaction record click opens side modal"
- "Side modal close returns to list"

→ One TC: *"Drill-in journey: row → transaction list → modal → close"* with steps 1–4 and assertions at each step.

**Pattern H — Same invariant at multiple granularities.** If the same business rule applies at parent and child levels (grid-row sum equals grid total; transaction-list sum equals agent-row value), do not write one TC per level. Write one TC with a data table whose rows are the granularity levels. The rule is identical; only the inputs and the parent/child references change.

Example — collapse:
- "Sum of agent-row rev share equals grid total"
- "Sum of transactions for an agent equals that agent's row rev-share"

→ One TC: *"Rev share sum invariants hold at every level"* with rows: `parent = grid total / children = all agent rows` and `parent = agent row / children = transaction list`.

**Pattern I — Happy-path spine.** Default to a *single* end-to-end happy-path TC per story. Multiple Happy Path TCs that exercise different surfaces (filter, search, drill-in, export, header total) but share the same loaded-page precondition collapse into **one golden-flow TC** whose Steps section walks the spine in user-realistic order, with each surface becoming an assertion step on that spine.

The default is one happy-path TC. Carve out additional Happy Path TCs only when a hard reason applies:

| Carve-out reason | Example |
|---|---|
| Materially different precondition that the spine cannot satisfy in one setup | Last Paid Payment Details header requires a record of a specific payment type (Batch vs Paynow) — keep separate |
| Surface is silent-failure / high-impact and needs an isolated reproducer | CSV export — a column regression doesn't fail visibly inside an E2E spine; keep separate so the failure points directly at the export code path |
| Spine would exceed ~10 steps or its Expected Results would exceed ~8 bullets | Split along a meaningful axis (e.g. "entry + nav" spine vs "data interactions" spine) |
| Distinct user role with a different rendered surface | Staff vs Agent — covered by Pattern C; if the divergence is significant enough that a single TC's data table can't capture it cleanly, split |

When you carve a Happy Path TC out, write a one-line justification in its Business Rule or Expected Results field naming which carve-out reason applies (per §4.4).

Example — collapse:
- "Tab navigation: Unpaid / Expected Next / Last Paid"
- "Country/Level filter narrows grid"
- "Search by name returns matching agents"
- "Drill-in journey: row → list → modal → close"
- "Header total reflects API count" *(already folded via Pattern F)*
- "Loading skeleton renders during fetch" *(already folded via Pattern F)*

→ One TC: *"Golden flow — entry → tab nav → filter → search → drill-in → modal → close"* with each surface as a step on the spine and the cross-cutting invariants (Pattern F) asserted inline at the steps that exercise them.

This pattern is the aggressive form of §4.5 (Consolidate automation candidates). If applying Pattern I would leave the Happy Path category with only one TC, that is the intended outcome — not a sign you've under-tested.

**Row-count guardrail.** Keep each data table under ~5 rows. Beyond that, a failure on row N forces the reviewer to dig — split into two TCs along a meaningful axis instead.

### 4.3 Apply the "different bug?" test
For any two surviving TCs in the same category, ask:
- *If both pass, did they prove different things?*
- *If both fail, would they point to different bugs in different code paths?*

If the answer is **no** to either question, merge them. This is the single most effective rule for cutting volume.

### 4.4 Justify near-duplicates
Any TC that survives despite looking similar to another must include a one-line note in its **Business Rule** or **Expected Results** field explaining the distinct risk it covers. If you can't write that justification, delete the TC.

### 4.5 Consolidate automation candidates
For TCs marked `Playwright Automation Candidate: Yes`, combine them into the **smallest set of E2E flows** that still covers the acceptance criteria. The default target is **one happy-path TC** per story via Pattern I (Happy-path spine); add additional Happy Path TCs only when one of the carve-out reasons in Pattern I applies. One well-designed E2E walking the full happy path with embedded assertions typically subsumes 3–6 narrow TCs.

### 4.6 Re-verify acceptance criteria coverage
After all merging, build an explicit **AC → TC coverage table** and include it in the saved output file (place it directly above the Summary section). Every acceptance criterion from the story — including items in "Edge Cases", "Error States", and "Out of Scope" — must trace to at least one TC.

Format:

```markdown
## Acceptance Criteria Coverage

| Acceptance Criterion | TC(s) |
|---|---|
| <quote or short paraphrase of the AC> | TC-001 |
| <next AC> | TC-002, TC-100 |
| <AC covered by a parameterized row> | TC-300 row 1 |
```

Rules:
- Quote or paraphrase the AC short enough to fit one cell. Do not summarize multiple ACs into one row — one AC per row.
- When an AC is covered by a row inside a parameterized TC (Pattern B/C/E), reference the row explicitly (e.g. `TC-300 row 1`, `TC-002 row "Team leader"`). This is the safeguard that makes parameterization-induced coverage gaps visible.
- If any AC has no TC, **stop and write one before saving**. Do not save the file with an incomplete coverage table.
- Out-of-scope items from the story must also appear in the table — typically traced to a "verify removed" security/regression TC (e.g. `TC-202`).

This table is the formal guard against consolidation drift. Do not skip it.

### 4.7 Report the consolidation
At the top of the output file, add a one-line summary:
```
Consolidation: <N> scenarios generated from 6 lenses → <M> after consolidation pass.
```
This makes the volume reduction visible to the reviewer.

## Step 5 — Save Output to docs/

After generating scenarios, always save them to `docs/test-scenarios-<Jira ID number>.md` in the project root.

- If the file does not exist, create it.
- If the file already exists, **append** new scenarios under a new dated heading rather than overwriting, so prior scenarios are preserved:

```markdown
## Scenarios added: YYYY-MM-DD — <feature or sprint context>
```

- Use the same scenario format defined in Step 3.
- Update the summary table at the bottom of the file with the new total counts.

## Step 6 — Upload Test cases to Jira
The user will review the test cases and send a approved list of test cases that have been approved to be uploaded to Jira. 

Input: User will either send the finalize list in text format or a list of TC numbers. 

Step 1: Prompt the user to review the test cases in the md file then approve the full list upload to Jira or to send in individual test cases ids
Step 2: Before creating any tickets, fetch the base user story from Jira and read its `components` field. Capture the component IDs as an array — e.g. `[{"id": "10234"}]`. If the story has no components set, proceed without a components field on the test case tickets.
Step 3: Create a Jira ticket for each approved TC on the AITEST board (containerId: 11695). On every ticket:
  - Set `components` to the value captured in Step 2 (same array of component IDs)
  - If the TC is a Playwright candidate, set the "Is Regression" field using: `"customfield_10272": {"id": "10476"}` (id 10476 = "Selected" — do not look this up, use it directly)
Step 4: Link each created ticket to the user story that it is related to

### Description Formatting Rules (MANDATORY — apply to every ticket created)

The Jira API requires Atlassian Document Format (ADF) for the `description` field. **Never use literal `\n`, `\n2`, or escape sequences for line breaks.** Every logical section must be its own ADF `paragraph` node.

Always structure the description as follows — copy this shape exactly, replacing the placeholder text:

```json
{
  "description": {
    "type": "doc",
    "version": 1,
    "content": [
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Category: <value>  |  Priority: <value>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Preconditions: <value>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Steps:" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "1. <step one>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "2. <step two>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Expected Results: <value>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Business Rule: <value>" }]
      },
      {
        "type": "paragraph",
        "content": [{ "type": "text", "text": "Suggested Layer: <value>  |  Playwright Candidate: <Yes/No>" }]
      }
    ]
  }
}
```

Rules:
- Each step in the Steps list = its own `paragraph` node. Do not concatenate steps into one block.
- Do not embed `\n` anywhere inside a `"text"` value — split into separate paragraph nodes instead.
- Do not use `hardBreak` nodes; paragraph nodes are sufficient and more reliable.
- The `version` field must always be `1`.

---

## Example Invocation

> "/create-scenarios <PROJECT>-XXXX"

The agent will:
1. Read the `project-domainknowledge` skill for domain context (business rules, user flows, field IDs)
2. If no Jira ticket was provided, stop and ask the user for one
3. Fetch the Jira ticket and verify it is a **User Story** — if not, stop and prompt the user for a User Story ticket
4. Pull the story details, acceptance criteria, and comments from Jira
5. Apply all 6 lenses to produce prioritised scenarios
6. Save output to `docs/test-scenarios: <JIRA ID>.md`

## Output Format
Write to **`docs/test-scenarios: <Jira ID>.md`** (one file per story). Use this template:

```
### TC-<NNN>: <Jira Ticket ID ex. <Jira ID>|<Title>
**Category**: <Happy Path | Business Rule | Security | Negative | Edge Case | UI State>
**Priority**: <P0 | P1 | P2 | P3>
**Preconditions**: <what must be true>
**Steps**: <numbered actions>
**Expected Results**: <what to verify>
**Business Rule**: <rule from domain skill>
**Suggested Layer**: <E2E | API | Component | Unit>
**Playwright Automation Candidate**: <Yes/No>
```

Numbering resets to TC-001 for each new story file. Ranges per category:
- TC-001–099: Happy Path
- TC-100–199: Business Rules
- TC-200–299: Security
- TC-300–399: Negative
- TC-400–499: Edge Cases
- TC-500–599: UI State

## Rules
- Be exhaustive — cover every flow in the domain skill
- Every scenario must trace back to a documented rule or discovered code behavior
- Don't just test happy paths — edge cases and negative paths find the most bugs

<!-- @managed-by: @exprealtytech/claude-standards -->

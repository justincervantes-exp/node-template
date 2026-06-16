---
name: qa-jira-test-review
description: QA review of test case cards (AITEST) linked to a dev card. Evaluates coverage completeness, scenario accuracy, and test card quality against the dev card's acceptance criteria.
argument-hint: <issue-key>
tools:
  - mcp__claude_ai_Atlassian__getJiraIssue
  - mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql
  - mcp__claude_ai_Atlassian__editJiraIssue
  - mcp__claude_ai_Atlassian__createJiraIssue
---

# QA Test Case Review

Evaluate whether the set of test cards linked to a development card provides correct,
complete, and well-structured coverage of that card's requirements. This is a review of
the test *cases* (AITEST cards), not the test *code*. Produce an honest assessment —
do not invent problems that do not exist. If coverage is solid, say so.

---

## Board Reference

### QA Board (AITEST)

| Field | Value |
|-------|-------|
| Project name | AI Generated Test Cases |
| Project key | `AITEST` |
| Project ID | `11695` |
| Site | `exprealtyengineering.atlassian.net` |
| Cloud ID | `3b5a773c-4358-4fcc-8a85-cb4077dbd831` |
| Issue key format | `AITEST-<number>` |
| Default issue type | Test Case (ID: `11374`) |

> Board ID for AITEST is not yet confirmed — it is not required for `getJiraIssue` or
> JQL searches.

---

## Phase 1 — Fetch the Dev Card

### Resolve the issue key

1. If the user provided a full issue key (e.g. `PROJ-123`), use it as-is.
2. If the user provided only a number, look for a Jira project key in the project's
   `CLAUDE.md`. If found, prepend it. If not found, ask the user which project the
   card belongs to before proceeding.

### Fetch the card

Call `getJiraIssue` with the resolved issue key. Request the full card data. Extract these fields:

   | Field | Path |
   |-------|------|
   | Summary | `fields.summary` |
   | Status | `fields.status.name` |
   | Issue type | `fields.issuetype.name` |
   | Story points | `fields.story_points` or `fields.customfield_10016` |
   | Description | `fields.description` — reproduce **verbatim, word for word**. Do not summarize, condense, or paraphrase under any circumstances. |
   | Acceptance criteria | `fields.customfield_10034` (if present) |
   | Labels | `fields.labels` |
   | Linked issues | `fields.issuelinks[]` — include link type + linked key for every entry |
   | Components | `fields.components[].name` |

4. If the issue is not found (404), report the key and ask the user to confirm the number.
5. From `fields.issuelinks[]`, extract every linked issue whose key begins with `AITEST-`.
   These are the test card candidates.

Do not proceed on partial data. If the dev card has no linked issues at all, report that
and stop.

---

## Phase 2 — Present and Confirm Test Cards

Present the discovered AITEST cards to the user:

```
Dev Card: <issue-key> — <Summary>

Linked test cards found:
  AITEST-<n1>  <link type>  <summary verbatim from linked issues array>
  AITEST-<n2>  <link type>  <summary verbatim>
  ...

Total: <N> test card(s) found.

Proceed with reviewing all <N>? (Yes to continue, or list specific cards to exclude.)
```

If **no AITEST cards** are linked, report:

```
No AITEST test cards are linked to <issue-key>.
Coverage review cannot proceed without linked test cards.
Consider checking whether test cards exist but are not formally linked in Jira.
```

Then stop. Do not attempt to search for test cards by other means unless the user
explicitly requests it and provides additional context.

Wait for explicit user confirmation before proceeding to Phase 3.

---

## Phase 3 — Bulk Fetch Test Cards

Once the user confirms, fetch all confirmed AITEST cards.

Build a JQL query in this pattern:

```
issueKey in (AITEST-101, AITEST-102, AITEST-103) ORDER BY created ASC
```

Call `searchJiraIssuesUsingJql` with that JQL. Extract these fields per card:

| Field | Path |
|-------|------|
| Summary | `fields.summary` |
| Status | `fields.status.name` |
| Issue type | `fields.issuetype.name` |
| Priority | `fields.priority.name` |
| Assignee | `fields.assignee.displayName` |
| Reporter | `fields.reporter.displayName` |
| Description / test steps | `fields.description` — reproduce **verbatim** |
| Acceptance criteria / test steps | `fields.customfield_10034` (if present) |
| Labels | `fields.labels` |
| Linked issues | `fields.issuelinks[]` — include type + linked key |
| Parent | `fields.parent.key` + `fields.parent.fields.summary` (if subtask) |

> **Custom field fallback:** The JQL search endpoint may not return all custom fields
> by default. If story points (`customfield_10016`) or acceptance criteria / test steps
> (`customfield_10034`) are missing from the bulk response, fall back to individual
> `getJiraIssue` calls for those specific cards. Note any fallbacks taken.

After extracting results, compare returned keys against the confirmed list. If any key
is absent from the results, report it as not found and confirm the number is correct.
Do not silently drop missing cards.

Wait for all card data before beginning analysis.

---

## Phase 4 — Analysis

Using the dev card's requirements (summary, description, acceptance criteria) as the
source of truth, evaluate the full set of test cards across these dimensions.

### Dimension 1 — Acceptance Criteria Coverage

For each acceptance criterion on the dev card:
- Is there at least one test card that directly targets this criterion?
- Is the test card's scenario an accurate representation of the criterion?
- Flag any AC that has no test card, or where the test card's description does not
  match the intent of the AC.

> Classification per AC line: **COVERED**, **GAP**, or **MISMATCH**

### Dimension 2 — Scenario Accuracy

For each test card:
- Does the test scenario described match what the dev card actually requires?
- Are the preconditions, steps, and expected outcomes consistent with the dev card?
- Flag any test card whose scenario contradicts or diverges from the dev card's intent.

> Classification per test card: **ACCURATE**, **INACCURATE**, or **AMBIGUOUS**

### Dimension 3 — Scope Creep

- Are any test cards testing behavior that is *outside* the scope of this dev card?
- Scope creep is not always wrong — flag it so the owner can decide whether it belongs
  on a different card or is intentional cross-coverage.

### Dimension 4 — Coverage Completeness

Beyond the explicit ACs, assess whether the test suite as a whole covers:
- The primary happy path
- Key error states or failure conditions mentioned or implied by the dev card
- Edge cases or boundary conditions described in the card

### Dimension 5 — Test Card Quality

For each test card, assess:
- Is the summary a clear, specific statement of what is being tested?
- Is the description (test scenario / steps) complete enough to execute without guessing?
- Are labels/tags present and correct per the project's tagging conventions?
- Is the card linked back to the dev card?

### Dimension 6 — Redundancy

- Are any test cards duplicating the same scenario without adding value?
- Do not flag complementary tests (e.g., happy path + same flow with different data)
  as duplicates — only genuine redundancy with no added value.

---

## Findings Classification

| Classification | Meaning |
|----------------|---------|
| **COVERED** | Acceptance criterion has clear, accurate test card coverage. |
| **GAP** | Criterion or scenario has no test card. |
| **MISMATCH** | Test card exists but does not correctly represent the criterion. |
| **ACCURATE** | Test card scenario matches dev card intent. |
| **INACCURATE** | Test card scenario contradicts or diverges from dev card. |
| **AMBIGUOUS** | Cannot determine correctness without more context. |
| **SCOPE CREEP** | Test card tests something outside this dev card's scope. |
| **QUALITY** | Test card covers the right thing but is poorly specified. |
| **REDUNDANT** | Duplicate coverage with no added value. |
| **SUGGESTION** | Not a problem, but an improvement worth considering. |

---

## Phase 5 — Output

### Full Inline Report

Print the complete report inline in the conversation. Do not truncate or summarize —
the full report is the output. Structure it as follows:

1. **Header**: Dev card key + summary, review date, list of test cards reviewed
2. **Dev Card Snapshot**: Summary, status, story points, components, acceptance criteria
   (verbatim), linked test cards
3. **AC Coverage Matrix**: Table mapping each AC to the test card(s) covering it, with
   COVERED / GAP / MISMATCH classification and reasoning
4. **Test Card Findings**: One section per AITEST card — scenario accuracy, quality
   assessment, and any specific findings
5. **Coverage Completeness Assessment**: Beyond ACs — happy path, error states, edge
   cases, and any project-specific concerns relevant to this feature
6. **Overall Verdict** with justification:

   | Verdict | Condition |
   |---------|-----------|
   | **COMPLETE** | All ACs covered, all test cards accurate, no significant gaps. |
   | **PARTIALLY COVERED** | Most ACs covered but gaps or mismatches exist. |
   | **SIGNIFICANT GAPS** | Multiple ACs uncovered or test cards are substantially inaccurate. |

7. **Required Actions** (if any): Numbered list — new test cards needed, existing cards
   to correct, quality improvements. Written precisely enough that the person acting on
   them knows exactly what to do.
8. **Positive Notes** (optional): If particular test cards are notably thorough or
   well-written, say so briefly — honest review includes what is working.

The full report is always printed regardless of verdict.

## Phase 6 — Apply Updates

After printing the full report, present a
numbered list of every actionable update identified during the review. Include only items
that can be applied directly to a Jira card — do not include items that require human
judgment or dev/PM action.

Format the list as:

```
Suggested updates ready to apply:

  1. AITEST-<n> — <what will be changed and to what value>
  2. AITEST-<n> — <what will be changed and to what value>
  3. [NEW CARD] — <summary of test card to create, linked to <issue-key>>
  ...

Apply all, a subset (list numbers), or none?
```

Wait for the user's response before making any changes.

### If the user approves all or a subset

For each approved update, execute in order and confirm each one as it completes:

**Updating an existing AITEST card:**
- Call `editJiraIssue` with `issueIdOrKey` set to the AITEST card key.
- Apply only the specific fields called out in the update (summary, description, labels,
  linked issues, etc.). Do not overwrite fields that are not part of the approved change.
- Confirm: `Updated AITEST-<n>: <what was changed>.`

**Creating a new test card (GAP):**
- Call `createJiraIssue` with:
  - `project`: `AITEST`
  - `issuetype`: `Test Case` (ID `11374`)
  - `summary`: the proposed summary from the update list
  - `description`: a full test scenario matching the gap identified in the review
  - Link the new card to the dev card after creation using the appropriate link field if available.
- Confirm: `Created AITEST-<new key>: <summary>.`

After all approved updates are applied, print a short completion summary:

```
Updates applied:
  - AITEST-<n>: <change made>
  - AITEST-<new key>: created
  ...

Updates skipped:
  - <number>. <original item> (not approved)
```

### If the user approves none

Acknowledge and stop. Do not modify any Jira cards.

---

## Constraints

- Do not fabricate findings. If test coverage is complete and accurate, say so.
- Do not soften genuine gaps to avoid friction.
- Do not review the test *code* (e.g. Playwright spec files) — only the Jira test cards.
  If code-level review is needed, that is a separate task.
- All findings must cite specific text from the dev card or test card — not vague
  assertions.

$ARGUMENTS

<!-- @managed-by: @exprealtytech/claude-standards -->

---
name: qa-refinement-review
description: QA refinement review of a dev Jira card. Evaluates the card across seven dimensions and produces a verdict and full report.
argument-hint: <issue-key>
tools:
  - mcp__claude_ai_Atlassian__getJiraIssue
  - mcp__claude_ai_Atlassian__addCommentToJiraIssue
---

# QA Refinement Review

Evaluate a development Jira card from a QA perspective. Determine whether the card
contains sufficient information to design a complete, meaningful test suite. Produce an
honest assessment — positive, negative, or mixed — with specific, actionable findings.
Do not invent gaps that do not exist. If the card is well-formed, say so.

---

## Step 1 — Fetch the Card

### Resolve the issue key

1. If the user provided a full issue key (e.g. `PROJ-123`), use it as-is.
2. If the user provided only a number, look for a Jira project key in the project's
   `CLAUDE.md`. If found, prepend it. If not found, ask the user which project the
   card belongs to before proceeding.

### Fetch the card

Call `getJiraIssue` with the resolved issue key and pass the following `fields` array to
ensure all required data is returned:

```
["summary", "status", "issuetype", "priority", "assignee", "reporter", "sprint",
 "story_points", "customfield_10016", "description", "customfield_10034", "labels",
 "fixVersions", "issuelinks", "parent", "components", "comment"]
```

Extract these fields from the response:

   | Field | Path |
   |-------|------|
   | Summary | `fields.summary` |
   | Status | `fields.status.name` |
   | Issue type | `fields.issuetype.name` |
   | Priority | `fields.priority.name` |
   | Assignee | `fields.assignee.displayName` |
   | Reporter | `fields.reporter.displayName` |
   | Sprint | `fields.sprint.name` (if present) |
   | Story points | `fields.story_points` or `fields.customfield_10016` |
   | Description | `fields.description` — reproduce **verbatim, word for word**. Do not summarize, condense, or paraphrase under any circumstances. |
   | Acceptance criteria | `fields.customfield_10034` (if present) |
   | Labels | `fields.labels` |
   | Fix version | `fields.fixVersions[].name` |
   | Linked issues | `fields.issuelinks[]` — include type + linked key |
   | Parent | `fields.parent.key` + `fields.parent.fields.summary` (if subtask) |
   | Components | `fields.components[].name` — list all values present |

### Prior Review Check

After retrieving the issue, inspect `fields.comment.comments[]` (if present) for any
comment whose body contains the phrase `"QA Refinement Review"` or
`"QA refinement review was completed"`.

- If **no matching comment** is found, continue normally.
- If **one or more matching comments** are found:
  - Report to the user: "A QA refinement review comment was already posted on
    <issue-key> on <date of most recent matching comment> by <author>. This step may
    have already been completed."
  - Ask: "Do you want to run the review again anyway? (yes / no)"
  - If the user says **no**, stop here.
  - If the user says **yes**, continue with the review as normal.

4. If the issue is not found (404), report the key and ask the user to confirm the number.
5. If the issue type is Epic, note it and ask which child story to review — do not review the Epic itself.
6. If the issue is a subtask, flag it and include the parent key. The parent may need to be reviewed for full scope.

Do not begin the review on partial data.

### Component Pre-Check

Before entering the review framework, validate the components field:

| Count | Classification | Action |
|-------|----------------|--------|
| Exactly 1 | **PASS** | Proceed normally. Include the component name in the Card Snapshot. |
| 0 | **BLOCKER** | Card has no component assigned. Flag in findings. Note that component assignment is required before QA planning can begin. |
| 2 or more | **GAP** | Card spans multiple components. Flag in findings. Each component should typically map to a distinct scope of work — confirm with the dev or PM whether this card should be split or whether one component is the primary. |

---

## Step 2 — Review Framework

Evaluate the card against each dimension below. For each, produce a finding classified as:

| Classification | Meaning |
|----------------|---------|
| **PASS** | Sufficient. No action needed. |
| **GAP** | Information is missing but the card could be refined without rework. |
| **RISK** | Ambiguity or missing detail that could cause misaligned tests or wasted QA effort. |
| **BLOCKER** | Card cannot be testably refined without this information. Work should not proceed to sprint. |
| **SUGGESTION** | Not a gap, but an improvement that would make testing easier or more reliable. |

**RISK vs. SUGGESTION calibration:** When the omission could cause two QA engineers to write
conflicting test expectations — or force QA to make an assumption the developer should have
specified — classify as **RISK**, not **SUGGESTION**.

All findings must cite specific text from the card (or the absence of expected text) — not
vague assertions.

### Dimension 1 — Summary & Scope Clarity

- Is the summary a clear, unambiguous statement of what is being built or changed?
- Is the scope bounded? (i.e., can a QA engineer know what is *in* vs *out*?)
- Are there vague terms ("improve", "fix", "update") without specifics?

### Dimension 2 — Acceptance Criteria

- Are acceptance criteria present?
- Are they written in testable form? (Given/When/Then, or clear pass/fail conditions)
- Do the criteria cover the primary happy path?
- Do they address edge cases, error states, or boundary conditions?
- Are there implied behaviors that are not stated as criteria?

### Dimension 3 — User / Actor Clarity

- Is it clear who (which role, persona, or system) initiates or is affected by this change?
- If roles matter for behavior differences, are they called out?

### Dimension 4 — Data & State Requirements

- Are test data requirements implied or stated?
- Are preconditions for the scenario defined?
- Does the card depend on external state or third-party systems that is not explained?

### Dimension 5 — API / Integration Surface

- If the change touches an API route, is the request/response contract described or linked?
- If a third-party system is involved, is behavior under failure or degraded conditions
  addressed?

### Dimension 6 — Non-Functional & Edge Cases

- Are performance, accessibility, or error-state expectations noted where relevant?
- Are there race conditions, async behaviors, or retry scenarios implied by the feature?
- Are destructive or irreversible actions (deletes, submissions) flagged with appropriate
  guard expectations?

### Dimension 7 — Testability

- Can the described behavior be verified through the existing test layers (E2E, API, smoke)?
- Is there any behavior that is inherently untestable as described? If so, flag it.
- Are there dependencies on tooling, environments, or data that are not in place?

---

## Step 3 — Verdict

After evaluating all dimensions, issue an overall verdict:

| Verdict | Condition |
|---------|-----------|
| **READY FOR QA PLANNING** | No BLOCKERs. All gaps are minor or have suggestions. |
| **NEEDS REFINEMENT** | One or more GAPs or RISKs that should be resolved before sprint planning. |
| **NOT READY** | One or more BLOCKERs. Card must be refined before QA can plan any tests. |

---

## Step 4 — Output

### Full Inline Report

Print the complete report inline in the conversation. Do not truncate or summarize — the
full report is the output. Structure it as follows:

1. **Header**: Card key, summary, review date
2. **Card Snapshot**: Summary, status, issue type, component(s), story points, linked
   issues — key fields as retrieved from Jira
3. **Dimension-by-Dimension Findings**: Every dimension listed with its classification
   and reasoning. PASS dimensions should be noted briefly; do not omit them. Include the
   component pre-check result as the first finding.
4. **Overall Verdict** with justification
5. **Required Actions** (if any): Numbered list of specific changes the dev or PM should
   make, written precisely enough that the person acting on them knows exactly what to
   add, change, or remove
6. **QA Notes** (optional): Early thoughts on test approach, test data needs, or suite
   placement — include only if there is something genuinely useful to say

The full report is always printed regardless of verdict. A READY verdict still deserves
a record.

### Jira Comment Prompt

After printing the full report, ask the user:

> Post this review as a comment on <issue-key> in Jira? (yes / no)

If the user confirms:
- Build the comment body using the **Jira Comment Format** defined below.
- Call `addCommentToJiraIssue` with `issueIdOrKey` set to the card key and the formatted
  comment as the body.
- Confirm to the user that the comment was posted.

#### Jira Comment Format

The comment must be structured so the card owner can copy it and paste it directly into
Claude to apply the required changes. Use this exact structure:

```
A QA refinement review was completed for this card. To apply the required changes, copy
this comment and paste it into Claude Code. Claude will update <issue-key> in Jira with
the changes listed under "Required Actions" below.

---

## QA Refinement Review — <issue-key>
*Reviewed: <date>*

### Verdict: <VERDICT>
<one-sentence justification>

---

### Findings

<dimension-by-dimension findings, including the component pre-check>

---

### Required Actions

<numbered list of specific, directive-style changes — written as instructions Claude can
execute, e.g. "Add an acceptance criterion covering the error state when the API returns
a 500" rather than "The error state is not addressed">

---

### QA Notes
<if present>
```

Key formatting rules for the Required Actions section:
- Each item must be written as a direct instruction ("Add...", "Clarify...", "Remove...",
  "Define..."), not as an observation ("The card lacks...").
- Each item must reference the specific field or section to update (e.g., "in the
  Acceptance Criteria field", "in the Description").
- If there are no required actions (READY verdict), write: "No required actions."

If the user declines, do nothing further.

---

## Constraints

- Do not fabricate findings. If a card is well-written, the verdict is READY and the findings list is short.
- Do not soften genuine blockers to avoid friction.
- Do not summarize or paraphrase the card description — reproduce it verbatim in the Card Snapshot.

$ARGUMENTS

<!-- @managed-by: @exprealtytech/claude-standards -->

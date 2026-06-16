---
name: claude-skill-change-request
description: Request a change to the claude-standards package. Use when you encounter missing, unclear, or incorrect guidance in the standards — not a codebase bug or Jira configuration issue. Claude researches the standards, proposes an exact change, and (with your approval) creates a task in the CLAUD Jira board.
disable-model-invocation: false
argument-hint: "<describe the problem you encountered, or leave blank to be prompted>"
---

# Skill: Standards Change Request

Use this skill when you hit a gap, ambiguity, or error in the `@exprealtytech/claude-standards` package — regardless of what role you are in or what you were doing when you found it (product manager, developer, QA, designer). The output is a Jira task in the CLAUD board that documents the problem and proposes an exact fix.

**You cannot change the standard yourself.** This skill creates a well-documented proposal. A standards maintainer reviews and applies the change.

---

## Known: CLAUD Board

These details are fixed — do not look them up or ask the user:

| Field | Value |
|-------|-------|
| Cloud ID | `3b5a773c-4358-4fcc-8a85-cb4077dbd831` |
| Project key | `CLAUD` |
| Project ID | `13588` |
| Task issue type ID | `10002` |

---

## Step 1 — Capture the Problem

Check `$ARGUMENTS` first. If a description was passed in, use it as the starting problem statement.

If no arguments were provided, and you are currently in a conversation where work was just happening, look at the recent context to extract:
- What the user was trying to do
- What Claude did wrong or got confused about
- What guidance was missing or misleading

If the context is insufficient, ask the user the following questions **all at once**:

1. **What were you trying to do?**
2. **What went wrong or was confusing?**
3. **What do you think the standard should say?** _(optional — Claude will propose if left blank)_

Do not proceed until you have enough to clearly state the problem.

---

## Step 2 — Discover and Research the Standards



1. **Read the index:** Read `CLAUDE.md` from the root of the standards package. This file lists all current standards files and what each covers. Use it to identify which files are relevant to the reported problem.

2. **Read the relevant files:** Read each relevant standards file in full.

3. **Check skills:** If a skill may have contributed to the problem (e.g. the user was running `/generate-jira-card`), read that skill file too.

4. **Glob for unlisted files:** Run a glob for `**/*.md` within the standards package root to catch any files not yet listed in the index.

5. **Grep for existing occurrences:** If the problem involves missing or misplaced information, grep the entire package for related keywords to find every existing location where that information currently lives — even partially. You will need this in Step 3 to clean up duplicates.

For each file you read, identify:
- Whether it contains the gap or error
- Which section is affected
- The exact current text (quote verbatim) or "MISSING — does not exist"

---

## Step 3 — Propose the Change

Before drafting, ask yourself: **Is this the right file and section for this change, or is there a better architectural home?**

- If the same information would need to be added to multiple files, that is a signal a new dedicated file should own it instead.
- If you are appending a fact to a file that is about something else, that is a signal the fact belongs elsewhere.
- If a file already partially covers this and a targeted addition is genuinely the right fit, that is acceptable — but make the case explicitly.

Do not bolt changes onto existing files to avoid creating a new one. Do not duplicate information across files.

### When the correct fix is a new canonical file

Creating the new file is only half the job. You must also eliminate the scattered content it replaces:

1. **Find every existing location** — use the grep results from Step 2 to identify every file that currently contains the same information (fully or partially).
2. **Delete the duplicated content** — for each such location, propose removing the lines that the new file now owns.
3. **Replace with a cross-reference** — add a single line pointing to the new canonical file in place of the removed content.

A new canonical file that coexists alongside the original scattered content has not fixed the duplication — it has made it worse.

### Change block format

One block per file (include DELETE blocks alongside CREATE and ADD blocks):

```
FILE:    <path within standards package>
SECTION: <section heading, or "NEW FILE">
ACTION:  <CREATE | ADD | REPLACE | DELETE>

CURRENT TEXT:
<verbatim quote, or "MISSING">

PROPOSED TEXT:
<exact replacement, cross-reference line, or "REMOVE — no replacement needed">

RATIONALE:
<why this is the correct home / why this content is removed>
```

If a new file is the right answer, provide its full content as `PROPOSED TEXT`.

---

## Step 4 — Present for Approval

Show the user a clean summary:

```
## Standards Change Request — Draft

**Problem:**
<one paragraph: what the user was doing, what went wrong>

**Root cause:**
<which file/section is missing or wrong, and why it caused the problem>

**Proposed change(s):**
<one block per file, as formatted in Step 3>

**What this does NOT change:**
<anything adjacent that is intentionally left alone>
```

Then ask:
> _"Does this accurately capture the problem and proposed fix? Reply 'yes' to create the Jira task, or tell me what to adjust."_

Do NOT create the Jira task until the user explicitly approves.

---

## Step 5 — Create the Jira Task

After explicit user approval, create the task using the known CLAUD board details above.

### Summary (title)
```
Standards Gap: <short description — under 80 characters>
```

### Issue type
Task (ID `10002`)

### Description (ADF format)

Structure with these ADF headings:

1. **Problem** — What the user was doing and what went wrong
2. **Context** — Where the user was working (e.g. "running /generate-jira-card")
3. **Current State** — Verbatim quote of existing text, or "MISSING"
4. **File(s) to Change** — Path(s) within the standards package and section(s)
5. **Proposed Change** — Exact text to add or replace, per file
6. **Rationale** — Why this is the correct architectural home; why the change prevents recurrence
7. **Acceptance Criteria:**
   - [ ] Proposed text is added/updated in the correct file(s)
   - [ ] No adjacent content contradicted or duplicated by the change
   - [ ] Claude would not repeat the original mistake after the change
   - [ ] `CLAUDE.md` index updated if a new file was added
   - [ ] npm package version bumped and published

### After creating
- Set `customfield_12204` to `{"id": "12461"}` (AI Created = Yes) via `editJiraIssue`
- Assign to current user via `atlassianUserInfo` → `editJiraIssue`

Return the task key and URL to the user.

---

## Constraints

- Never modify any file in the standards package — this skill is read-only on the standards
- Never create the Jira task without explicit user approval
- Always use the CLAUD project board — never any other project board
- Always set AI Created (`customfield_12204: {"id": "12461"}`) on every task created
- Propose the architecturally correct change, not the easiest one

<!-- @managed-by: @exprealtytech/claude-standards -->

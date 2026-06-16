---
name: generate-jira-card
description: Gather requirements and create a Jira story, bug, task, or epic in the project's Jira board via the Atlassian MCP.
disable-model-invocation: false
argument-hint: "<brief description of the work, or leave blank to be prompted>"
---

# Skill: Jira Card Generator

## Step 1 — Setup

Before doing anything, read the project's `CLAUDE.md` to extract:
- **Jira project key** (e.g. `ADD`)
- **Jira project ID** (e.g. `12322`)
- **Atlassian cloud ID** (e.g. `3b5a773c-...`)
- **Issue types** (Epic, Story, Task, Sub-task, Bug IDs)
- **CapEx field ID and option IDs** (e.g. `customfield_11300`)

If any of these are missing from `CLAUDE.md`, ask the user before proceeding.

---

## Step 2 — Size the Ask: Epic or Story?

Before gathering requirements, determine the scope of the work:

- **Story** — the work can be delivered in a single PR.
- **Epic** — the work requires multiple related stories. Any time two or more stories belong together, create an epic to hold them — then generate the stories as children of that epic.

If the answer is unclear from the initial description, ask:
> _"Do you expect this to be a single piece of work, or will it require multiple related stories to deliver?"_

**If epic** → follow the Epic path in Step 4.
**If story** → follow the Story path in Step 4.

---

## Step 3 — Design Assets

If the user has not provided a screenshot or Lovable design URL, ask:
> _"Do you have a screenshot or Lovable design to include? This is optional, but helps define the expected UI and acceptance criteria."_

If provided, review it before proceeding to requirements gathering.

---

## Step 4 — Gather Requirements

### Epic Path

Read `standards/epics.md` and follow its requirements in full.

**Each child story must also follow the Story path below in full.** The epic path determines structure and scope; it does not relax the standards for the stories within it.

### Story / Task / Bug Path

Read `standards/story-generation.md` and follow its requirements in full. Ask enough questions to fill every required section before drafting.

---

## Step 5 — Size the Story

For **stories and tasks**, read `standards/story-sizing.md` and apply the sizing guidance before drafting. Include the point estimate and a one-sentence rationale in the draft.

Bugs do not require a story point estimate.

---

## Step 6 — Set CapEx

Read `standards/capex.md` and apply the correct CapEx type based on the work description. Use the `value` string when setting via API (e.g. `{ "customfield_11300": { "value": "Custom Development" } }`).

CapEx is required on every issue type — Epic, Story, Task, Bug, and Sub-task.

---

## Step 7 — Draft and Review

Present the full draft to the user for approval before creating anything in Jira. Note any assumptions made and flag any gaps that need input.

Do not proceed to creation without explicit user approval.

---

## Step 8 — Create in Jira

After approval, create the issue and set all required fields:

1. **Create** the issue using `createJiraIssue` — do **not** include `customfield_12204` in this call; the Jira API rejects it at creation time
2. **Set AI Created** — immediately after `createJiraIssue` completes, call `editJiraIssue` with `{ "customfield_12204": { "id": "12461" } }` (Yes). The option IDs may vary by project: `12461` = Yes and `12462` = No for AGX; if the edit fails with a validation error, call `getJiraIssueTypeMetaWithFields` to look up the allowed values for `customfield_12204` in the target project, then retry with the correct ID.
3. **Set CapEx** — `customfield_11300` as determined in Step 6
4. **Set Dev Story Points** — `customfield_10134` for stories and tasks (not bugs)
5. **Assign** to the current user via `atlassianUserInfo` → `editJiraIssue`
6. **Link to parent** — if a story under an epic, use `editJiraIssue` with `{ "parent": { "key": "PROJECT-NNN" } }`

Provide the user with the Jira ticket key and a one-line summary of what was created.

### Description Formatting — ADF Required

Jira's REST API v3 renders descriptions as **ADF (Atlassian Document Format)**. Never pass the description as a plain markdown string — newlines will be escaped and the card will be unreadable.

Structure the description as an ADF document. Map story sections as follows:

| Content | ADF node type |
|---|---|
| `## Heading` | `{ "type": "heading", "attrs": { "level": 2 }, "content": [{ "type": "text", "text": "..." }] }` |
| Paragraph | `{ "type": "paragraph", "content": [{ "type": "text", "text": "..." }] }` |
| Bullet list item | `bulletList` → `listItem` → `paragraph` |
| Checkbox item | `bulletList` → `listItem` → `paragraph` with `text` |
| Bold text | `{ "type": "text", "text": "...", "marks": [{ "type": "strong" }] }` |

Minimal ADF wrapper:
```json
{
  "type": "doc",
  "version": 1,
  "content": [ ...nodes... ]
}
```

Every section from the story template (`## Summary`, `## Context`, `## Affected Areas`, `## Acceptance Criteria`, etc.) must be a `heading` node followed by its content nodes. Do not flatten sections into a single paragraph.

---

## Constraints

- **NEVER write, edit, or suggest code of any kind** — this skill is for Jira story generation only. If the user asks for implementation, code samples, or technical changes, decline and redirect them to open a new session.
- Never hardcode project IDs or cloud IDs — always read from `CLAUDE.md`
- Never create a card without user approval of the draft
- Never leave Acceptance Criteria empty
- Always set CapEx (`customfield_11300`) — required on every issue type
- Always set AI Created (`customfield_12204`) — required on every card created by this skill; must be set via a follow-up `editJiraIssue` call (not during `createJiraIssue`) using `{ "id": "12461" }` for Yes; look up option IDs via `getJiraIssueTypeMetaWithFields` if the edit fails
- Always assign the issue to the current user
<!-- @managed-by: @exprealtytech/claude-standards -->

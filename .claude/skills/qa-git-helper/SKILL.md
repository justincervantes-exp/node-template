---
name: qa-git-helper
description: Git workflow operations for the current project — create branches, open PRs, rebase daily, or delete branches.
tools:
  - Bash
  - Read
  - mcp__claude_ai_Atlassian__getJiraIssue
---

# qa-git-helper

Git workflow manager for the current project. Handles branch creation, PR creation, daily rebasing, and branch deletion — all enforcing the same branch lifecycle rules.

---

## Phase 0 — Verify QA Repo

This skill only runs in QA projects. All QA repos have `qa` in their name (case-insensitive).

Run:

```bash
basename "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
```

If the resulting directory name does **not** contain `qa` (case-insensitive), stop immediately and tell the user:

> "This skill only runs in QA repos (the repo directory name must contain `qa`). Current repo: `<name>`. Exiting."

Do not proceed to any later phase. Do not run any other git or Jira commands.

---

## Phase 1 — Parse Arguments

`$ARGUMENTS` may contain an action, a ticket ID, or both. Parse:

- **Action**: one of `fetch`, `commit`, `push`, `create-branch`, `create-pr`, `daily-rebase`, `merge-pr`, `delete-branch`
- **Ticket ID**: any token matching `ADD-\d+` (case-insensitive) or a bare number

If no action is recognized, present this menu and wait for a selection:

> "Which git action?
> - `fetch` — pull down latest remote state before starting work
> - `commit` — stage specific files and commit with an AI-generated message
> - `push` — publish or sync the current branch to GitHub
> - `create-branch` — cut a new branch from `main` for a Jira card
> - `create-pr` — open a PR from the current branch targeting `main`
> - `daily-rebase` — rebase the current branch against `main`
> - `merge-pr` — check for conflicts and merge the open PR into `main`
> - `delete-branch` — delete a branch after the Jira card is Done"

---

## Project Config

Jira project details (project key, site URL, board ID, cloud ID) are in this project's `CLAUDE.md` — already loaded in context. Use those values throughout this skill wherever project-specific Jira details are needed.

---

## Phase 2 — Get the Jira Ticket ID

**If the action is `fetch`, `commit`, `push`, or `merge-pr`, skip Phases 2 and 3 entirely and proceed directly to Phase 4 dispatch.** These actions do not use Jira data.

For all other actions: if a ticket ID was parsed from `$ARGUMENTS`, use it. Otherwise ask:

> "What is the Jira card ID? (e.g., ADD-123)"

Wait for input. If only a number was provided, prepend the project key from CLAUDE.md (e.g., `ADD-`). Do not proceed without a ticket ID.

---

## Phase 3 — Look Up the Card in Jira

Call `getJiraIssue` with the full issue key.

Retrieve:
- `fields.summary` — card title
- `fields.status.name` — card status

If the card is not found (404), stop and ask the user to verify the number.

---

## Phase 4 — Dispatch to Action

Read the action file and execute it. The card data from Phase 3 (ticket ID, summary, status) is already in context — the action file picks up from there.

- `fetch` → Read `.claude/skills/qa-git-helper/fetch.md`
- `commit` → Read `.claude/skills/qa-git-helper/commit.md`
- `push` → Read `.claude/skills/qa-git-helper/push.md`
- `create-branch` → Read `.claude/skills/qa-git-helper/create-branch.md`
- `create-pr` → Read `.claude/skills/qa-git-helper/create-pr.md`
- `daily-rebase` → Read `.claude/skills/qa-git-helper/daily-rebase.md`
- `merge-pr` → Read `.claude/skills/qa-git-helper/merge-pr.md`
- `delete-branch` → Read `.claude/skills/qa-git-helper/delete-branch.md`

$ARGUMENTS

<!-- @managed-by: @exprealtytech/claude-standards -->

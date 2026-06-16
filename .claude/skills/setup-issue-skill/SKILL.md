---
name: setup-issue-skill
description: Interactive setup wizard that reads your project files and fills in every <PROJECT_SPECIFIC> section in your generated generate-*-issue skill. Run once after first install. Invoke with /setup-issue-skill.
---

# /setup-issue-skill — Issue Skill Setup Wizard

This skill completes the configuration of your auto-generated `generate-*-issue` skill. It reads your project files to draft each section, then walks you through reviewing and confirming everything before writing the final file.

---

## Step 1 — Find the skill file

Look for `.claude/skills/generate-*-issue/SKILL.md` in the current working directory.

- If no file is found, stop and tell the user: _"No generate-*-issue skill found. Run `yarn install` (or `npm install`) first to generate it, then run /setup-issue-skill again."_
- If multiple matches exist, list them and ask which one to configure.
- Once found, read the full file contents and note the skill name and every `<PROJECT_SPECIFIC>` section that still needs to be filled in.

---

## Step 2 — Gather project context

Read the following files silently before asking the user anything:

```sh
# Project identity
cat package.json

# Project context, Jira config, architecture notes
cat CLAUDE.md

# Product description and feature overview
cat README.md 2>/dev/null || true

# Detect all GitHub repos referenced in git remotes
git remote -v 2>/dev/null
```

Also scan for additional repo references in `CLAUDE.md` (look for `github.com/exprealtytech/` patterns) and list any repos found.

Do not ask the user anything until this research is complete.

---

## Step 3 — Confirm Jira configuration

Using what you found in `CLAUDE.md`, check whether `{{JIRA_PROJECT_KEY}}` and `{{JIRA_CLOUD_ID}}` were already filled in by the postinstall.

**If either is still a placeholder**, ask the user directly:

> _"I couldn't detect your Jira project key from CLAUDE.md. What is it? (e.g. ADD, SDAI)"_

> _"I couldn't detect your Atlassian Cloud ID from CLAUDE.md. What is it? (UUID format, found in your Jira URL)"_

These are required. If the user types `skip` or leaves them blank, warn clearly:
> _"⚠ Without a Jira project key and Cloud ID, this skill will not be able to create issues. You can add them manually later in the skill file."_

---

## Step 4 — Draft and confirm each section

Work through every `<PROJECT_SPECIFIC>` section in order. For each one:

1. Use the context gathered in Step 2 to draft a specific, concrete replacement — no placeholders, no generic text.
2. Present the draft to the user with the section name and your reasoning.
3. Ask: _"Does this look right? Press Enter to accept, or type a replacement."_
4. Accept their input or keep your draft if they press Enter.

### Sections to fill in and how to approach each:

**Products** — Read the README and CLAUDE.md to identify distinct product surfaces the team owns. Look for named features, apps, or services. Draft 2–3 bullet points per product describing what it does, who uses it, and what markets it covers. If only one product is evident, remove the second block entirely. Ask the user to confirm or correct the product names and descriptions.

**Component field** — Look in CLAUDE.md for any mention of Jira components. If not found, ask:
> _"What are the Jira component names for this project? These must match exactly what's configured in your Jira project. (e.g. `DOC AI`, `Intake Tool`)"_

**Epic and Story path additions** — Based on the products, market scope, and any cross-team dependencies mentioned in CLAUDE.md, draft platform-specific clarifying questions. Focus on: which product, which market, what integrations, what failure states. Show your draft and ask the user to add, remove, or reword any question.

**Codebase research repos** — Start with the repo detected from `git remote`. Then discover related repos by running:

```sh
# Extract org and base prefix from the current repo name
# e.g. "exprealtytech/exp-inbnd-backend" → org=exprealtytech, prefix=exp-inbnd
org="exprealtytech"   # replace with detected org
prefix="<base-prefix>" # longest shared prefix, e.g. exp-inbnd not exp-inbnd-backend

gh api "orgs/${org}/repos?per_page=100&type=all" --jq '.[].name' \
  | grep "^${prefix}" \
  | grep -v "^${current_repo_name}$" \
  | sort
```

To derive the prefix: take the current repo name and strip the last hyphen-segment if it looks like a role suffix (e.g. `-backend`, `-frontend`, `-api`, `-ui`, `-web`, `-mobile`, `-service`, `-worker`). Use what remains as the prefix. If no suffix is recognizable, use the full repo name as the prefix.

Only suggest repos whose names start with that prefix — never surface unrelated repos from other platforms.

Present the matches to the user:
> _"I found these repos with the same prefix (`<prefix>`): [list]. Which ones does this project connect to? Press Enter to include all, or type a subset as `org/repo` pairs."_

If the user adds repos that don't match the prefix, include them but note them separately.

Fetch each confirmed repo's `CLAUDE.md` (falling back to `README.md`) and use what you learn to improve the **Products**, **Epic/Story path additions**, and **Platform-specific rules** sections before presenting them for review. Include all confirmed repos in the final shell loop.

**Labels** — Ask directly:
> _"Does this Jira project use labels? If yes, which ones should be applied to all issues? (Press Enter to skip labels)"_

**Platform-specific rules** — Based on everything gathered, draft 2–3 rules that are genuinely specific to this platform (market scoping requirements, cross-team constraints, etc.). Show them and ask the user to confirm or add their own.

---

## Step 5 — Final review and write

Once all sections are confirmed, show the user the complete updated skill file as a unified diff or full preview.

Ask for explicit final approval:
> _"Ready to write these changes to [skill file path]? (y/N)"_

Do not write anything without a `y` response.

On approval:
1. Write the updated file, replacing all `<PROJECT_SPECIFIC>...</PROJECT_SPECIFIC>` blocks with the confirmed content and removing the tags themselves.
2. Confirm: _"✓ Written to [path]. Next step: commit this file to your repo so the skill is available to your whole team."_

---

## Constraints

- **Never write the file without explicit user approval** — always show the full preview first.
- **Never leave a `<PROJECT_SPECIFIC>` tag in the output** — every section must be either filled in or explicitly removed.
- **Never leave `{{PLACEHOLDER}}` values in the output** — if the user skipped a required field, replace it with a clearly visible `TODO: set this value` comment instead.
- **Do not modify anything outside the `<PROJECT_SPECIFIC>` sections** — the structure, global skill reference, Jira config values, and constraints sections are not yours to change.

<!-- @managed-by: @exprealtytech/claude-standards -->

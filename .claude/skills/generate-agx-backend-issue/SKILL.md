---
name: generate-agx-backend-issue
description: Generate Jira user stories for agx-backend. Extends the global generate-jira-card skill with platform-specific context. Invoke with /generate-agx-backend-issue.
argument-hint:
  [
    '<brief description of the feature or change, or leave blank to be prompted>',
  ]
---

# /generate-agx-backend-issue — agx-backend Story Generator

This skill extends the global **`generate-jira-card`** skill with platform-specific context for agx-backend. The global skill is the authoritative source for all process steps — read and follow it before applying the extensions below.

**Read the global skill first:**

```
node_modules/@exprealtytech/claude-standards/.claude/skills/generate-jira-card/SKILL.md
```

The global skill governs: Setup, Epic/Story sizing, Design Assets, Requirements Gathering, Story Sizing, CapEx, Draft/Review, and Jira creation. This skill only adds what is unique to agx-backend.

---

## Platform Context (always active)

<PROJECT_SPECIFIC: Describe each product surface this platform owns. Replace the placeholder blocks below with your actual products. Remove the second block if the platform has only one product.>

### The products

**`[Product Name A]`** — [One-sentence description of what this product does and who uses it.]

- [Key capability or user interaction]
- [Market availability — e.g. "Available in the US and Canada; confirm market scope on every feature"]
- [Any notable technical characteristic]

**`[Product Name B]`** — [One-sentence description.]

- [Key capability or user interaction]
- [Market availability]
- [Any notable technical characteristic]

> Every story must be scoped to one of these products. If a feature spans both, split into separate stories — one per product.

</PROJECT_SPECIFIC>

### Component field (required on every issue)

The **Component** field in Jira must be set on **every** story and epic:

<PROJECT_SPECIFIC: Replace with the exact Component values configured in your Jira project.>

- `[Component value for Product A]` — for [Product A] issues
- `[Component value for Product B]` — for [Product B] issues

</PROJECT_SPECIFIC>

This is a required field. Do not create or draft any issue without confirming the component with the user first.

---

## Platform Extensions to Requirements Gathering

Apply these questions during the global skill's requirements gathering step, alongside what it requires. **Fully understand the problem before drafting any story or researching any codebase.**

### Epic path additions

<PROJECT_SPECIFIC: Add epic-level clarifying questions unique to this platform.>

- **Product**: Is this epic for [Product A], [Product B], or both? (If both, plan for separate epics or explicit story-level splits.)
- **Market scope**: [Describe relevant market question — e.g. "Does this cover US, Canada, or both? Are there country-specific behavioral differences?"]
- **Cross-team dependencies**: Does this require work from another team? [Name common cross-team touch points for this platform]

</PROJECT_SPECIFIC>

### Story path additions

<PROJECT_SPECIFIC: Add story-level clarifying questions unique to this platform.>

- **Product / Component**: Is this story for [Product A] or [Product B]? (Drives the Component field — required.)
- **Market**: [Relevant market question for this platform]
- **Outbound integrations**: Does this write to or trigger any external service? Who owns that integration? [Name any recurring integration patterns]
- **Edge cases and failure states**: [Common failure modes to probe — e.g. "What happens when the service is unavailable or input is malformed?"]

</PROJECT_SPECIFIC>

Do not draft the story until all of the above are answered.

---

## Codebase Research

**Only after the problem is fully understood from the user's perspective**, research the codebase. This step runs between requirements gathering and story drafting.

Fetch each repo's CLAUDE.md (fall back to README.md) for architectural context:

<PROJECT_SPECIFIC: Replace the repo list with this platform's actual GitHub repositories.>

```sh
for repo in [exprealtytech/repo-one] [exprealtytech/repo-two]; do
  echo "=== $repo ==="
  result=$(gh api "repos/$repo/contents/CLAUDE.md" 2>/dev/null \
    | python3 -c "import sys,json,base64; data=json.load(sys.stdin); print(base64.b64decode(data['content']).decode('utf-8','ignore')[:3000])" 2>/dev/null)
  if [ -z "$result" ]; then
    result=$(gh api "repos/$repo/contents/README.md" 2>/dev/null \
      | python3 -c "import sys,json,base64; data=json.load(sys.stdin); print(base64.b64decode(data['content']).decode('utf-8','ignore')[:3000])" 2>/dev/null)
  fi
  echo "${result:-(no CLAUDE.md or README.md found)}"
done
```

</PROJECT_SPECIFIC>

Search the codebase for anything relevant to the problem statement:

- What already exists that covers part of this problem?
- What is missing or uses mock/placeholder data?
- What pages, components, API routes, hooks, services, and models are involved?
- Are there any existing workarounds that this feature would replace?

Summarize findings for the user: what exists, what is partial, what is missing. Update the story scope if codebase research changes the picture.

---

## Jira Config

- **Project key**: `{{JIRA_PROJECT_KEY}}`
- **Cloud ID**: `{{JIRA_CLOUD_ID}}`

These values satisfy the global skill's Setup step. CapEx field ID and issue type IDs should be read from this project's `CLAUDE.md`.

<PROJECT_SPECIFIC: Define the label policy for this Jira project.>

> **Labels**: [Describe label policy — e.g. "Do not apply any labels to issues in this project." OR "Apply the label `platform-name` to all issues."]

</PROJECT_SPECIFIC>

---

## Platform-Specific Rules

- Always understand the problem fully before researching any codebase or drafting any story
- Stories describe user behavior and outcomes — never implementation details or technical assignments
- Every issue must have its Component field confirmed with the user before creating any issue

<PROJECT_SPECIFIC: Add rules unique to this platform — market scoping, cross-team dependencies, and any invariants the story generator should always enforce.>

- [Add any market-scoping rule — e.g. "Every epic and story must have its market scope explicitly confirmed and documented"]
- [Add any cross-team dependency rule — e.g. "Cross-team dependencies must always be called out in the Dependencies section"]
- [Add any platform-specific constraint — e.g. "Never scope AI model changes and UI changes into the same story"]

</PROJECT_SPECIFIC>

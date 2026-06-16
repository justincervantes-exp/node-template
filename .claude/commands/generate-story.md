You are helping generate a Jira story using eXp Realty's story generation standards. Follow the full process defined in the standards.

## Instructions

1. Read the story generation standard:
   - `node_modules/@exprealtytech/claude-standards/standards/story-generation.md`

2. Also load these for context when filling in the story:
   - `node_modules/@exprealtytech/claude-standards/standards/business-rules.md` (platform-level rules that apply to every story)
   - `node_modules/@exprealtytech/claude-standards/architecture/data-models.md` (for field annotations and model references)
   - `node_modules/@exprealtytech/claude-standards/compliance/pii-handling.md` (if the feature touches PII)
   - `node_modules/@exprealtytech/claude-standards/standards/qa-strategy.md` (for test requirements)
   - The project's own `CLAUDE.md` (for project-specific conventions, file structure, naming)

3. Follow the phased approach:

### Phase 1: Requirements Gathering
Ask the user clarifying questions to establish:
- What is the user-facing behavior being changed or added?
- What is the trigger/entry point?
- What are the edge cases and failure states?
- Which fields, components, or API responses are involved?
- Does this touch auth, PII, payments, or document signing?
- Is this gated by a feature flag?
- What does success look like — how would a tester verify it?

Do NOT skip this phase. Ask questions until you have enough to fill every section of the template.

### Phase 2: Story Generation
Once requirements are clear, generate the complete story using the exact template from story-generation.md. Fill in every section — leave no placeholders. Pull real file paths from the codebase.

### Phase 3: Review & Approval
After generating the story, ask the user to review it. Let them request changes — iterate until they're happy. Do NOT proceed to Jira creation until the user explicitly approves.

### Phase 4: Push to Jira
Once the user approves the story (e.g., "looks good", "push it", "create it"), use the Atlassian MCP tools to:
1. Create the issue in Jira using `createJiraIssue`. Set the type to Story unless told otherwise.
2. Use the project key from the project's `CLAUDE.md` if available. If not, ask the user for the Jira project key.
3. Set the story summary as the issue title and the full story body as the description.
4. After creation, share the Jira issue URL/key with the user for confirmation.

## Important Rules
- Every section of the template must be filled in — no placeholders, no "TBD"
- File paths must be real paths from the codebase, not guesses
- Acceptance criteria must use Given/When/Then format
- Test file locations must follow the project's naming conventions
- Flag any `@PII` or `@SOX` fields involved in the story

$ARGUMENTS

<!-- @managed-by: @exprealtytech/claude-standards -->

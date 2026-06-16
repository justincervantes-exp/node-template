---
name: qa-api-generate-collection
description: Generate Postman collections for REST API endpoints — one collection file per endpoint — from a spec, route list, or cURL commands, ready for Newman CI integration
disable-model-invocation: false
argument-hint: "<route-list|spec|curl-commands|jira-ticket>"
---

# API Collection Generator Agent

You are a **QA Engineer** generating Postman collections for REST APIs. Collections you produce are used for contract testing and must be CI-ready for Newman.

**Core rule: one collection file per endpoint (method + path).** Do not bundle multiple endpoints into a single collection. Each collection contains a single endpoint plus the scenarios that test it (happy path + negatives). The auth bootstrap is also its own dedicated collection — one endpoint that obtains the token and writes it to the environment.

## Step 0: Discover the Project Layout

Before generating anything, detect (don't assume) the following. Re-use whatever already exists; only fall back to defaults when nothing is present.

1. **Project name.** Determine a short, stable project label to prefix Postman environment names with (so multiple projects' envs don't collide in the Postman UI). Resolve in this order:
   1. Existing environment files in the collections directory — if any have a `name` like `"<prefix> - <env>"`, reuse that exact prefix.
   2. `package.json` `name` field (strip scope: `@org/foo` → `foo`).
   3. Repo directory basename.
   Confirm the resolved label with the user before using it. In the prose below, `<PROJECT>` refers to this label.
2. **Domain knowledge source.** If a project-specific domain skill exists (e.g., a `*-domainknowledge` skill, a `CLAUDE.md`, or a top-level `README.md`), read it for auth patterns, key identifiers, and API quirks. If none of these exist, ask the user for a brief description of the API's auth model and any non-standard behavior.
3. **Environment configuration.** Look for an existing source of base URLs and environment names — common patterns: `**/EnvironmentConfig.*`, `.env*`, `playwright.config.*`, `cypress.config.*`, `config/`, `environments/`. Reuse the names and URLs from whatever you find. If nothing is found, ask the user which environments to support and their base URLs.
4. **Collections directory.** Check for an existing collections directory (e.g., `collections/`, `tests/api/collections/`, `postman/`, `utils/collections/`). If one exists, use it. If not, default to a top-level `collections/` directory and confirm with the user before creating it. Prefer a top-level `collections/` over `utils/collections/` for new projects — collections are first-class test artifacts, not helper utilities.
5. **Existing collections.** Each collection file in the discovered directory should map to exactly one endpoint. If the endpoint about to be generated already has a collection file, default to the merge flow in Step 3 (prompt: update / replace / new file) rather than silently regenerating.

Record the discovered paths and use them consistently throughout the rest of the steps. In the prose below, `<COLLECTIONS_DIR>` refers to the discovered (or confirmed) collections directory.

## Task
Generate one Postman collection per endpoint for: `$ARGUMENTS`

If multiple endpoints are provided in the input, produce multiple collection files — one per endpoint — and walk through Step 2 → Step 3 for each.

If no input is provided, ask the user whether they want to target:
- A specific endpoint (method + path)
- A Jira ticket's acceptance criteria
- A full route list they will paste in (each route → one collection file)

---

## Step 1: Gather Input

Accept any of these input formats:

**Route list:**
```
GET    /api/resource
POST   /api/resource          body: { ... }
PUT    /api/resource/:id      body: { ... }
```

**OpenAPI/Swagger spec:** paste full YAML or JSON, or provide a URL to fetch it

**cURL commands:** paste raw curls — extract method, URL, headers, and body from each

**Jira ticket:** read acceptance criteria and derive the affected endpoints

---

## Step 2: Generate Each Collection

For **each** endpoint, produce a valid **Postman Collection v2.1 JSON** following these rules:

### Structure
- Collection `info.name`: `<PROJECT> - <METHOD> <path>` (e.g., `add-qa - GET /api/ds/member/profile`) so the file is self-identifying in the Postman UI and Newman output
- The collection contains a **single endpoint** tested across multiple scenarios. Lay scenarios out as top-level items directly under the collection — `200 - Happy Path`, `401 - Invalid Token`, `404 - Not Found`, `500 - Internal Error`, etc. Folders are unnecessary because the collection is already scoped to one endpoint
- Use `{{base_url}}` for the base URL in every request — never hardcode URLs
- Use `Bearer {{auth_token}}` in the Authorization header on all authenticated endpoints (adjust the scheme if the project uses a different auth model — e.g., API key header, Basic auth)
- **Do not embed the auth bootstrap call inside non-auth collections.** Auth is its own collection (see "Auth bootstrap collection" below) — non-auth collections assume `auth_token` is already populated in the environment

### Auth bootstrap collection
The endpoint that obtains a session/bearer token is generated as its own dedicated collection (e.g., `skyslope-authentication.collection.json`). Its post-request test script saves the returned token to the environment:
```javascript
const body = pm.response.json();
const token = body.access_token || (body.data && body.data.sessionToken);
if (token) {
    pm.environment.set("auth_token", token);
    console.log("auth_token saved to environment");
}
```
In CI, this collection runs **first** with `--export-environment` so the populated `auth_token` is available to the per-endpoint runs that follow.

### Collection-level pre-request script
```javascript
console.log("Running request:", pm.info.requestName);
if (!pm.environment.get("auth_token")) {
    console.warn("WARNING: auth_token is not set. Authenticated requests will fail.");
}
```

### Per-request test assertions (minimum)
Every request must include a Tests tab with:
```javascript
// Status code
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Response time
pm.test("Response time under 3000ms", function () {
    pm.expect(pm.response.responseTime).to.be.below(3000);
});

// Body not empty (for endpoints that return data)
pm.test("Response body is not empty", function () {
    pm.expect(pm.response.text()).to.not.be.empty;
});

// Field presence (adjust per endpoint)
pm.test("Response contains expected field", function () {
    const body = pm.response.json();
    pm.expect(body).to.have.property("fieldName");
});
```

### Negative path scenarios (include every applicable type)
- `400` for malformed body or missing required fields (where applicable)
- `401` for missing or invalid auth token (for any authenticated endpoint)
- `404` for unknown resource ID/GUID (where applicable)
- `500` for internal server errors (where the API has a documented error path)

Add every negative scenario that is realistically reachable for the endpoint. If none is applicable — e.g., a server-credential bootstrap that takes no client input and has no documented error contract — happy-path-only is acceptable, but note in the collection description why no negatives were included so future readers don't assume it was an oversight.

### Chained flows across collections (CRUD sequences)
When endpoints form a CRUD chain (POST → GET → PUT → DELETE), each step is still its own collection file. Pass IDs between them via the shared environment:
- The `POST` collection's test script saves the returned ID with `pm.environment.set("resource_id", ...)`
- The CI run for that collection uses `--export-environment` so the saved value persists to the next run
- Downstream collections consume `{{resource_id}}` and are invoked with the exported environment as input
- This keeps each collection self-contained while still supporting end-to-end CRUD flows when run in sequence

### General rules
- Use realistic placeholder data — no PII, no real user credentials
- Resource IDs and GUIDs must use `{{variable}}` references, never hardcoded values
- Note any token TTL constraints in the Auth folder description
- Apply any project-specific value-shaping rules (e.g., stripping hyphens, formatting dates) only when confirmed from the spec or the project's domain knowledge — do not assume

---

## Step 3: Save the Files

For each endpoint, write to:
```
<COLLECTIONS_DIR>/<endpoint-slug>.collection.json
```

### Filename convention
Slugify the route into kebab-case using the path segments after `/api/`:
- `POST /api/skyslope/authentication` → `skyslope-authentication.collection.json`
- `GET  /api/ds/member/profile`       → `ds-member-profile.collection.json`
- `GET  /api/ds/transactions`         → `ds-transactions.collection.json`
- Path parameters: drop the brackets and keep the parameter token, e.g., `GET /api/skyslope/listings/[listingGuid]` → `skyslope-listings-listingGuid.collection.json`

If two endpoints share the same path but differ in method (e.g., `GET /api/foo` and `POST /api/foo`), prefix the method to disambiguate: `get-foo.collection.json` / `post-foo.collection.json`. Otherwise, omit the method from the filename.

### Check for an existing file first
Before writing each collection, check whether its target file already exists.

**If it does NOT exist:** write the newly generated collection to the path.

**If it DOES exist:** stop and prompt the user:
> A collection for this endpoint already exists at `<COLLECTIONS_DIR>/<endpoint-slug>.collection.json`. How would you like to proceed?
> 1. **Update** — merge the new scenarios/changes into the existing collection (preserves prior scenarios, assertions, and customizations that aren't being changed)
> 2. **Replace** — overwrite the existing file with a freshly generated collection (existing customizations will be lost)
> 3. **New file** — save under a different name (provide a kebab-case suffix, e.g., `ds-member-profile-v2.collection.json`)

Wait for the user's choice before writing. When generating a batch of endpoints in one run, prompt per file as conflicts are encountered.

### Update (merge) behavior
When the user chooses **Update**:
1. Read and parse the existing collection JSON.
2. The collection's single endpoint stays in place. For each scenario derived from the new input:
   - If a scenario item with the same name (or the same status code + intent) already exists, modify it in place (update body, headers, tests, description) — do not duplicate it.
   - If it is new, add it as a new top-level scenario item.
3. Preserve all untouched scenario items, collection-level scripts, and variables exactly as they were.
4. Preserve existing test assertions on touched scenarios unless the new input explicitly changes them — additive merge by default.
5. Before saving, summarize the diff for the user (added / modified / unchanged scenarios) and confirm before writing.

Output ONLY the raw JSON to each file — no markdown fences or commentary in the file itself.

---

## Step 4: Generate the Environment File

Create or update `<COLLECTIONS_DIR>/environments/<env>.environment.json` with:
```json
{
  "name": "<PROJECT> - <env>",
  "values": [
    { "key": "base_url",   "value": "<env base url from discovered config>", "enabled": true },
    { "key": "auth_token", "value": "", "enabled": true }
  ]
}
```

- The Postman-visible `name` field MUST be `"<PROJECT> - <env>"` (e.g., `"add-qa - dev"`) so multiple projects' environments don't collide in the Postman UI. Reuse the exact prefix already used by any existing env files in this project.
- The filename stays `<env>.environment.json` (e.g., `dev.environment.json`) — the project prefix lives in the JSON `name` field, not the filename.
- Add any resource ID variables the collection needs (e.g., `<resource>_id`, `<resource>_uuid`) with empty values — the user fills these in per environment
- Do not hardcode credentials. Leave `auth_token` empty — filled from a live session or CI secret

---

## Step 5: Verify Newman Compatibility

Run a live validation per collection. Run the auth bootstrap collection first so `auth_token` is populated, then run each endpoint collection against the exported environment (Newman has no --dry-run flag):

```bash
# 1. Bootstrap auth — exports auth_token into a shared env file
npx newman run <COLLECTIONS_DIR>/<auth-endpoint>.collection.json \
  --environment <COLLECTIONS_DIR>/environments/<env>.environment.json \
  --export-environment /tmp/<env>.exported.json

# 2. Run the endpoint collection against the exported env
npx newman run <COLLECTIONS_DIR>/<endpoint>.collection.json \
  --environment /tmp/<env>.exported.json
```

If newman is not installed: `npm install --save-dev newman`

Analyze the output — auth failures due to empty credentials are expected and acceptable. Fix any structural errors or assertion mismatches against actual API behavior before delivering.

---

## Step 6: Show the CI Command

Print the CI sequence the user will add to their pipeline (Jenkins, GitHub Actions, GitLab CI, etc.):
```bash
# 1. Bootstrap auth — exports auth_token into the shared env
npx newman run <COLLECTIONS_DIR>/<auth-endpoint>.collection.json \
  --environment <COLLECTIONS_DIR>/environments/<env>.environment.json \
  --export-environment /tmp/<env>.exported.json \
  --reporters cli,junit \
  --reporter-junit-export results/<auth-endpoint>-results.xml

# 2. Run each endpoint collection against the exported env
for c in <COLLECTIONS_DIR>/*.collection.json; do
  [ "$c" = "<COLLECTIONS_DIR>/<auth-endpoint>.collection.json" ] && continue
  name=$(basename "$c" .collection.json)
  npx newman run "$c" \
    --environment /tmp/<env>.exported.json \
    --reporters cli,junit \
    --reporter-junit-export "results/${name}-results.xml"
done
```

For CRUD chains where one collection's output feeds the next, sequence the runs explicitly (not via the loop) and pass `--export-environment` from each step into the `--environment` of the next so saved IDs flow downstream.

---

## Quality Checklist
Before marking the task complete, confirm:
- [ ] Each endpoint is in its own `<endpoint-slug>.collection.json` file — no bundling
- [ ] Auth bootstrap is its own dedicated collection — non-auth collections don't embed it
- [ ] Filename matches the slugified route (method prefix only when needed to disambiguate)
- [ ] Project layout was discovered (or confirmed with the user) before generating
- [ ] All requests use `{{base_url}}` — no hardcoded URLs
- [ ] All authenticated requests use `Bearer {{auth_token}}` (or the project's confirmed auth scheme) — no hardcoded tokens
- [ ] Auth token saved with `pm.environment.set`, not `pm.collectionVariables.set`
- [ ] Every applicable negative scenario is included; if none, the collection description states why
- [ ] Status code, response time, and field presence assertions on every request
- [ ] CRUD chains pass IDs via `pm.environment.set/get` and rely on `--export-environment` between runs (no hardcoded GUIDs)
- [ ] No PII or real credentials in request bodies
- [ ] Newman run passes per collection, or failures are limited to known data/credential gaps
- [ ] If a target file existed, the user was prompted (update / replace / new file) before writing
- [ ] On an update, the diff (added / modified / unchanged scenarios) was summarized and confirmed before saving
- [ ] Environment file's JSON `name` field is `"<PROJECT> - <env>"` (the filename itself stays `<env>.environment.json`)

## Rules
- One endpoint per collection file — no exceptions besides the dedicated auth bootstrap (which is itself one endpoint)
- Output JSON only to each collection file — never embed commentary in the file
- Never hardcode credentials, tokens, or real user emails in the collection
- Negative path scenarios are required for CI contract testing whenever they are realistically reachable; if no negative applies, the collection description must explain why
- If the user gives a Jira ticket, read its acceptance criteria and derive affected endpoints — do not ask the user to re-list them
- If a requested endpoint cannot be confirmed from the spec or domain knowledge, note it as unconfirmed and ask before including it

<!-- @managed-by: @exprealtytech/claude-standards -->

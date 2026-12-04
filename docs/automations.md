# Automations (Lab 05)

## Part A – Repeated Tasks Audit

Reviewing our last two weeks of work (`git log`, PRs #3–#8, `docs/notes/us-06.md`, `docs/notes/us-08.md`, and `docs/notes/lab04-weak-test.md`), we identified 5 tasks requested more than twice:

| Repeated task | Frequency (2 weeks) | Manual time / run | Best automation type | Selected? |
|---|---:|---:|---|---|
| Run tests, diagnose failures, fix source code, and re-run until green | 6 | ~10 min | Slash command (`/test-and-fix`) | **Yes (Part B)** |
| Review `git diff main...HEAD` against `docs/PRD.md` and `CLAUDE.md` before opening a PR | 5 | ~15 min | Read-only subagent (`code-reviewer`) | **Yes (Part C)** |
| Open `http://localhost:5173` in a browser to verify UI flows and take PR screenshots | 4 | ~8 min | MCP server (`playwright` in `.mcp.json`) | **Yes (Part D)** |
| Check national public holidays when planning TeamBoard sprint milestones | 3 | ~5 min | Custom MCP server (`holidays` in `tools/mcp-holidays/`) | **Yes (Part E Stretch)** |
| Draft PR descriptions from `git diff` + `.github/pull_request_template.md` | 4 | ~7 min | Slash command | Deferred |

We prioritized the highest `(frequency × time saved)` workflows first: `/test-and-fix` and `code-reviewer`, plus Playwright MCP for live UI verification and a custom `holidays` MCP server for sprint planning.

---

## 1. `/test-and-fix` (Slash Command)

**Goal** – Replaces the repetitive "run tests → inspect failure → patch source code → re-run" loop that we manually prompted 6 times across Labs 03–04, while preventing the agent from weakening or rewriting test assertions to make red tests pass.

**Design**
- **Type:** Custom slash command (`.claude/commands/test-and-fix.md`)
- **Input:** Optional test file or pattern via `$ARGUMENTS` (e.g. `server/src/__tests__/tasks.test.ts` or empty for full suite)
- **Output:** Either a one-line green summary (when all tests already pass), or a markdown table (`Failure | Fix | Files changed`) plus any unresolved failures after 3 rounds
- **Tools allowed:** `Bash(npm test *)`, `Read`, `Grep`, `Glob`, `Edit` — strictly limited to running tests and editing existing source files
- **Why a slash command (not a subagent):** We want to observe and approve each source-code fix directly in our main development conversation, and invoke it explicitly on demand right after writing red tests or refactoring.

**How to run it**
1. Ensure dependencies and the test database are prepared once after cloning:
   ```bash
   npm install
   cd server && npx prisma generate && DATABASE_URL=file:./test.db npx prisma db push
   ```
   *(On Windows PowerShell: `$env:DATABASE_URL="file:./test.db"; npx prisma db push`)*
2. In Claude Code (at repo root), run:
   ```text
   /test-and-fix
   /test-and-fix server/src/__tests__/tasks.test.ts
   /test-and-fix client/src/__tests__/board.test.tsx
   ```

**Before vs. after**

| Metric | Manual prompting | With `/test-and-fix` |
|---|---:|---:|
| Time to diagnose & fix 4 failing API tests (measured trial: 3 injected status-code bugs in `server/src/routes/tasks.ts`) | ~10 min | **1 min 22 sec** (1 round, 10/10 green) |
| Test integrity | Occasionally suggested changing test expectations to match buggy code | **0 test files touched** (`git diff -- server/src/__tests__ client/src/__tests__ e2e` verified empty) |
| Consistency | Required re-typing guardrails ("don't edit tests", "max 3 tries") every session | Guardrails travel with Git for every team member |

**Safety**
- **Must NOT edit test files** (`server/src/__tests__/`, `client/src/__tests__/`, `server/src/test/`, `client/src/test/`, `e2e/`): enforced via explicit prompt rule and verified after runs with `git diff -- server/src/__tests__ client/src/__tests__ e2e`.
- **No infinite fix loops:** hard cap of 3 rounds; if a test appears wrong, the command stops and explains why instead of altering it.
- **Least-privilege tool pre-approval:** `allowed-tools` only pre-approves `Bash(npm test *)` (not arbitrary shell commands like `rm` or `git push`), plus `Read`, `Grep`, `Glob`, `Edit`.
- **No `.env` edits or unapproved packages:** explicitly prohibited per `CLAUDE.md`.
- **Known gap:** Restricting `Edit` away from test directories is a prompt-level guardrail, not a hard filesystem lock. Teammates must still review `git diff --stat` before committing.

---

## 2. `code-reviewer` (Read-Only Subagent)

**Goal** – Replaces manual pre-PR diff checklists against `docs/PRD.md` and `CLAUDE.md` (done 5 times in Labs 03–04) without cluttering the main coding conversation with large diffs and review commentary.

**Design**
- **Type:** Subagent (`.claude/agents/code-reviewer.md`)
- **Input:** Current Git branch diff (`git diff main...HEAD`), `docs/PRD.md`, and `CLAUDE.md`
- **Output:** Structured findings list sorted by severity (`[HIGH|MED|LOW] file:line - problem - suggested fix`) followed by a binary verdict (`Ready for PR: yes` or `Ready for PR: no`)
- **Tools allowed:** `Read, Grep, Glob, Bash`
- **Tools explicitly disallowed:** `disallowedTools: Write, Edit`
- **Why a subagent (not a slash command):** Code review reads many files and diffs. Running it in an isolated context keeps the main session focused on implementation and enforces read-only separation of duties.

**How to run it**
In Claude Code on any feature branch:
```text
@agent-code-reviewer review my branch before I open the PR
```
Or via natural language:
```text
Use the code-reviewer subagent on my branch.
```

**Before vs. after**

| Metric | Manual pre-PR review | With `code-reviewer` subagent |
|---|---:|---:|
| Time to review `feat/us-09-task-priority` diff against PRD & `CLAUDE.md` | ~15 min | **1 min 30 sec** (Round 1) + **30 sec** (re-check) |
| Real bugs caught (measured on `feat/us-09-task-priority`) | Easy to miss subtle filter/validation edge cases | Caught **4 MED + 4 LOW** real issues (unvalidated `?priority=`, stale UI state on create/edit under active filter, missing edit-priority test); **0 false positives**; **0 files modified** |
| Main conversation context impact | High (full diff pasted into main session) | Minimal (isolated subagent context returns only findings + `Ready for PR: yes/no`) |

**Safety**
- **Read-only code editing block:** `Write` and `Edit` are omitted from `tools` AND explicitly listed in `disallowedTools: Write, Edit`, so the subagent cannot use file-editing tools.
- **Verification check:** After running the reviewer, confirm `git status` shows zero unintended file modifications.
- **Known gap:** The subagent has `Bash` so it can run `git diff main...HEAD`, `git status`, `npm run lint`, and `npm test`. In theory, a shell command (`sed -i`, redirection `>`) could modify files despite the prompt instruction. We mitigate this by keeping Claude Code's default permission mode enabled so every Bash invocation requires explicit human approval before executing.

---

## 3. Playwright MCP Server (Project-Scope `.mcp.json`)

**Goal** – Allows the agent to open the live TeamBoard app at `http://localhost:5173`, exercise full UI user flows (creating, filtering, moving, and deleting tasks), verify DOM updates, and capture screenshots for PRs without manual click-throughs.

**Design**
- **Type:** Official MCP server configured at project scope in `.mcp.json`
- **Package:** `@playwright/mcp@latest` (official Microsoft Playwright MCP server, run via `npx -y @playwright/mcp@latest`)
- **Inputs/Outputs:** Browser automation tools (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill_form`, `browser_take_screenshot`, etc.) returning accessibility snapshots and screenshots
- **Why MCP:** Standardizes browser interaction across Claude Code and other MCP-compatible IDEs via JSON-RPC, committed once in `.mcp.json` for the whole team.

**How to run it**
1. Pull the repo and restart Claude Code in the project root.
2. When Claude Code prompts to approve project-scoped MCP servers from `.mcp.json`, inspect `.mcp.json` first and approve `playwright`.
3. Verify connection with `/mcp` (or `claude mcp list` → `playwright ✔ Connected`).
   - *Windows troubleshooting:* If `npx` fails to launch on Windows without WSL, override locally or wrap with `cmd /c`:
     `claude mcp add --scope project playwright -- cmd /c npx -y @playwright/mcp@latest`
4. Start the app (`npm run dev`) in a separate terminal (or ask the agent), then prompt:
   ```text
   Use the Playwright tools to open http://localhost:5173, create a new High priority task through the UI,
   filter by High priority, verify the board updates correctly, and take a screenshot of the final state.
   ```

**Before vs. after**

| Metric | Manual browser verification | With Playwright MCP |
|---|---:|---:|
| Verify create → filter → move → reload flow & capture PR screenshot | ~8 min (switch windows, click flow, crop screenshot, paste) | **~2 min** (automated navigation, DOM verification, screenshot) |
| Bug detection | Easy to miss console errors or disabled button states | Inspects accessibility tree, button `disabled` states, and network responses directly |

**Safety**
- **Official source only:** Uses Microsoft's official `@playwright/mcp` package — no third-party unverified wrappers.
- **No secrets in `.mcp.json`:** Zero API keys, tokens, or credentials committed.
- **Localhost scope & human approval:** Only pointed at local `http://localhost:5173` during development; each MCP tool call is reviewed before approval.
- **Prompt-injection risk mitigation:** Never browse untrusted external websites in the same agent session that has file-write or `git push` permissions.

---

## 4. `holidays` Custom MCP Server (Part E Stretch – `tools/mcp-holidays/`)

**Goal** – Gives the agent instant access to real national public holidays (via the free, keyless Nager.Date API) when helping the team plan TeamBoard sprints, deadlines, and release schedules without manually searching holiday calendars.

**Design**
- **Type:** Custom Node.js stdio MCP server (`tools/mcp-holidays/holidays-mcp-server.mjs`), registered in `.mcp.json` using the portable project-relative path `${CLAUDE_PROJECT_DIR:-.}/tools/mcp-holidays/holidays-mcp-server.mjs`.
- **Dependencies:** `@modelcontextprotocol/sdk` and `zod` isolated inside `tools/mcp-holidays/package.json` (not added to root npm workspaces so `server/`, `client/`, and CI stay untouched).
- **Tools exposed (2):**
  1. `list_holidays(countryCode, year)` – returns all public holidays for a 2-letter ISO country code (`VN`, `US`, `DE`, etc.) and year (`2000`–`2100`).
  2. `is_holiday(countryCode, date)` – checks whether a specific `YYYY-MM-DD` date is a public holiday and returns the holiday's English and local names.
- **Friendly error handling:** Validates ISO country code format, year bounds, and real calendar dates (catching invalid dates like `2026-02-30`), plus handles HTTP 404 / timeouts cleanly with plain-English messages instead of stack traces.

**How to run it**
1. Install its isolated dependencies once:
   ```bash
   npm --prefix tools/mcp-holidays install
   ```
2. Verify both tools and friendly errors locally via the included MCP client smoke test:
   ```bash
   node tools/mcp-holidays/test-mcp.mjs
   ```
3. Approve the `holidays` server from `.mcp.json` in Claude Code (`/mcp` shows `holidays` with 2 tools), then ask:
   ```text
   Use the holidays MCP tool to list Vietnam (VN) public holidays in 2026 and check if 2026-09-02 is a holiday.
   ```

**Before vs. after**

| Metric | Manual lookup | With `holidays` MCP server |
|---|---:|---:|
| Look up Vietnam 2026 holidays & verify sprint release date | ~5 min (web search + cross-check) | **~3 sec** (2 MCP tool calls; verified 6/6 assertions in `test-mcp.mjs`) |
| Invalid input handling (`VNM`, `2026-02-30`) | Manual re-checking | Immediate actionable error message (no stack trace) |

**Safety**
- **Read-only external API:** Only sends `GET` requests to `https://date.nager.at/api/v3/PublicHolidays/...` with an 8-second timeout (`AbortSignal.timeout(8000)`).
- **No filesystem or shell access:** The server cannot read workspace files, execute commands, or mutate any local state.
- **No API keys needed:** Zero credentials stored in code or `.mcp.json`.
- **Portable path:** Uses `${CLAUDE_PROJECT_DIR:-.}` instead of a machine-specific absolute path so every teammate can run it after `npm --prefix tools/mcp-holidays install`.

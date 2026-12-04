# Lab 05 – AI Engineering Log (Session 5)

## Summary
- Audited repeated prompts from Labs 03–04 (`docs/notes/us-06.md`, `docs/notes/us-08.md`, PRs #3–#8) and built 4 reusable project-scoped automations:
  1. `.claude/commands/test-and-fix.md` – slash command for test-fix-retest loops with strict no-test-editing guardrails.
  2. `.claude/agents/code-reviewer.md` – read-only senior reviewer subagent (`disallowedTools: Write, Edit`) checking diffs against `docs/PRD.md` and `CLAUDE.md`.
  3. `.mcp.json` – project-scoped Playwright MCP (`@playwright/mcp@latest`) and custom `holidays` MCP server.
  4. `tools/mcp-holidays/holidays-mcp-server.mjs` – Stretch custom MCP server wrapping Nager.Date public API with 2 tools (`list_holidays`, `is_holiday`) and friendly error messages.
- Documented all automations (Goal, Design, How to run, Before vs. after, Safety) in `docs/automations.md`.
- Used these automations to build and verify Feature 4 (`US-09 – Task Priority & Filter by Priority`).

## Real Trial Observations & Gotchas
- **`/test-and-fix` injected-bug test:** Deliberately broke 3 status codes (`400 -> 200` on `POST /api/tasks`, `404 -> 200` on `PUT` and `DELETE /api/tasks/:id`), causing 4/10 tests in `server/src/__tests__/tasks.test.ts` to fail. Fixed all 3 lines in `server/src/routes/tasks.ts` in 1 round (1 min 22 sec total) with `git diff -- server/src/__tests__ client/src/__tests__ e2e` verified empty.
- **Monorepo argument routing:** Root `npm test` runs `npm run test -w server && npm run test -w client`, so passing a single file path directly to `npm test` does not filter Vitest cleanly across both workspaces. We addressed this explicitly in `.claude/commands/test-and-fix.md` by routing `server/...` paths to `npm test -w server -- ...` and `client/...` paths to `npm test -w client -- ...`.
- **Custom MCP server verification (`tools/mcp-holidays/test-mcp.mjs`):** Connected via real `StdioClientTransport` MCP client; verified `tools/list` (`is_holiday`, `list_holidays`), friendly error messages for `'VNM'` and `'2026-02-30'`, and live Nager.Date responses for Vietnam (`VN`) 2026 (`2026-01-01`, `2026-04-30`, `2026-05-01`, `2026-09-02`).
- **`code-reviewer` subagent trial on `feat/us-09-task-priority`:** Round 1 took ~1 min 30 sec, caught 4 MED + 4 LOW real issues (missing `GET /api/tasks?priority=` validation, stale filtered state in `handleCreate`/`handleSaveEdit`, missing edit-priority client test, missing post-reload priority badge E2E assertion) with 0 hallucinated lines and 0 files modified (`git status --short` empty). After fixing all 8 items, Round 2 took ~30 sec and returned `No issues found. Ready for PR: yes`.
- **Windows portability note:** Documented the `cmd /c npx -y @playwright/mcp@latest` fallback in `docs/automations.md` for Windows setups where `npx` is not invoked directly by stdio MCP hosts.

## Exit Ticket (Session 5)
**Question:** Name one risk of giving an agent more tools, and how you would limit it.

**Answer:**
- **Risk:** Giving an agent broad or excessive tools increases both **blast radius** (e.g., an agent or read-only reviewer with unrestricted `Bash` or `Write` access could accidentally modify tests, overwrite `.env`, or run destructive commands like `git push --force` / `rm -rf`) and **prompt-injection exposure** (e.g., a browser/MCP tool reading untrusted web content in the same session that has shell/file-write permissions), while extra tool schemas also bloat the context window and degrade tool selection.
- **How we limit it:**
  1. **Least privilege per role:** Explicitly list minimal `tools` and `disallowedTools` (e.g. `code-reviewer` has `disallowedTools: Write, Edit`; `/test-and-fix` only pre-approves `Bash(npm test *)`, never unrestricted `Bash`).
  2. **Human-in-the-loop approval & branch protection:** Keep default permission prompts for shell/MCP calls and keep `main` protected behind PRs + CI.
  3. **Official / audited MCP sources & zero committed secrets:** Only register official (`@playwright/mcp`) or team-audited read-only MCP servers (`tools/mcp-holidays/`), and never put API keys in `.mcp.json`.

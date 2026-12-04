---
description: Run the test suite, fix failures in source code (never in tests), repeat up to 3 times
argument-hint: [optional test file or pattern]
allowed-tools: Bash(npm test *) Read Grep Glob Edit
---
Run the test suite for TeamBoard:
- If `$ARGUMENTS` is empty, run `npm test`.
- If `$ARGUMENTS` targets a `server/` file or pattern (e.g. `server/src/__tests__/tasks.test.ts`), run `npm test -w server -- <relative-path-or-pattern>`.
- If `$ARGUMENTS` targets a `client/` file or pattern (e.g. `client/src/__tests__/board.test.tsx`), run `npm test -w client -- <relative-path-or-pattern>`.
- Otherwise run `npm test -- $ARGUMENTS`.

If all tests pass, reply with a concise one-line summary (pass count and scope) and stop.

If any tests fail:
1. Summarise each failure in one line (`test name -> reason`).
2. Fix ONLY the SOURCE code (`server/src/` and `client/src/`).
   - Do NOT edit any files under `server/src/__tests__/`, `client/src/__tests__/`, `server/src/test/`, `client/src/test/`, or `e2e/`.
   - Do NOT edit `.env` or add new npm dependencies.
   - Follow all conventions in `CLAUDE.md` (HTTP 400/404 `{ "error": "..." }`, strict TypeScript, no hardcoded `http://localhost:3000` in `client/src/`).
   - If you believe a test itself is wrong or outdated, STOP immediately and explain why instead of editing the test.
3. Re-run the exact same test command. Repeat at most 3 rounds.

Finish with:
- A markdown table: `| Failure | Fix | Files changed |`
- A short note listing anything that could not be fixed within 3 rounds (or "None" if all tests are green).

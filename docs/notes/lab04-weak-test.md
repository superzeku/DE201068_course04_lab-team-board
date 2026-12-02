# Weak Test Found & Fixed (Lab 04 – Part C)

## Weak Test Identified
- **File:** `client/src/__tests__/smoke.test.tsx`
- **Problem:** Originally rendered a hardcoded `<div>TeamBoard</div>` literal and asserted `expect(screen.getByText('TeamBoard')).toBeInTheDocument()`. That test never imported or exercised any application component, API call, or state logic—so `BoardPage` could be completely broken or deleted and the test would still pass.

## Fix Applied
- Replaced the hardcoded `<div>` with a real render of `<BoardPage />` (with `fetch` stubbed) that verifies:
  1. `/api/tasks` is requested on mount.
  2. All three Kanban column headings (`To do (0)`, `Doing (0)`, `Done (0)`) render.
  3. All three empty column placeholders (`No tasks`) appear.

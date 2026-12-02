import type { ColumnId, Task } from './types';

export const STORAGE_KEY = 'team-board-tasks';

const VALID_COLUMNS: ReadonlySet<string> = new Set<ColumnId>([
  'todo',
  'doing',
  'done',
]);

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    typeof record.column === 'string' &&
    VALID_COLUMNS.has(record.column) &&
    typeof record.createdAt === 'number' &&
    Number.isFinite(record.createdAt)
  );
}

export function loadTasks(): Task[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isTask);
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or private-mode write errors.
  }
}

export type TaskStatus = 'todo' | 'doing' | 'done';

export interface Task {
  id: number;
  title: string;
  status: TaskStatus;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  assignee?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  status?: TaskStatus;
  assignee?: string | null;
}

export const COLUMNS: ReadonlyArray<{ key: TaskStatus; label: string }> = [
  { key: 'todo', label: 'To do' },
  { key: 'doing', label: 'Doing' },
  { key: 'done', label: 'Done' },
];

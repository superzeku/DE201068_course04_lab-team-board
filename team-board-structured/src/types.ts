export type ColumnId = 'todo' | 'doing' | 'done';

export interface Task {
  id: string;
  title: string;
  column: ColumnId;
  createdAt: number;
}

export interface ColumnDefinition {
  id: ColumnId;
  label: string;
}

export const COLUMNS: readonly ColumnDefinition[] = [
  { id: 'todo', label: 'To do' },
  { id: 'doing', label: 'Doing' },
  { id: 'done', label: 'Done' },
];

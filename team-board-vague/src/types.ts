export type ColumnId = 'todo' | 'in_progress' | 'review' | 'done';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  columnId: ColumnId;
  priority: Priority;
  assigneeId: string | null;
  dueDate: string;
  tags: string[];
  createdAt: string;
}

export interface Column {
  id: ColumnId;
  title: string;
  accentColor: string;
}

import type { CreateTaskInput, Task, TaskPriority, UpdateTaskInput } from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export interface TaskFilters {
  q?: string;
  assignee?: string;
  priority?: TaskPriority | '';
}

export function fetchTasks(filters?: TaskFilters): Promise<Task[]> {
  const params = new URLSearchParams();
  const q = filters?.q?.trim();
  const assignee = filters?.assignee?.trim();
  const priority = filters?.priority?.trim();

  if (q) {
    params.set('q', q);
  }
  if (assignee) {
    params.set('assignee', assignee);
  }
  if (priority) {
    params.set('priority', priority);
  }

  const query = params.toString();
  return request<Task[]>(query ? `/api/tasks?${query}` : '/api/tasks');
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return request<Task>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
  return request<Task>(`/api/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteTask(id: number): Promise<{ deleted: boolean; id: number }> {
  return request<{ deleted: boolean; id: number }>(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
}

export function clearDoneTasks(): Promise<{ deletedCount: number }> {
  return request<{ deletedCount: number }>('/api/tasks/done', {
    method: 'DELETE',
  });
}

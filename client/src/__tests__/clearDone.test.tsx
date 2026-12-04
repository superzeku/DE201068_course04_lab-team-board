import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardPage } from '../pages/BoardPage';
import type { Task } from '../types';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 1,
    title: 'Sample task',
    status: 'todo',
    priority: 'medium',
    assignee: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('BoardPage Clear Done button (US-08)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('clears done tasks when clicking Clear Done', async () => {
    const initialTasks: Task[] = [
      makeTask({ id: 1, title: 'Keep todo', status: 'todo' }),
      makeTask({ id: 2, title: 'Finished work', status: 'done' }),
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/tasks') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify(initialTasks), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/tasks/done' && init?.method === 'DELETE') {
        return new Response(JSON.stringify({ deletedCount: 1 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);

    expect(await screen.findByText('Finished work')).toBeInTheDocument();
    const clearBtn = screen.getByRole('button', { name: /clear done/i });
    expect(clearBtn).toBeEnabled();

    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(screen.queryByText('Finished work')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Keep todo')).toBeInTheDocument();
    expect(clearBtn).toBeDisabled();
  });
});

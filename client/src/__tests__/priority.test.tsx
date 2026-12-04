import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardPage } from '../pages/BoardPage';

describe('BoardPage task priority (US-09)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('allows selecting priority when creating a task and displays priority badge', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/tasks') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/tasks' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as {
          title: string;
          assignee?: string | null;
          priority?: string;
        };
        return new Response(
          JSON.stringify({
            id: 42,
            title: body.title,
            status: 'todo',
            priority: body.priority ?? 'medium',
            assignee: body.assignee ?? null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }),
          {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);
    await screen.findByText('TeamBoard');

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Fix production outage' },
    });
    fireEvent.change(screen.getByLabelText(/^priority$/i, { selector: '#task-priority' }), {
      target: { value: 'high' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add task/i }));

    expect(await screen.findByText('Fix production outage')).toBeInTheDocument();
    expect(screen.getByText('High', { selector: '.priority-badge' })).toBeInTheDocument();

    const postCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(postCall).toBeDefined();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      title: 'Fix production outage',
      priority: 'high',
    });
  });

  it('filters tasks by priority via the filter dropdown', async () => {
    const allTasks = [
      {
        id: 1,
        title: 'Urgent API fix',
        status: 'todo',
        priority: 'high',
        assignee: 'Lan',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 2,
        title: 'Minor copy tweak',
        status: 'todo',
        priority: 'low',
        assignee: 'Minh',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('priority=high')) {
        return new Response(JSON.stringify([allTasks[0]]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(allTasks), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);
    expect(await screen.findByText('Urgent API fix')).toBeInTheDocument();
    expect(screen.getByText('Minor copy tweak')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/priority/i, { selector: '#filter-priority' }), {
      target: { value: 'high' },
    });

    await waitFor(() => {
      expect(screen.queryByText('Minor copy tweak')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Urgent API fix')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/tasks?priority=high', expect.anything());
  });

  it('edits task priority and hides card if updated priority no longer matches active filter', async () => {
    const highTask = {
      id: 7,
      title: 'Critical migration',
      status: 'todo',
      priority: 'high',
      assignee: 'Lan',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/tasks') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify([highTask]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/tasks/7' && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as {
          title?: string;
          assignee?: string | null;
          priority?: string;
        };
        return new Response(
          JSON.stringify({
            ...highTask,
            title: body.title ?? highTask.title,
            assignee: body.assignee !== undefined ? body.assignee : highTask.assignee,
            priority: body.priority ?? highTask.priority,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);
    expect(await screen.findByText('Critical migration')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/priority/i, { selector: '#filter-priority' }), {
      target: { value: 'high' },
    });
    expect(await screen.findByText('High', { selector: '.priority-badge' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Edit priority'), {
      target: { value: 'low' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.queryByText('Critical migration')).not.toBeInTheDocument();
    });

    const putCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(putCall).toBeDefined();
    expect(JSON.parse(String(putCall?.[1]?.body))).toMatchObject({
      title: 'Critical migration',
      priority: 'low',
    });
  });
});

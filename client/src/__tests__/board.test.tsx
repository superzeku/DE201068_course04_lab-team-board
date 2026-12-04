import { fireEvent, render, screen } from '@testing-library/react';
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

describe('BoardPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows validation error and does not POST when submitting blank title', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);
    await screen.findByText('TeamBoard');

    fireEvent.click(screen.getByRole('button', { name: /add task/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('disables move-left on To do cards and move-right on Done cards', async () => {
    const tasks: Task[] = [
      makeTask({ id: 1, title: 'First todo', status: 'todo' }),
      makeTask({ id: 2, title: 'Finished item', status: 'done' }),
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify(tasks), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    render(<BoardPage />);
    await screen.findByText('First todo');

    const moveLeftButtons = screen.getAllByRole('button', { name: '←' });
    const moveRightButtons = screen.getAllByRole('button', { name: '→' });

    expect(moveLeftButtons[0]).toBeDisabled();
    expect(moveRightButtons[0]).toBeEnabled();
    expect(moveLeftButtons[1]).toBeEnabled();
    expect(moveRightButtons[1]).toBeDisabled();
  });
});

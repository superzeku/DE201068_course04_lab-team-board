import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardPage } from '../pages/BoardPage';

describe('BoardPage empty state', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches /api/tasks and renders all three Kanban columns with zero counts', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<BoardPage />);

    expect(await screen.findByRole('heading', { name: /To do/i })).toHaveTextContent('To do (0)');
    expect(screen.getByRole('heading', { name: /Doing/i })).toHaveTextContent('Doing (0)');
    expect(screen.getByRole('heading', { name: /Done/i })).toHaveTextContent('Done (0)');
    expect(screen.getAllByText('No tasks')).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledWith('/api/tasks', expect.any(Object));
  });
});

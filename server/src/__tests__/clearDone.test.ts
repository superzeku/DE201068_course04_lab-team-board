import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';

describe('DELETE /api/tasks/done', () => {
  it('deletes all done tasks and keeps todo and doing tasks', async () => {
    await prisma.task.createMany({
      data: [
        { title: 'Todo task', status: 'todo' },
        { title: 'Doing task', status: 'doing' },
        { title: 'Done task 1', status: 'done' },
        { title: 'Done task 2', status: 'done' },
      ],
    });

    const res = await request(app).delete('/api/tasks/done');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deletedCount: 2 });

    const remaining = await prisma.task.findMany({ orderBy: { id: 'asc' } });
    expect(remaining.map((t) => t.title)).toEqual(['Todo task', 'Doing task']);
  });

  it('returns deletedCount 0 when there are no done tasks', async () => {
    await prisma.task.create({
      data: { title: 'Still active', status: 'todo' },
    });

    const res = await request(app).delete('/api/tasks/done');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deletedCount: 0 });
  });
});

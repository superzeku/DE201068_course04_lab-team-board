import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('Task priority (US-09)', () => {
  it('POST /api/tasks defaults priority to medium and accepts explicit low/high', async () => {
    const defaultRes = await request(app).post('/api/tasks').send({ title: 'Default priority task' });
    expect(defaultRes.status).toBe(201);
    expect(defaultRes.body.priority).toBe('medium');

    const highRes = await request(app)
      .post('/api/tasks')
      .send({ title: 'Urgent bugfix', priority: 'high' });
    expect(highRes.status).toBe(201);
    expect(highRes.body.priority).toBe('high');

    const lowRes = await request(app)
      .post('/api/tasks')
      .send({ title: 'Polish docs', priority: 'low' });
    expect(lowRes.status).toBe(201);
    expect(lowRes.body.priority).toBe('low');
  });

  it('POST /api/tasks and PUT /api/tasks/:id return 400 for invalid priority', async () => {
    const badCreate = await request(app)
      .post('/api/tasks')
      .send({ title: 'Bad priority', priority: 'urgent' });
    expect(badCreate.status).toBe(400);
    expect(typeof badCreate.body.error).toBe('string');

    const created = await request(app).post('/api/tasks').send({ title: 'Valid task' });
    const badUpdate = await request(app)
      .put(`/api/tasks/${created.body.id}`)
      .send({ priority: 'critical' });
    expect(badUpdate.status).toBe(400);
    expect(typeof badUpdate.body.error).toBe('string');
  });

  it('PUT /api/tasks/:id updates priority and persists it', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Refactor auth' });
    expect(created.body.priority).toBe('medium');

    const updated = await request(app)
      .put(`/api/tasks/${created.body.id}`)
      .send({ priority: 'high' });
    expect(updated.status).toBe(200);
    expect(updated.body.priority).toBe('high');

    const fetched = await request(app).get(`/api/tasks/${created.body.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.priority).toBe('high');
  });

  it('GET /api/tasks filters by priority and treats empty priority param as no filter', async () => {
    await request(app).post('/api/tasks').send({ title: 'High item', priority: 'high' });
    await request(app).post('/api/tasks').send({ title: 'Medium item', priority: 'medium' });
    await request(app).post('/api/tasks').send({ title: 'Low item', priority: 'low' });

    const highOnly = await request(app).get('/api/tasks?priority=high');
    expect(highOnly.status).toBe(200);
    expect(highOnly.body).toHaveLength(1);
    expect(highOnly.body[0].title).toBe('High item');

    const emptyFilter = await request(app).get('/api/tasks?priority=');
    expect(emptyFilter.status).toBe(200);
    expect(emptyFilter.body).toHaveLength(3);

    const whitespaceFilter = await request(app).get('/api/tasks?priority=%20%20');
    expect(whitespaceFilter.status).toBe(200);
    expect(whitespaceFilter.body).toHaveLength(3);
  });

  it('GET /api/tasks returns 400 for invalid priority query param and supports combined filters', async () => {
    await request(app)
      .post('/api/tasks')
      .send({ title: 'API rate limit', assignee: 'Lan', priority: 'high' });
    await request(app)
      .post('/api/tasks')
      .send({ title: 'API docs', assignee: 'Lan', priority: 'low' });
    await request(app)
      .post('/api/tasks')
      .send({ title: 'UI theme', assignee: 'Minh', priority: 'high' });

    const invalidQuery = await request(app).get('/api/tasks?priority=urgent');
    expect(invalidQuery.status).toBe(400);
    expect(invalidQuery.body).toEqual({ error: 'Priority must be low, medium, or high' });

    const combined = await request(app).get('/api/tasks?priority=high&assignee=Lan&q=api');
    expect(combined.status).toBe(200);
    expect(combined.body).toHaveLength(1);
    expect(combined.body[0].title).toBe('API rate limit');
  });
});

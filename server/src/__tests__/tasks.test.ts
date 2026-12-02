import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('/api/tasks', () => {
  it('POST /api/tasks creates a task with default status todo and null assignee', async () => {
    const res = await request(app).post('/api/tasks').send({ title: 'Write API tests' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Write API tests',
      status: 'todo',
      assignee: null,
    });
    expect(typeof res.body.id).toBe('number');
  });

  it('POST /api/tasks trims title and converts blank assignee to null', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: '  Setup CI  ', assignee: '   ' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Setup CI');
    expect(res.body.assignee).toBeNull();
  });

  it('POST /api/tasks returns 400 for empty or whitespace-only title', async () => {
    const res = await request(app).post('/api/tasks').send({ title: '   ' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Title is required' });
  });

  it('POST /api/tasks returns 400 when title exceeds 80 characters', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'a'.repeat(81) });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Title must be at most 80 characters' });
  });

  it('GET /api/tasks filters by search query, assignee, and treats empty params as no filter', async () => {
    await request(app).post('/api/tasks').send({ title: 'Build API', assignee: 'Lan' });
    await request(app).post('/api/tasks').send({ title: 'Design UI', assignee: 'Minh' });
    await request(app).post('/api/tasks').send({ title: 'Write API docs' });

    const searchRes = await request(app).get('/api/tasks?q=api');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body).toHaveLength(2);

    const assigneeRes = await request(app).get('/api/tasks?assignee=Lan');
    expect(assigneeRes.status).toBe(200);
    expect(assigneeRes.body).toHaveLength(1);
    expect(assigneeRes.body[0].title).toBe('Build API');

    const unassignedRes = await request(app).get('/api/tasks?assignee=__unassigned__');
    expect(unassignedRes.status).toBe(200);
    expect(unassignedRes.body).toHaveLength(1);
    expect(unassignedRes.body[0].title).toBe('Write API docs');

    const emptyFilterRes = await request(app).get('/api/tasks?q=&assignee=');
    expect(emptyFilterRes.status).toBe(200);
    expect(emptyFilterRes.body).toHaveLength(3);
  });

  it('GET /api/tasks/:id returns 404 for missing task and 400 for invalid ID', async () => {
    const missing = await request(app).get('/api/tasks/999999');
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ error: 'Task not found' });

    const invalid = await request(app).get('/api/tasks/abc');
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ error: 'Invalid task ID' });
  });

  it('PUT /api/tasks/:id updates title, status, and assignee', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .send({ title: 'Initial', assignee: 'Lan' });

    const updated = await request(app)
      .put(`/api/tasks/${created.body.id}`)
      .send({ title: 'Updated', status: 'doing', assignee: 'Hoa' });

    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: created.body.id,
      title: 'Updated',
      status: 'doing',
      assignee: 'Hoa',
    });
  });

  it('PUT /api/tasks/:id returns 400 for invalid status or empty body', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Task 1' });

    const badStatus = await request(app)
      .put(`/api/tasks/${created.body.id}`)
      .send({ status: 'archived' });
    expect(badStatus.status).toBe(400);
    expect(typeof badStatus.body.error).toBe('string');

    const emptyBody = await request(app).put(`/api/tasks/${created.body.id}`).send({});
    expect(emptyBody.status).toBe(400);
    expect(emptyBody.body).toEqual({ error: 'At least one field must be provided' });
  });

  it('PUT /api/tasks/:id returns 404 when task does not exist', async () => {
    const res = await request(app).put('/api/tasks/999999').send({ status: 'done' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });

  it('DELETE /api/tasks/:id removes the task and returns 404 on subsequent GET or DELETE', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Temp task' });
    const id = created.body.id;

    const del = await request(app).delete(`/api/tasks/${id}`);
    expect(del.status).toBe(200);
    expect(del.body).toEqual({ deleted: true, id });

    const getAfter = await request(app).get(`/api/tasks/${id}`);
    expect(getAfter.status).toBe(404);

    const delAgain = await request(app).delete(`/api/tasks/${id}`);
    expect(delAgain.status).toBe(404);
    expect(delAgain.body).toEqual({ error: 'Task not found' });
  });
});

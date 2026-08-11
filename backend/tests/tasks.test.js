const request = require('supertest');
const createApp = require('../src/app');

const app = createApp();

async function registerAndLogin(username) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username, password: 'password123' });
  return res.body.token;
}

describe('Task routes', () => {
  let token;

  beforeEach(async () => {
    token = await registerAndLogin(`user_${Date.now()}_${Math.random()}`);
  });

  const authed = () => ({
    get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
    post: (url) => request(app).post(url).set('Authorization', `Bearer ${token}`),
    put: (url) => request(app).put(url).set('Authorization', `Bearer ${token}`),
    patch: (url) => request(app).patch(url).set('Authorization', `Bearer ${token}`),
    delete: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
  });

  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  it('rejects requests with a malformed token', async () => {
    const res = await request(app).get('/api/tasks').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });

  it('starts with an empty task list', async () => {
    const res = await authed().get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body.tasks).toEqual([]);
  });

  it('creates a task', async () => {
    const res = await authed().post('/api/tasks').send({ title: 'Buy milk' });
    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      title: 'Buy milk',
      description: '',
      completed: false,
    });
  });

  it('rejects creating a task without a title', async () => {
    const res = await authed().post('/api/tasks').send({ description: 'no title here' });
    expect(res.status).toBe(400);
  });

  it('reads a single task', async () => {
    const created = await authed().post('/api/tasks').send({ title: 'Read a book' });
    const res = await authed().get(`/api/tasks/${created.body.task.id}`);
    expect(res.status).toBe(200);
    expect(res.body.task.title).toBe('Read a book');
  });

  it('returns 404 for a task that does not exist', async () => {
    const res = await authed().get('/api/tasks/does-not-exist');
    expect(res.status).toBe(404);
  });

  it('updates a task', async () => {
    const created = await authed().post('/api/tasks').send({ title: 'Old title' });
    const res = await authed()
      .put(`/api/tasks/${created.body.task.id}`)
      .send({ title: 'New title', completed: true });

    expect(res.status).toBe(200);
    expect(res.body.task).toMatchObject({ title: 'New title', completed: true });
  });

  it('returns 404 when updating a task that does not exist', async () => {
    const res = await authed().put('/api/tasks/nope').send({ title: 'New title' });
    expect(res.status).toBe(404);
  });

  it('deletes a task', async () => {
    const created = await authed().post('/api/tasks').send({ title: 'Delete me' });
    const del = await authed().delete(`/api/tasks/${created.body.task.id}`);
    expect(del.status).toBe(204);

    const get = await authed().get(`/api/tasks/${created.body.task.id}`);
    expect(get.status).toBe(404);
  });

  it('returns 404 when deleting a task that does not exist', async () => {
    const res = await authed().delete('/api/tasks/nope');
    expect(res.status).toBe(404);
  });

  it('searches tasks by title or description', async () => {
    await authed().post('/api/tasks').send({ title: 'Walk the dog' });
    await authed().post('/api/tasks').send({ title: 'Write report', description: 'quarterly numbers' });
    await authed().post('/api/tasks').send({ title: 'Grocery run', description: 'milk and eggs' });

    const res = await authed().get('/api/tasks').query({ search: 'quarterly' });
    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0].title).toBe('Write report');
  });

  it('reorders tasks according to the given id order', async () => {
    const a = await authed().post('/api/tasks').send({ title: 'A' });
    const b = await authed().post('/api/tasks').send({ title: 'B' });
    const c = await authed().post('/api/tasks').send({ title: 'C' });

    const newOrder = [c.body.task.id, a.body.task.id, b.body.task.id];
    const res = await authed().patch('/api/tasks/reorder').send({ orderedIds: newOrder });

    expect(res.status).toBe(200);
    expect(res.body.tasks.map((t) => t.id)).toEqual(newOrder);
  });

  it('rejects reorder payloads that are not an array of strings', async () => {
    const res = await authed().patch('/api/tasks/reorder').send({ orderedIds: 'nope' });
    expect(res.status).toBe(400);
  });

  it('keeps each user\'s tasks isolated from other users', async () => {
    const otherToken = await registerAndLogin(`other_${Date.now()}_${Math.random()}`);
    await authed().post('/api/tasks').send({ title: 'Mine' });

    const otherRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${otherToken}`);

    expect(otherRes.body.tasks).toEqual([]);
  });
});

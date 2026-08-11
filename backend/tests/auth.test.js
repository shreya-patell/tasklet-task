const request = require('supertest');
const createApp = require('../src/app');

const app = createApp();

describe('POST /api/auth/register', () => {
  it('creates a new user and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ username: 'alice' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicate username', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'bob', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'bob', password: 'anotherpassword' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already taken/i);
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'shortpw', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/password/i);
  });

  it('rejects a short username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'ab', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/username/i);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'carol', password: 'correct-password' });
  });

  it('logs in with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'carol', password: 'correct-password' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('rejects an invalid password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'carol', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('rejects an unknown username', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody', password: 'whatever123' });

    expect(res.status).toBe(401);
  });

  it('rejects a missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'carol' });
    expect(res.status).toBe(400);
  });
});

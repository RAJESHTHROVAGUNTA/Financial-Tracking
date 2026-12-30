import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { signUp, startTestApp } from './helpers.js';

let ctx;
before(async () => (ctx = await startTestApp()));
after(() => ctx?.stop());

const account = { name: 'Asha', email: 'asha@example.com', password: 'password-123' };

test('registers, hides the password hash and sets a protected cookie', async () => {
  const res = await request(ctx.app).post('/api/auth/register').send(account).expect(201);
  assert.deepEqual(Object.keys(res.body.user).sort(), ['email', 'id', 'name']);
  const cookie = res.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
});

test('rejects a duplicate email regardless of letter case', async () => {
  const res = await request(ctx.app)
    .post('/api/auth/register')
    .send({ ...account, email: 'ASHA@example.com' })
    .expect(409);
  assert.ok(res.body.fields.email);
});

test('reports each invalid registration field', async () => {
  const res = await request(ctx.app)
    .post('/api/auth/register')
    .send({ name: '', email: 'nope', password: 'short' })
    .expect(400);
  assert.deepEqual(Object.keys(res.body.fields).sort(), ['email', 'name', 'password']);
});

test('logs in, reads the session and logs out', async () => {
  const agent = request.agent(ctx.app);
  await agent.post('/api/auth/login').send(account).expect(200);
  const me = await agent.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, account.email);
  await agent.post('/api/auth/logout').expect(204);
  await agent.get('/api/auth/me').expect(401);
});

test('gives the same answer for a wrong password and an unknown email', async () => {
  const wrong = await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: account.email, password: 'wrong-password' })
    .expect(401);
  const unknown = await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: 'nobody@example.com', password: 'wrong-password' })
    .expect(401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('rejects MongoDB operators in the login body', async () => {
  await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: { $gt: '' }, password: { $gt: '' } })
    .expect(400);
});

test('protects private routes and rejects a forged cookie', async () => {
  for (const path of ['/api/auth/me', '/api/transactions', '/api/budgets', '/api/dashboard']) {
    await request(ctx.app).get(path).expect(401);
  }
  await request(ctx.app)
    .get('/api/auth/me')
    .set('Cookie', 'fintrack_token=not.a.token')
    .expect(401);
});

test('answers malformed JSON and unknown routes with JSON errors', async () => {
  const bad = await request(ctx.app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{oops')
    .expect(400);
  assert.ok(bad.body.message);
  const agent = await signUp(ctx.app);
  const missing = await agent.get('/api/nope').expect(404);
  assert.ok(missing.body.message);
});

test('limits repeated failed logins', async () => {
  const { createApp } = await import('../src/app.js');
  const app = createApp({ authAttempts: 2 });
  const attempt = () =>
    request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'wrong' });
  await attempt().expect(401);
  await attempt().expect(401);
  await attempt().expect(429);
});

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { expense, signUp, startTestApp } from './helpers.js';

let ctx;
before(async () => (ctx = await startTestApp()));
after(() => ctx?.stop());

test('creates, updates and deletes a transaction', async () => {
  const agent = await signUp(ctx.app);
  const created = await agent.post('/api/transactions').send(expense()).expect(201);
  assert.equal(created.body.amount, 25050);

  const url = `/api/transactions/${created.body._id}`;
  const updated = await agent.put(url).send(expense({ amount: 100 })).expect(200);
  assert.equal(updated.body.amount, 100);

  await agent.delete(url).expect(204);
  await agent.delete(url).expect(404);
});

test('rejects invalid transactions and names the field', async () => {
  const agent = await signUp(ctx.app);
  const cases = [
    [{ amount: 0 }, 'amount'],
    [{ amount: -5 }, 'amount'],
    [{ amount: 10.5 }, 'amount'],
    [{ amount: '100' }, 'amount'],
    [{ category: 'Salary' }, 'category'],
    [{ date: '2026-02-30' }, 'date'],
    [{ date: '0026-12-10' }, 'date'],
    [{ type: 'transfer' }, 'type'],
    [{ description: 'x'.repeat(121) }, 'description'],
  ];
  for (const [overrides, field] of cases) {
    const res = await agent.post('/api/transactions').send(expense(overrides)).expect(400);
    assert.ok(res.body.fields[field], `expected an error for ${field}`);
  }
  await agent.put('/api/transactions/not-an-id').send(expense()).expect(400);
  await agent.put('/api/transactions/%FF').send(expense()).expect(400);
});

test('keeps each user away from the data of others', async () => {
  const [owner, stranger] = [await signUp(ctx.app), await signUp(ctx.app)];
  const { body } = await owner.post('/api/transactions').send(expense()).expect(201);

  const list = await stranger.get('/api/transactions').expect(200);
  assert.equal(list.body.total, 0);
  await stranger.put(`/api/transactions/${body._id}`).send(expense({ amount: 1 })).expect(404);
  await stranger.delete(`/api/transactions/${body._id}`).expect(404);

  const after = await owner.get('/api/transactions').expect(200);
  assert.equal(after.body.items[0].amount, 25050);
});

test('ignores an owner supplied by the client', async () => {
  const [agent, other] = [await signUp(ctx.app), await signUp(ctx.app)];
  const { body } = await other.get('/api/auth/me');
  await agent.post('/api/transactions').send(expense({ user: body.user.id })).expect(201);
  assert.equal((await other.get('/api/transactions')).body.total, 0);
  assert.equal((await agent.get('/api/transactions')).body.total, 1);
});

test('filters, searches, sorts and paginates', async () => {
  const agent = await signUp(ctx.app);
  const rows = [
    expense({ date: '2026-11-30', description: 'November shop' }),
    expense({ date: '2026-12-01', description: 'Cafe (50% off)', category: 'Dining' }),
    expense({ date: '2026-12-31', description: 'Party food' }),
    expense({ date: '2026-12-15', description: 'Pay', type: 'income', category: 'Salary' }),
  ];
  for (const row of rows) await agent.post('/api/transactions').send(row).expect(201);

  const total = async (query) =>
    (await agent.get('/api/transactions').query(query).expect(200)).body.total;
  assert.equal(await total({ month: '2026-12' }), 3);
  assert.equal(await total({ type: 'income' }), 1);
  assert.equal(await total({ category: 'Dining' }), 1);
  assert.equal(await total({ search: 'SHOP' }), 1);
  assert.equal(await total({ search: '(50%' }), 1); // regex characters are plain text
  assert.equal(await total({ search: '.*' }), 0);

  const page = (await agent.get('/api/transactions').query({ limit: 3, page: 2 })).body;
  assert.equal(page.pages, 2);
  assert.deepEqual(page.items.map((t) => t.date), ['2026-11-30']);
  await agent.get('/api/transactions').query({ limit: 1000 }).expect(400);
});

test('exports filtered CSV and neutralizes formulas', async () => {
  const agent = await signUp(ctx.app);
  await agent.post('/api/transactions').send(expense({ description: '=1+1, "x"' })).expect(201);
  await agent.post('/api/transactions').send(expense({ date: '2026-11-01' })).expect(201);

  const res = await agent.get('/api/transactions/export').query({ month: '2026-12' }).expect(200);
  assert.match(res.headers['content-type'], /text\/csv/);
  const lines = res.text.replace('\uFEFF', '').split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[1], `2026-12-10,expense,Groceries,"'=1+1, ""x""",250.50`);
});

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { expense, signUp, startTestApp } from './helpers.js';

let ctx;
before(async () => (ctx = await startTestApp()));
after(() => ctx?.stop());

test('budgets report spending for their own month and category only', async () => {
  const agent = await signUp(ctx.app);
  const budget = { category: 'Groceries', month: '2026-12', limit: 50000 };
  await agent.put('/api/budgets').send(budget).expect(200);
  await agent.post('/api/transactions').send(expense({ amount: 30000 }));
  await agent.post('/api/transactions').send(expense({ amount: 30000 }));
  await agent.post('/api/transactions').send(expense({ date: '2026-11-10' }));
  await agent.post('/api/transactions').send(expense({ category: 'Dining' }));

  const { body } = await agent.get('/api/budgets').query({ month: '2026-12' }).expect(200);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].spent, 60000);
});

test('saving a budget twice updates it instead of duplicating it', async () => {
  const agent = await signUp(ctx.app);
  const budget = { category: 'Dining', month: '2026-12', limit: 1000 };
  await agent.put('/api/budgets').send(budget).expect(200);
  await agent.put('/api/budgets').send({ ...budget, limit: 2000 }).expect(200);
  const { body } = await agent.get('/api/budgets').query({ month: '2026-12' });
  assert.deepEqual(body.items.map((b) => b.limit), [2000]);
});

test('budgets are private and validated', async () => {
  const [owner, stranger] = [await signUp(ctx.app), await signUp(ctx.app)];
  const budget = { category: 'Dining', month: '2026-12', limit: 1000 };
  const { body } = await owner.put('/api/budgets').send(budget).expect(200);
  await stranger.delete(`/api/budgets/${body._id}`).expect(404);
  await owner.delete(`/api/budgets/${body._id}`).expect(204);
  await owner.put('/api/budgets').send({ ...budget, category: 'Salary' }).expect(400);
  await owner.put('/api/budgets').send({ ...budget, month: '2026-13' }).expect(400);
});

test('dashboard totals, breakdown and trend agree with the transactions', async () => {
  const agent = await signUp(ctx.app);
  const rows = [
    expense({ type: 'income', category: 'Salary', amount: 100000, date: '2027-01-01' }),
    expense({ amount: 10010, date: '2027-01-02' }),
    expense({ amount: 20020, date: '2027-01-31' }),
    expense({ category: 'Dining', amount: 50000, date: '2027-01-15' }),
    expense({ amount: 700, date: '2026-12-31' }),
    expense({ amount: 999, date: '2026-07-31' }), // older than the six month window
  ];
  for (const row of rows) await agent.post('/api/transactions').send(row).expect(201);

  const { body } = await agent.get('/api/dashboard').query({ month: '2027-01' }).expect(200);
  assert.equal(body.income, 100000);
  assert.equal(body.expense, 80030);
  assert.equal(body.balance, 19970);
  assert.deepEqual(body.byCategory, [
    { category: 'Dining', total: 50000 },
    { category: 'Groceries', total: 30030 },
  ]);
  assert.deepEqual(
    body.trend.map((t) => [t.month, t.expense]),
    [
      ['2026-08', 0],
      ['2026-09', 0],
      ['2026-10', 0],
      ['2026-11', 0],
      ['2026-12', 700],
      ['2027-01', 80030],
    ],
  );
  assert.equal(body.recent.length, 4);
});

test('dashboard works for a new account and requires a month', async () => {
  const agent = await signUp(ctx.app);
  const { body } = await agent.get('/api/dashboard').query({ month: '2026-12' }).expect(200);
  assert.equal(body.balance, 0);
  assert.deepEqual(body.byCategory, []);
  await agent.get('/api/dashboard').expect(400);
});

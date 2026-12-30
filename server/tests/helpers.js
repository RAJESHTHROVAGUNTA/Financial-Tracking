import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

// Set before the app is imported, because config/env.js validates on import.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-longer-than-32-characters';

const { createApp } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');

/** Starts a private, temporary MongoDB. Your development database is never touched. */
export async function startTestApp(options = { authAttempts: 1000 }) {
  const mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
  return {
    app: createApp(options),
    stop: async () => {
      await disconnectDatabase();
      await mongo.stop();
    },
  };
}

let userNumber = 0;

/** Registers a new user and returns an agent that keeps the session cookie. */
export async function signUp(app) {
  const agent = request.agent(app);
  userNumber += 1;
  await agent
    .post('/api/auth/register')
    .send({ name: 'Test User', email: `user${userNumber}@example.com`, password: 'password-123' })
    .expect(201);
  return agent;
}

export const expense = (overrides = {}) => ({
  type: 'expense',
  amount: 25050,
  category: 'Groceries',
  description: 'Weekly shop',
  date: '2026-12-10',
  ...overrides,
});

import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env, isProduction } from '../src/config/env.js';
import { DEMO_USER, seedDemoData } from './demoData.js';

if (isProduction) {
  console.error('Refusing to create a demo account with a public password in production.');
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);
const now = new Date();
await seedDemoData(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
await disconnectDatabase();
console.log(`Demo data is ready. Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);

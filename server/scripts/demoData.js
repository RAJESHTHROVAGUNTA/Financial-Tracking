import bcrypt from 'bcryptjs';
import { Budget } from '../src/models/Budget.js';
import { Transaction } from '../src/models/Transaction.js';
import { User } from '../src/models/User.js';
import { monthsEndingAt } from '../src/utils/month.js';

export const DEMO_USER = { name: 'Demo User', email: 'demo@example.com', password: 'demo-pass-123' };

const rupees = (value) => Math.round(value * 100);

// [day, type, category, description, rupees]
const MONTHLY = [
  [1, 'income', 'Salary', 'Monthly salary', 65000],
  [2, 'expense', 'Housing', 'Rent', 18000],
  [4, 'expense', 'Groceries', 'Weekly groceries', 2450],
  [6, 'expense', 'Transport', 'Metro card top-up', 1200],
  [8, 'expense', 'Utilities', 'Electricity bill', 1850],
  [11, 'expense', 'Dining', 'Dinner with friends', 1640],
  [14, 'expense', 'Groceries', 'Fruit and vegetables', 1320],
  [17, 'expense', 'Entertainment', 'Movie tickets', 900],
  [20, 'expense', 'Education', 'Online course', 1499],
  [23, 'expense', 'Shopping', 'Clothes', 3200],
  [26, 'expense', 'Dining', 'Lunch', 780],
];

const BUDGETS = [
  ['Groceries', 5000],
  ['Dining', 2000],
  ['Shopping', 3500],
  ['Transport', 2500],
];

/** Replaces the demo account and its data. Other accounts are never touched. */
export async function seedDemoData(currentMonth) {
  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await Promise.all([
      Transaction.deleteMany({ user: existing._id }),
      Budget.deleteMany({ user: existing._id }),
    ]);
    await existing.deleteOne();
  }

  const user = await User.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash: await bcrypt.hash(DEMO_USER.password, 12),
  });

  const transactions = monthsEndingAt(currentMonth, 6).flatMap((month, index) => {
    const rows = MONTHLY.map(([day, type, category, description, value]) => ({
      user: user._id,
      type,
      category,
      description,
      // Everyday spending changes from month to month. Salary and rent do not.
      amount: rupees(value >= 18000 ? value : value * (0.8 + ((index * 3) % 5) * 0.12)),
      date: `${month}-${String(day).padStart(2, '0')}`,
    }));
    if (index % 2 === 1) {
      rows.push({
        user: user._id,
        type: 'income',
        category: 'Freelance',
        description: 'Website project',
        amount: rupees(8000 + index * 1500),
        date: `${month}-15`,
      });
    }
    return rows;
  });

  await Transaction.insertMany(transactions);
  await Budget.insertMany(
    BUDGETS.map(([category, limit]) => ({
      user: user._id,
      category,
      month: currentMonth,
      limit: rupees(limit),
    })),
  );
}

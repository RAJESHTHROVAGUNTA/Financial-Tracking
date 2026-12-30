import { Budget } from '../models/Budget.js';
import { totalsByCategory } from '../services/transactions.js';
import { AppError } from '../utils/AppError.js';

export async function list(req, res) {
  const { month } = req.valid.query;
  const [budgets, totals] = await Promise.all([
    Budget.find({ user: req.userId, month }).sort({ category: 1 }).lean(),
    totalsByCategory(req.userId, month),
  ]);
  const spent = new Map(
    totals.filter((t) => t.type === 'expense').map((t) => [t.category, t.total]),
  );
  // `spent` is calculated on every read, so it can never disagree with the transactions.
  res.json({
    items: budgets.map(({ _id, category, limit }) => ({
      _id,
      category,
      month,
      limit,
      spent: spent.get(category) ?? 0,
    })),
  });
}

/** Creates the budget, or changes the limit when that category already has one this month. */
export async function save(req, res) {
  const { category, month, limit } = req.valid.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.userId, category, month },
    { limit },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  res.json(budget);
}

export async function remove(req, res) {
  const { deletedCount } = await Budget.deleteOne({ _id: req.valid.params.id, user: req.userId });
  if (!deletedCount) throw new AppError(404, 'Budget not found');
  res.status(204).end();
}

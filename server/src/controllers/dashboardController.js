import { Transaction } from '../models/Transaction.js';
import { totalsByCategory } from '../services/transactions.js';
import { monthRange, monthsEndingAt } from '../utils/month.js';

const TREND_MONTHS = 6;

const sum = (rows, type) =>
  rows.filter((row) => row.type === type).reduce((total, row) => total + row.total, 0);

export async function summary(req, res) {
  const { month } = req.valid.query;
  const months = monthsEndingAt(month, TREND_MONTHS);
  const [totals, recent] = await Promise.all([
    totalsByCategory(req.userId, months[0], month),
    Transaction.find({ user: req.userId, date: monthRange(month) })
      .sort({ date: -1, _id: -1 })
      .limit(5),
  ]);

  // Starting from the list of months keeps the empty ones in the chart as zeros.
  const trend = months.map((name) => {
    const rows = totals.filter((row) => row.month === name);
    return { month: name, income: sum(rows, 'income'), expense: sum(rows, 'expense') };
  });
  const { income, expense } = trend.at(-1);

  res.json({
    month,
    income,
    expense,
    balance: income - expense,
    byCategory: totals
      .filter((row) => row.month === month && row.type === 'expense')
      .map(({ category, total }) => ({ category, total }))
      .sort((a, b) => b.total - a.total),
    trend,
    recent,
  });
}

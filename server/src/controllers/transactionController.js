import { Transaction } from '../models/Transaction.js';
import { buildFilter } from '../services/transactions.js';
import { AppError } from '../utils/AppError.js';
import { toCsv } from '../utils/csv.js';

const NEWEST_FIRST = { date: -1, _id: -1 };

export async function list(req, res) {
  const { page, limit, ...filters } = req.valid.query;
  const filter = buildFilter(req.userId, filters);
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort(NEWEST_FIRST)
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function create(req, res) {
  const transaction = await Transaction.create({ ...req.valid.body, user: req.userId });
  res.status(201).json(transaction);
}

// Update and delete match on id AND owner. Someone else's id gets the same 404 as a missing one.
export async function update(req, res) {
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.valid.params.id, user: req.userId },
    req.valid.body,
    { returnDocument: 'after', runValidators: true },
  );
  if (!transaction) throw new AppError(404, 'Transaction not found');
  res.json(transaction);
}

export async function remove(req, res) {
  const { deletedCount } = await Transaction.deleteOne({
    _id: req.valid.params.id,
    user: req.userId,
  });
  if (!deletedCount) throw new AppError(404, 'Transaction not found');
  res.status(204).end();
}

export async function exportCsv(req, res) {
  const items = await Transaction.find(buildFilter(req.userId, req.valid.query))
    .sort(NEWEST_FIRST)
    .lean();
  const csv = toCsv(
    ['Date', 'Type', 'Category', 'Description', 'Amount (INR)'],
    items.map((t) => [t.date, t.type, t.category, t.description, (t.amount / 100).toFixed(2)]),
  );
  res.attachment('transactions.csv').type('text/csv');
  res.send(`\uFEFF${csv}`); // The byte order mark makes Excel read the file as UTF-8.
}

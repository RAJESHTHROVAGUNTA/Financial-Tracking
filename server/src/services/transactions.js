import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { monthRange } from '../utils/month.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Builds the filter shared by the list and the CSV export. It always starts with the owner. */
export function buildFilter(userId, { type, category, month, search }) {
  const filter = { user: userId };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (month) filter.date = monthRange(month);
  if (search) filter.description = { $regex: escapeRegex(search), $options: 'i' };
  return filter;
}

/** Totals grouped by month, type and category. The dashboard and budgets both build on this. */
export function totalsByCategory(userId, fromMonth, toMonth = fromMonth) {
  return Transaction.aggregate([
    // Unlike find(), aggregate() does not cast strings to ObjectId.
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: monthRange(fromMonth, toMonth),
      },
    },
    {
      $group: {
        _id: { month: { $substrBytes: ['$date', 0, 7] }, type: '$type', category: '$category' },
        total: { $sum: '$amount' },
      },
    },
    {
      $project: {
        _id: 0,
        month: '$_id.month',
        type: '$_id.type',
        category: '$_id.category',
        total: 1,
      },
    },
  ]);
}

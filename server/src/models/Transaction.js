import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    // Integer paise, never fractional rupees: 0.1 + 0.2 !== 0.3 in floating point.
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    category: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 120, default: '' },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true },
);

// Every query filters by user and most of them sort or filter by date.
transactionSchema.index({ user: 1, date: -1, _id: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);

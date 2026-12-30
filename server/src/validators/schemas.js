import { z } from 'zod';
import { CATEGORIES } from '../config/categories.js';

const MAX_AMOUNT = 100_000_000_000; // ₹100 crore in paise

const amount = z
  .number('Enter an amount')
  .int('Amount must be a whole number of paise')
  .positive('Amount must be greater than zero')
  .max(MAX_AMOUNT, 'Amount is too large');

const month = z.string().regex(/^(19|20)\d{2}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM');
const type = z.enum(['income', 'expense'], 'Choose income or expense');
const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(60, 'Name is too long'),
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    // bcrypt silently ignores everything after 72 bytes, so reject it instead.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(200),
});

export const transactionSchema = z
  .object({
    type,
    amount,
    category: z.string(),
    description: z.string().trim().max(120, 'Use at most 120 characters').default(''),
    date: z.iso.date('Enter a valid date').regex(/^(19|20)/, 'Enter a year from 1900 to 2099'),
  })
  .refine((value) => CATEGORIES[value.type].includes(value.category), {
    path: ['category'],
    message: 'Choose a category from the list',
  });

const transactionFilters = {
  type: type.optional(),
  category: z.string().max(40).optional(),
  month: month.optional(),
  search: z.string().trim().max(120).optional(),
};

export const exportQuerySchema = z.object(transactionFilters);

export const listQuerySchema = z.object({
  ...transactionFilters,
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const budgetSchema = z.object({
  category: z.enum(CATEGORIES.expense, 'Choose a category from the list'),
  month,
  limit: amount,
});

export const monthQuerySchema = z.object({ month });

export const idParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id'),
});

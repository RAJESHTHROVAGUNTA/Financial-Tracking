import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { CATEGORIES } from '../config/categories.js';
import * as auth from '../controllers/authController.js';
import * as budgets from '../controllers/budgetController.js';
import * as dashboard from '../controllers/dashboardController.js';
import * as transactions from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as schemas from '../validators/schemas.js';

export function createApiRouter({ authAttempts = 20 } = {}) {
  const router = Router();

  // Slows down password guessing. Only failed attempts count.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authAttempts,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in 15 minutes.' },
  });

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));

  router.post('/auth/register', authLimiter, validate({ body: schemas.registerSchema }), auth.register);
  router.post('/auth/login', authLimiter, validate({ body: schemas.loginSchema }), auth.login);
  router.post('/auth/logout', auth.logout);

  // Everything below this line requires a session.
  router.use(requireAuth);

  router.get('/auth/me', auth.me);
  router.get('/categories', (_req, res) => res.json(CATEGORIES));
  router.get('/dashboard', validate({ query: schemas.monthQuerySchema }), dashboard.summary);

  const withId = { params: schemas.idParamsSchema };

  router.get('/transactions', validate({ query: schemas.listQuerySchema }), transactions.list);
  router.get('/transactions/export', validate({ query: schemas.exportQuerySchema }), transactions.exportCsv);
  router.post('/transactions', validate({ body: schemas.transactionSchema }), transactions.create);
  router.put('/transactions/:id', validate({ ...withId, body: schemas.transactionSchema }), transactions.update);
  router.delete('/transactions/:id', validate(withId), transactions.remove);

  router.get('/budgets', validate({ query: schemas.monthQuerySchema }), budgets.list);
  router.put('/budgets', validate({ body: schemas.budgetSchema }), budgets.save);
  router.delete('/budgets/:id', validate(withId), budgets.remove);

  return router;
}

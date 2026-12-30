# Architecture

How FinTrack works, and why it was built this way.

## Follow one request

This is what happens when a user saves an expense of ₹250.50.

1. **Form:** `client/src/components/TransactionForm.jsx` checks the input. `parseMoney` turns `"250.50"` into `25050` paise.
2. **Request:** `client/src/api/client.js` sends `POST /api/transactions`. The browser adds the session cookie by itself.
3. **Route:** `server/src/routes/index.js` matches the path. `requireAuth` runs first, reads the cookie and sets `req.userId`.
4. **Validation:** `middleware/validate.js` applies `transactionSchema`. Invalid data stops here with a 400 and one message per field.
5. **Controller:** `controllers/transactionController.js` creates the document with the user's id from the session.
6. **Response:** the API returns 201 with the transaction. The form closes and the list reloads.

If a step throws an error, Express 5 passes it to `middleware/errors.js`, including errors from async functions. An `AppError` has a message written for the user. Anything else is logged, and the client receives a general 500 message.

## Data model

| Collection | Fields | Index |
| --- | --- | --- |
| users | name, email, passwordHash | unique email |
| transactions | user, type, amount, category, description, date | user + date |
| budgets | user, category, month, limit | unique user + month + category |

## Decisions

**Money is stored as whole paise.** Computers store decimals approximately, so `0.1 + 0.2` is not exactly `0.3`. Integers add up exactly. Only `client/src/utils/money.js` converts between paise and rupees.

**Dates are text such as `2026-12-30`.** A transaction belongs to a calendar day, not to a moment. A JavaScript `Date` includes a time zone and can move a late-evening expense to another day. This text format also sorts correctly.

**The session token is in an `httpOnly` cookie.** JavaScript cannot read it, so injected code cannot steal it as it could from `localStorage`. `SameSite=Strict` stops other websites from sending it, which prevents cross-site request forgery.

**Every query includes the user's id.** A user who guesses the id of someone else's transaction gets a 404, the same answer as for an id that does not exist. `server/tests/transactions.test.js` checks this.

**A budget's spending is not stored.** It is calculated from the transactions on each read. A stored total would have to be corrected after every edit and delete, and could become wrong.

**Validation happens twice.** The client check gives quick feedback. The server check is the one that protects the data, because anyone can call the API without the client.

**The database enforces uniqueness.** Checking for an existing email before inserting leaves a gap in which two requests can both pass. A unique index has no such gap.

**The client and API share one address.** Vite forwards `/api` in development, and Express serves the built client in production. The app therefore needs no CORS configuration.

**Old responses cannot replace new ones.** When a filter changes, `useLoad` cancels the previous request, so a slow answer cannot overwrite a newer one.

## Security measures

| Risk | Measure |
| --- | --- |
| Stolen passwords | bcrypt hashes with cost 12, never returned by the API |
| Password guessing | 20 failed attempts per 15 minutes for each address |
| Finding registered emails at login | Same message and similar timing for both failures |
| MongoDB operator injection | Zod accepts only the expected types and drops unknown fields |
| Slow or unsafe search patterns | Special characters in the search text are escaped |
| Formulas in exported CSV | Risky first characters are neutralized |
| Cross-site scripting | React escapes output, and Helmet sets a content security policy |

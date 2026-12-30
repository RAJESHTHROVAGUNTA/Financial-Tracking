# FinTrack

A personal finance tracker built with the MERN stack. It answers three questions: what did I earn, what did I spend, and how much is left this month?

![Dashboard](docs/screenshots/dashboard.png)

## The problem

Bank apps list payments but rarely show whether you are keeping to a plan, and spreadsheets need constant upkeep. FinTrack records income and expenses in a few seconds, compares spending with a monthly limit per category, and shows how the last six months went.

## Features

- **Accounts:** register, log in and log out. Each user sees only their own data.
- **Transactions:** add, edit and delete income and expenses. Search by description, filter by month, type and category, and page through the results.
- **Budgets:** set a monthly limit per category and see whether it is on track, near the limit (80%) or over.
- **Dashboard:** money left this month, spending by category and a six-month comparison of income and expenses.
- **CSV export:** download the transactions that match the current filters.
- Responsive layout, dark mode that follows the system setting, and keyboard support.

## Screenshots

| Transactions | Budgets |
| --- | --- |
| ![Transactions](docs/screenshots/transactions.png) | ![Budgets](docs/screenshots/budgets.png) |

| Dark mode | Mobile |
| --- | --- |
| ![Dark mode](docs/screenshots/dashboard-dark.png) | <img src="docs/screenshots/dashboard-mobile.png" alt="Mobile dashboard" width="240"> |

The screenshots show generated demo data.

## Technologies

| Part | Technology |
| --- | --- |
| Database | MongoDB with Mongoose |
| API | Node.js, Express 5, Zod (validation), JSON Web Tokens, bcrypt, Helmet |
| Client | React 19, React Router, Recharts, Vite, plain CSS |
| Tests | Node test runner, Supertest, mongodb-memory-server, Puppeteer |

## Architecture

```text
React client  ->  /api  ->  route  ->  validation  ->  controller  ->  model  ->  MongoDB
                                                           |
                                                        service (shared queries)
```

```text
client/src/
  api/          fetch wrapper and data-loading hook
  components/   reusable interface parts
  context/      the logged-in user
  pages/        one file per screen
  utils/        money, date and budget helpers
server/src/
  config/       environment, database and categories
  routes/       the list of endpoints
  middleware/   authentication, validation and error handling
  validators/   the rules for every request
  controllers/  request in, response out
  services/     queries used by more than one controller
  models/       User, Transaction and Budget
server/tests/   API tests
e2e/            browser test
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how a request travels through the code and why the main decisions were made.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/login`, `/logout` | Manage the session |
| GET | `/api/auth/me` | The logged-in user |
| GET | `/api/categories` | Available categories |
| GET, POST | `/api/transactions` | List with filters, or create |
| PUT, DELETE | `/api/transactions/:id` | Update or delete |
| GET | `/api/transactions/export` | CSV download |
| GET, PUT | `/api/budgets` | List for a month, or create and update |
| DELETE | `/api/budgets/:id` | Delete |
| GET | `/api/dashboard?month=YYYY-MM` | Totals, categories and trend |

## Installation

You need [Node.js](https://nodejs.org) 22 or newer and [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string.

1. Clone the repository and install the packages.

   ```bash
   git clone https://github.com/RAJESHTHROVAGUNTA/Financial-Tracking.git
   cd Financial-Tracking
   npm run install:all
   ```

2. Copy `server/.env.example` to `server/.env`. Set `JWT_SECRET` to the output of this command:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. Optional: load demo data. This creates `demo@example.com` with the password `demo-pass-123`. Running it again resets that account only.

   ```bash
   npm run seed
   ```

4. Start the API and the client, then open <http://localhost:5173>.

   ```bash
   npm run dev
   ```

To run the production build from one server, use `npm run build` and then `npm start`, and open <http://localhost:5000>.

## Testing

```bash
npm test                      # API and client tests
npm run build && npm run e2e  # browser test, needs Chrome or Edge
```

| Suite | Tests | Covers |
| --- | --- | --- |
| API | 20 | Sessions, validation, data isolation between users, filters, CSV, budgets and dashboard totals |
| Client | 18 | Money parsing, dates, budget status and query strings |
| Browser | 2 workflows | Register, add, edit, search, budget, reload, delete and log out, plus slow and failed requests |

Tests use a temporary database and never touch your own. The first API run downloads a MongoDB binary. To use an installed one instead, set `MONGOMS_SYSTEM_BINARY` to the path of `mongod`.

## Known limitations

- Indian rupees only, with a fixed list of categories.
- No password reset, email verification or account deletion.
- Logging out clears the cookie, but a copied token stays valid until it expires after 7 days.
- The login limit is kept in memory, so it resets on restart and is not shared between servers. Behind a reverse proxy, configure Express `trust proxy` first.
- The month filter on the transactions page covers the last 24 months.
- If the session has expired, Export CSV fails to download instead of opening the login page.
- No bank import or recurring transactions.

## AI tools used

### Code0

> **TODO before submitting:** complete this section with your own Code0 activities, then delete this note. Describe only work you really did with it.

| # | Activity | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- | --- |
| 1 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |
| 2 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |
| 3 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |

### Claude Code

The initial version of the application, its tests and this documentation were generated with Claude Code.

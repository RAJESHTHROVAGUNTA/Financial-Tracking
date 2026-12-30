import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { useLoad } from '../api/useLoad.js';
import Alert from '../components/Alert.jsx';
import CategoryBars from '../components/CategoryBars.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import { currentMonth, formatDate } from '../utils/dates.js';
import { formatMoney } from '../utils/money.js';

// The chart library is the largest dependency, so it loads separately from the first page.
const TrendChart = lazy(() => import('../components/TrendChart.jsx'));

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonth);
  const { data, error, loading, reload } = useLoad(`/dashboard?month=${month}`);

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      {error && <Alert message={error.message} onRetry={reload} />}
      {!data && loading && <p className="muted">Loading…</p>}
      {data && (
        <div className="dashboard" aria-busy={loading}>
          <dl className="summary">
            <div className="summary-main">
              <dt>Left this month</dt>
              <dd>{formatMoney(data.balance)}</dd>
            </div>
            <div>
              <dt>Income</dt>
              <dd>{formatMoney(data.income)}</dd>
            </div>
            <div>
              <dt>Expenses</dt>
              <dd>{formatMoney(data.expense)}</dd>
            </div>
          </dl>

          <section className="card">
            <h2>Income and expenses, last 6 months</h2>
            <Suspense fallback={<div className="chart" />}>
              <TrendChart data={data.trend} />
            </Suspense>
          </section>

          <section className="card">
            <h2>Spending by category</h2>
            {data.byCategory.length ? (
              <CategoryBars items={data.byCategory} total={data.expense} />
            ) : (
              <p className="empty">No expenses this month.</p>
            )}
          </section>

          <section className="card wide">
            <div className="row">
              <h2>Latest transactions</h2>
              <Link to="/transactions">See all</Link>
            </div>
            {data.recent.length ? (
              <ul className="recent">
                {data.recent.map((item) => (
                  <li key={item._id} className="row">
                    <span>
                      {item.description || item.category}
                      <small>
                        {item.category}, {formatDate(item.date)}
                      </small>
                    </span>
                    <span className={`number ${item.type}`}>
                      {item.type === 'income' ? '+' : '−'}
                      {formatMoney(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">
                Nothing recorded this month. <Link to="/transactions">Add a transaction</Link>
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}

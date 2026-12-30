import { useState } from 'react';
import { api } from '../api/client.js';
import { useLoad } from '../api/useLoad.js';
import Alert from '../components/Alert.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import { budgetStatus } from '../utils/budget.js';
import { currentMonth } from '../utils/dates.js';
import { formatMoney, parseMoney } from '../utils/money.js';

const EMPTY_FORM = { category: '', limit: '' };
const STATUS_ICON = { ok: '✓', near: '!', over: '✕' };

export default function BudgetsPage() {
  const [month, setMonth] = useState(currentMonth);
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const categories = useLoad('/categories');
  const { data, error, loading, reload } = useLoad(`/budgets?month=${month}`);

  async function handleSubmit(event) {
    event.preventDefault();
    const limit = parseMoney(values.limit);
    const found = {};
    if (!values.category) found.category = 'Choose a category';
    if (!limit) found.limit = 'Enter an amount above zero';
    setErrors(found);
    const isInvalid = Object.keys(found).length > 0;
    setFormError(isInvalid ? 'Please check the highlighted fields' : '');
    if (isInvalid) return;

    setBusy(true);
    try {
      await api.put('/budgets', { category: values.category, month, limit });
      setValues(EMPTY_FORM);
      reload();
    } catch (failure) {
      setErrors(failure.fields ?? {});
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    await api.delete(`/budgets/${deleting._id}`);
    setDeleting(null);
    reload();
  }

  return (
    <>
      <div className="page-header">
        <h1>Budgets</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </div>

      <form className="card budget-form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Category"
          as="select"
          value={values.category}
          error={errors.category}
          onChange={(event) => setValues({ ...values, category: event.target.value })}
        >
          <option value="">Choose…</option>
          {categories.data?.expense.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Field>
        <Field
          label="Monthly limit (₹)"
          inputMode="decimal"
          autoComplete="off"
          value={values.limit}
          error={errors.limit}
          onChange={(event) => setValues({ ...values, limit: event.target.value })}
        />
        <button type="submit" className="button primary" disabled={busy}>
          Save budget
        </button>
        <p className="muted">Saving a category that already has a budget changes its limit.</p>
      </form>

      {formError && <Alert message={formError} />}
      {categories.error && <Alert message={categories.error.message} onRetry={categories.reload} />}
      {error && <Alert message={error.message} onRetry={reload} />}
      {!data && loading && <p className="muted">Loading…</p>}
      {data?.items.length === 0 && (
        <p className="card empty">No budgets this month. Set a limit above to start tracking one.</p>
      )}

      {data?.items.length > 0 && (
        <ul className="budgets card" aria-busy={loading}>
          {data.items.map((budget) => {
            const status = budgetStatus(budget.spent, budget.limit);
            const left = budget.limit - budget.spent;
            return (
              <li key={budget._id}>
                <div className="row">
                  <h2>{budget.category}</h2>
                  <span className={`status ${status.key}`}>
                    <i aria-hidden="true">{STATUS_ICON[status.key]}</i>
                    {status.label}
                  </span>
                </div>
                <progress
                  className={status.key}
                  max={budget.limit}
                  value={Math.min(budget.spent, budget.limit)}
                  aria-label={`${budget.category} budget used`}
                />
                <div className="row">
                  <span className="muted">
                    {formatMoney(budget.spent)} of {formatMoney(budget.limit)},{' '}
                    {left >= 0 ? `${formatMoney(left)} left` : `${formatMoney(-left)} over`}
                  </span>
                  <button
                    type="button"
                    className="button quiet"
                    aria-label={`Delete ${budget.category} budget`}
                    onClick={() => setDeleting(budget)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete budget?"
          message={`The ${deleting.category} limit will be removed. Your transactions stay as they are.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

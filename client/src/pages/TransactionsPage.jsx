import { useEffect, useState } from 'react';
import { api, toQuery } from '../api/client.js';
import { useLoad } from '../api/useLoad.js';
import Alert from '../components/Alert.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import { currentMonth, formatDate, formatMonth, shiftMonth } from '../utils/dates.js';
import { formatMoney } from '../utils/money.js';

const NO_FILTERS = { type: '', category: '', month: '', search: '' };
const RECENT_MONTHS = Array.from({ length: 24 }, (_, i) => shiftMonth(currentMonth(), -i));

export default function TransactionsPage() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null, 'new' or a transaction
  const [deleting, setDeleting] = useState(null);

  const categories = useLoad('/categories');
  const { data, error, loading, reload } = useLoad(`/transactions${toQuery({ ...filters, page })}`);

  function changeFilters(changes) {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  }

  // Wait until typing pauses, instead of sending a request for every key.
  useEffect(() => {
    if (searchText === filters.search) return undefined;
    const timer = setTimeout(() => changeFilters({ search: searchText }), 300);
    return () => clearTimeout(timer);
  }, [searchText, filters.search]);

  // Deleting the last row of the last page leaves that page empty, so step back.
  useEffect(() => {
    if (data && page > data.pages) setPage(data.pages);
  }, [data, page]);

  async function confirmDelete() {
    await api.delete(`/transactions/${deleting._id}`);
    setDeleting(null);
    reload();
  }

  const bindFilter = (name) => ({
    value: filters[name],
    onChange: (event) => changeFilters({ [name]: event.target.value }),
  });

  const categoryOptions = categories.data
    ? [...new Set(filters.type ? categories.data[filters.type] : Object.values(categories.data).flat())]
    : [];
  const isFiltered = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-header">
        <h1>Transactions</h1>
        <div className="actions">
          <a className="button" href={`/api/transactions/export${toQuery(filters)}`} download>
            Export CSV
          </a>
          <button
            type="button"
            className="button primary"
            disabled={!categories.data}
            onClick={() => setEditing('new')}
          >
            Add transaction
          </button>
        </div>
      </div>

      <div className="filters" role="search">
        <Field
          label="Search"
          type="search"
          placeholder="Description"
          maxLength={120}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <Field label="Month" as="select" {...bindFilter('month')}>
          <option value="">All months</option>
          {RECENT_MONTHS.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </Field>
        <Field
          label="Type"
          as="select"
          value={filters.type}
          onChange={(event) => changeFilters({ type: event.target.value, category: '' })}
        >
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </Field>
        <Field label="Category" as="select" {...bindFilter('category')}>
          <option value="">All categories</option>
          {categoryOptions.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Field>
      </div>

      {categories.error && <Alert message={categories.error.message} onRetry={categories.reload} />}
      {error && <Alert message={error.message} onRetry={reload} />}
      {!data && loading && <p className="muted">Loading…</p>}

      {data && data.total === 0 && (
        <div className="card empty">
          {isFiltered ? (
            <>
              <p>No transactions match these filters.</p>
              <button
                type="button"
                className="button"
                onClick={() => {
                  setSearchText('');
                  changeFilters(NO_FILTERS);
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <p>No transactions yet. Add your first one to get started.</p>
          )}
        </div>
      )}

      {data && data.total > 0 && (
        <div className="card" aria-busy={loading}>
          <table className="transactions">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th className="number">Amount</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const name = item.description || item.category;
                return (
                  <tr key={item._id}>
                    <td className="cell-date">{formatDate(item.date)}</td>
                    <td className="cell-name">{name}</td>
                    <td className="cell-category">{item.category}</td>
                    <td className={`cell-amount number ${item.type}`}>
                      {item.type === 'income' ? '+' : '−'}
                      {formatMoney(item.amount)}
                    </td>
                    <td className="cell-actions">
                      <button
                        type="button"
                        className="button quiet"
                        aria-label={`Edit ${name}`}
                        disabled={!categories.data}
                        onClick={() => setEditing(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="button quiet"
                        aria-label={`Delete ${name}`}
                        onClick={() => setDeleting(item)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="pagination">
            <button type="button" className="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>
              Page {data.page} of {data.pages} ({data.total} total)
            </span>
            <button
              type="button"
              className="button"
              disabled={page >= data.pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {editing && (
        <TransactionForm
          transaction={editing === 'new' ? null : editing}
          categories={categories.data}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete transaction?"
          message={`${deleting.description || deleting.category}, ${formatMoney(deleting.amount)}. This can’t be undone.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

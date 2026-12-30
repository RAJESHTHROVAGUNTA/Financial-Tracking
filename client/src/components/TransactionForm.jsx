import { useState } from 'react';
import { api } from '../api/client.js';
import { today } from '../utils/dates.js';
import { parseMoney, toMoneyInput } from '../utils/money.js';
import Alert from './Alert.jsx';
import Dialog from './Dialog.jsx';
import Field from './Field.jsx';

/** Creates a transaction, or edits the one passed as `transaction`. */
export default function TransactionForm({ transaction, categories, onSaved, onClose }) {
  const [values, setValues] = useState({
    type: transaction?.type ?? 'expense',
    amount: transaction ? toMoneyInput(transaction.amount) : '',
    category: transaction?.category ?? '',
    description: transaction?.description ?? '',
    date: transaction?.date ?? today(),
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    const amount = parseMoney(values.amount);
    // Friendly checks here. The server repeats every rule, because a client can be bypassed.
    const found = {};
    if (!amount) found.amount = 'Enter an amount above zero, such as 250.50';
    if (!values.category) found.category = 'Choose a category';
    if (!values.date) found.date = 'Enter a valid date';
    setErrors(found);
    // The alert is read out by screen readers, unlike the messages next to the fields.
    const isInvalid = Object.keys(found).length > 0;
    setFormError(isInvalid ? 'Please check the highlighted fields' : '');
    if (isInvalid) return;

    setBusy(true);
    try {
      const body = { ...values, amount };
      if (transaction) await api.put(`/transactions/${transaction._id}`, body);
      else await api.post('/transactions', body);
      onSaved();
    } catch (error) {
      setErrors(error.fields ?? {});
      setFormError(error.message);
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={transaction ? 'Edit transaction' : 'Add transaction'}
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="segmented">
          <legend className="visually-hidden">Type</legend>
          {['expense', 'income'].map((type) => (
            <label key={type}>
              <input
                type="radio"
                name="type"
                value={type}
                checked={values.type === type}
                // The two types have different categories, so the old choice no longer applies.
                onChange={() => setValues({ ...values, type, category: '' })}
              />
              <span>{type === 'expense' ? 'Expense' : 'Income'}</span>
            </label>
          ))}
        </fieldset>
        <Field label="Amount (₹)" inputMode="decimal" autoComplete="off" autoFocus {...bind('amount')} />
        <Field label="Category" as="select" {...bind('category')}>
          <option value="">Choose…</option>
          {categories[values.type].map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Field>
        <Field label="Date" type="date" {...bind('date')} />
        <Field label="Description (optional)" maxLength={120} autoComplete="off" {...bind('description')} />
        {formError && <Alert message={formError} />}
        <div className="dialog-actions">
          <button type="button" className="button quiet" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

import { formatMonth, shiftMonth } from '../utils/dates.js';

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker" role="group" aria-label="Month">
      <button type="button" aria-label="Previous month" onClick={() => onChange(shiftMonth(month, -1))}>
        ‹
      </button>
      <span aria-live="polite">{formatMonth(month)}</span>
      <button type="button" aria-label="Next month" onClick={() => onChange(shiftMonth(month, 1))}>
        ›
      </button>
    </div>
  );
}

const pad = (value) => String(value).padStart(2, '0');

/** Today in the user's own time zone. toISOString() would give the UTC day instead. */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const currentMonth = () => today().slice(0, 7);

/** shiftMonth('2027-01', -1) -> '2026-12' */
export function shiftMonth(month, offset) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + offset, 1)).toISOString().slice(0, 7);
}

const format = (date, options) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(date));

export const formatDate = (date) =>
  format(date, { day: 'numeric', month: 'short', year: 'numeric' });
export const formatMonth = (month) => format(`${month}-01`, { month: 'long', year: 'numeric' });
export const formatShortMonth = (month) => format(`${month}-01`, { month: 'short' });

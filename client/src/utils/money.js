// The API stores and sends integer paise. Conversion to and from rupees happens only here.

const full = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const compact = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const formatMoney = (paise) => full.format(paise / 100);
export const formatCompactMoney = (paise) => compact.format(paise / 100);

/** '1,250.5' -> 125050. Returns null when the text is not a positive amount. */
export function parseMoney(text) {
  const match = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(text.trim().replaceAll(',', ''));
  if (!match) return null;
  // Joining digits instead of multiplying by 100 avoids floating point errors.
  const paise = Number(match[1] + (match[2] ?? '').padEnd(2, '0'));
  return paise > 0 ? paise : null;
}

/** 125050 -> '1250.50', for filling in an edit form. */
export const toMoneyInput = (paise) => (paise / 100).toFixed(2);

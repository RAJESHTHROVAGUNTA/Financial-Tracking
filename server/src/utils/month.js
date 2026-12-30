// Dates are stored as 'YYYY-MM-DD' strings and months as 'YYYY-MM'. A transaction date is a
// calendar day, not an instant, so strings avoid time zone shifts. They also sort correctly.

/** Returns `count` consecutive months, oldest first, ending with `month`. */
export function monthsEndingAt(month, count) {
  const [year, monthNumber] = month.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, monthNumber - 1 - (count - 1 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

/** A MongoDB range filter for every date in a month ('-31' is a safe upper bound for strings). */
export function monthRange(from, to = from) {
  return { $gte: `${from}-01`, $lte: `${to}-31` };
}

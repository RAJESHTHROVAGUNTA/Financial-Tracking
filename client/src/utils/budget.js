const NEAR_LIMIT = 0.8;

export function budgetStatus(spent, limit) {
  if (spent > limit) return { key: 'over', label: 'Over budget' };
  if (spent >= limit * NEAR_LIMIT) return { key: 'near', label: 'Near limit' };
  return { key: 'ok', label: 'On track' };
}

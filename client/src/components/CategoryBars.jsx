import { formatMoney } from '../utils/money.js';

/** Spending per category. The longest bar is the largest category. */
export default function CategoryBars({ items, total }) {
  const largest = items[0].total;
  return (
    <ul className="category-bars">
      {items.map((item) => (
        <li key={item.category}>
          <div className="row">
            <span>{item.category}</span>
            <span className="number">
              {formatMoney(item.total)}
              <small>{Math.round((item.total / total) * 100)}%</small>
            </span>
          </div>
          <div className="bar" style={{ width: `${(item.total / largest) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonth, formatShortMonth } from '../utils/dates.js';
import { formatCompactMoney, formatMoney } from '../utils/money.js';

const SERIES = [
  { key: 'income', label: 'Income', color: 'var(--series-1)' },
  { key: 'expense', label: 'Expenses', color: 'var(--series-2)' },
];

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{formatMonth(label)}</strong>
      {SERIES.map(({ key, label: name, color }) => (
        <div key={key}>
          <i className="swatch" style={{ background: color }} />
          {name} <b>{formatMoney(payload[0].payload[key])}</b>
        </div>
      ))}
    </div>
  );
}

export default function TrendChart({ data }) {
  const tick = { fill: 'var(--ink-2)', fontSize: 12 };
  return (
    <>
      <div className="legend">
        {SERIES.map(({ key, label, color }) => (
          <span key={key}>
            <i className="swatch" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="month"
              tickFormatter={formatShortMonth}
              tick={tick}
              tickLine={false}
              axisLine={{ stroke: 'var(--axis)' }}
            />
            <YAxis
              tickFormatter={formatCompactMoney}
              tick={tick}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip content={<TrendTooltip />} cursor={{ fill: 'var(--hover)' }} />
            {SERIES.map(({ key, label, color }) => (
              <Bar
                key={key}
                dataKey={key}
                name={label}
                fill={color}
                maxBarSize={22}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>View as table</summary>
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th className="number">Income</th>
              <th className="number">Expenses</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.month}>
                <td>{formatMonth(row.month)}</td>
                <td className="number">{formatMoney(row.income)}</td>
                <td className="number">{formatMoney(row.expense)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

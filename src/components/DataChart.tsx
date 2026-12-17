import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartSpec } from '@/types';

const COLORS = ['#2563eb', '#c2570c', '#15803d', '#9333ea', '#0e7490', '#b91c1c'];

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 });
const full = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export default function DataChart({ chart }: { chart: ChartSpec }) {
  const units = [...new Set(chart.series.map((s) => s.unit))];
  const Chart = chart.type === 'bar' ? BarChart : LineChart;

  // Series with different units get their own panel instead of sharing a misleading axis.
  return (
    <div className="mt-4 space-y-4 rounded-xl border bg-white p-4">
      {units.map((unit) => {
        const series = chart.series.filter((s) => s.unit === unit);
        const title = units.length > 1 ? series.map((s) => s.label).join(', ') : chart.title;
        return (
          <figure key={unit}>
            <figcaption className="mb-2 text-sm font-semibold text-gray-700">
              {title} <span className="font-normal text-gray-500">({unit})</span>
            </figcaption>
            <ResponsiveContainer width="100%" height={units.length > 1 ? 150 : 220}>
              <Chart data={chart.data}>
                <CartesianGrid vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="name" fontSize={12} tickLine={false} />
                <YAxis
                  fontSize={12}
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => compact.format(value)}
                />
                <Tooltip formatter={(value) => `${full.format(Number(value))} ${unit}`} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
                {series.map(({ key, label }) => {
                  const color = COLORS[chart.series.findIndex((s) => s.key === key) % COLORS.length];
                  return chart.type === 'bar' ? (
                    <Bar
                      key={key}
                      dataKey={key}
                      name={label}
                      fill={color}
                      maxBarSize={56}
                      radius={[4, 4, 0, 0]}
                    />
                  ) : (
                    <Line
                      key={key}
                      dataKey={key}
                      name={label}
                      stroke={color}
                      strokeWidth={2}
                      dot={chart.data.length <= 20}
                    />
                  );
                })}
              </Chart>
            </ResponsiveContainer>
          </figure>
        );
      })}
    </div>
  );
}

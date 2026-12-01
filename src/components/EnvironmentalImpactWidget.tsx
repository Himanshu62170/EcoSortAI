import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../hooks/useTheme.tsx';
import type { EnvironmentalImpactResponse } from '../types/index.ts';

interface EnvironmentalImpactWidgetProps {
  impact: EnvironmentalImpactResponse | null;
}

type MetricKey = 'co2' | 'waste';

export function EnvironmentalImpactWidget({ impact }: EnvironmentalImpactWidgetProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [metric, setMetric] = useState<MetricKey>('co2');

  const timeline = impact?.timeline ?? [];
  const hasData = timeline.length > 0;

  const dataKey =
    metric === 'co2' ? 'cumulative_co2_saved_kg' : 'cumulative_waste_diverted_kg';
  const metricLabel = metric === 'co2' ? 'Estimated CO₂e Avoided' : 'Estimated Waste Diverted';

  return (
    <section
      aria-label="Environmental impact over time"
      className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 pb-5 dark:border-zinc-800 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-cherry-600 dark:text-cherry-400">
              Cumulative Impact Trend
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {impact?.diverted_items_count ?? 0} recyclable items sorted
            </span>
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Positive Environmental Impact Over Time
          </h2>
        </div>

        {/* Segmented Metric Switch */}
        <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setMetric('co2')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              metric === 'co2'
                ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
            }`}
          >
            CO₂e Avoided (kg)
          </button>
          <button
            type="button"
            onClick={() => setMetric('waste')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              metric === 'waste'
                ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
            }`}
          >
            Waste Diverted (kg)
          </button>
        </div>
      </div>

      {/* Headline Cumulative Totals */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Cumulative Estimated CO₂e Avoided
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
            {(impact?.total_co2_saved_kg ?? 0).toFixed(2)} kg
          </div>
        </div>

        <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Cumulative Estimated Waste Diverted
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
            {(impact?.total_waste_diverted_kg ?? 0).toFixed(2)} kg
          </div>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="mt-5 h-64 w-full">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-zinc-200 text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Classify recyclable waste items to plot your cumulative diversion and CO₂e avoidance
            curve.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline} margin={{ top: 10, right: 16, left: -8, bottom: 4 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#27272a' : '#f4f4f5'}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#52525b' }}
              />
              <YAxis
                tickFormatter={(v) => `${v}kg`}
                tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#71717a' }}
              />
              <Tooltip
                formatter={(value: unknown) => [`${Number(value).toFixed(2)} kg`, metricLabel]}
                contentStyle={{
                  borderRadius: '8px',
                  backgroundColor: isDark ? '#18181b' : '#ffffff',
                  border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                  color: isDark ? '#fafafa' : '#18181b',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={isDark ? '#F33253' : '#D2042D'}
                fill={isDark ? '#450412' : '#FFE0E5'}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        Estimates use average household container mass and material recovery emission factors per
        classified recyclable item; actual outcomes depend on municipal recycling processing.
      </p>
    </section>
  );
}

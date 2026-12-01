import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../hooks/useTheme.tsx';
import {
  extractApiError,
  fetchActivityTimeline,
  fetchAnalyticsOverview,
  fetchCategoryDistribution,
} from '../services/api.ts';
import type {
  ActivityPoint,
  AnalyticsOverview,
  CategoryDistributionPoint,
  WasteCategoryKey,
} from '../types/index.ts';

const LABELS: Record<WasteCategoryKey, string> = {
  cardboard: 'Cardboard',
  glass: 'Glass',
  metal: 'Metal',
  paper: 'Paper',
  plastic: 'Plastic',
  trash: 'Residual Trash',
};

const PIE_COLORS: Record<WasteCategoryKey, string> = {
  plastic: '#D2042D',
  cardboard: '#9F1239',
  paper: '#E11D48',
  glass: '#3F3F46',
  metal: '#71717A',
  trash: '#D4D4D8',
};

const DARK_PIE_COLORS: Record<WasteCategoryKey, string> = {
  plastic: '#F33253',
  cardboard: '#FC647D',
  paper: '#D2042D',
  glass: '#A1A1AA',
  metal: '#71717A',
  trash: '#3F3F46',
};

export function AnalyticsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [distribution, setDistribution] = useState<CategoryDistributionPoint[]>([]);
  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchAnalyticsOverview(),
      fetchCategoryDistribution(),
      fetchActivityTimeline(),
    ])
      .then(([ov, dist, act]) => {
        if (!active) return;
        setOverview(ov);
        setDistribution(dist);
        setActivity(act);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err, 'Failed to load analytics data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const barData = distribution.map((d) => ({
    ...d,
    label: LABELS[d.category] ?? d.category,
    avgPercent: Number((d.avg_confidence * 100).toFixed(1)),
  }));

  const pieData = barData.filter((d) => d.count > 0);
  const palette = isDark ? DARK_PIE_COLORS : PIE_COLORS;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
          Analytics & Insights
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Waste Classification Analytics
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Real-time statistics computed directly from your persisted classification database.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-cherry-200 bg-cherry-50 px-4 py-3 text-sm text-cherry-900 dark:border-cherry-900/70 dark:bg-cherry-950/50 dark:text-cherry-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900" />
          <div className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Total Specimens
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {overview?.total_classifications ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Top Category
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-cherry-600 dark:text-cherry-400">
                {overview?.most_frequent_category
                  ? LABELS[overview.most_frequent_category]
                  : 'N/A'}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Avg Confidence
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((overview?.avg_confidence ?? 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Confidence Range
              </div>
              <div className="mt-2 font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((overview?.min_confidence ?? 0) * 100).toFixed(0)}% –{' '}
                {((overview?.max_confidence ?? 0) * 100).toFixed(0)}%
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7">
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Category Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Count of classified items across all six waste classes
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? '#27272a' : '#f4f4f5'}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#52525b' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#71717a' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        backgroundColor: isDark ? '#18181b' : '#ffffff',
                        border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                        color: isDark ? '#fafafa' : '#18181b',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={34}>
                      {barData.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={palette[entry.category] ?? '#D2042D'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5">
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Material Share
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Proportional distribution of your logged waste stream
              </p>
              {pieData.length === 0 ? (
                <div className="flex h-72 items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
                  No classification data recorded yet.
                </div>
              ) : (
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {pieData.map((entry) => (
                          <Cell
                            key={entry.category}
                            fill={palette[entry.category] ?? '#D2042D'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: '8px',
                          backgroundColor: isDark ? '#18181b' : '#ffffff',
                          border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                          color: isDark ? '#fafafa' : '#18181b',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Daily Classification Activity
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Daily count of specimens processed over the past 30 active days
            </p>
            {activity.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
                Activity timeline will appear once you classify specimens.
              </div>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activity} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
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
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#71717a' }}
                    />
                    <Tooltip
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
                      dataKey="count"
                      stroke={isDark ? '#F33253' : '#D2042D'}
                      fill={isDark ? '#450412' : '#FFE0E5'}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Category Confidence Table */}
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <div className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Per-Category Confidence Statistics
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                  <tr>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3 text-right">Specimens</th>
                    <th className="px-6 py-3 text-right">Average Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {barData.map((row) => (
                    <tr key={row.category}>
                      <td className="px-6 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                        {row.label}
                      </td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {row.count}
                      </td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-cherry-600 dark:text-cherry-400 font-semibold">
                        {row.count > 0 ? `${row.avgPercent}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

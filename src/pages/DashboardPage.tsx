import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Eye, UploadCloud } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EnvironmentalImpactWidget } from '../components/EnvironmentalImpactWidget.tsx';
import type { AppView } from '../components/Navbar.tsx';
import { RecyclingTips } from '../components/RecyclingTips.tsx';
import { useAuth } from '../hooks/useAuth.tsx';
import { useTheme } from '../hooks/useTheme.tsx';
import {
  extractApiError,
  fetchAnalyticsOverview,
  fetchCategoryDistribution,
  fetchClassificationHistory,
  fetchEnvironmentalImpact,
} from '../services/api.ts';
import type {
  AnalyticsOverview,
  CategoryDistributionPoint,
  ClassificationRecord,
  EnvironmentalImpactResponse,
  WasteCategoryKey,
} from '../types/index.ts';

interface DashboardPageProps {
  onNavigate: (view: AppView) => void;
}

const LABELS: Record<WasteCategoryKey, string> = {
  cardboard: 'Cardboard',
  glass: 'Glass',
  metal: 'Metal',
  paper: 'Paper',
  plastic: 'Plastic',
  trash: 'Residual Trash',
};

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [distribution, setDistribution] = useState<CategoryDistributionPoint[]>([]);
  const [recent, setRecent] = useState<ClassificationRecord[]>([]);
  const [impact, setImpact] = useState<EnvironmentalImpactResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchAnalyticsOverview(),
      fetchCategoryDistribution(),
      fetchClassificationHistory(),
      fetchEnvironmentalImpact(),
    ])
      .then(([ov, dist, hist, impactRes]) => {
        if (!active) return;
        setOverview(ov);
        setDistribution(dist);
        setRecent(hist.slice(0, 5));
        setImpact(impactRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err, 'Failed to load dashboard metrics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chartData = distribution.map((d) => ({
    ...d,
    label: LABELS[d.category] ?? d.category,
  }));

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
            User Workspace
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Personal waste segregation metrics and recent specimen classifications.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('classifier')}
          className="inline-flex items-center gap-2 rounded-lg bg-cherry-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 whitespace-nowrap shrink-0"
        >
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          <span>Classify Waste</span>
        </button>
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
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 4-Column KPI Row */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Total Classifications
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {overview?.total_classifications ?? 0}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Saved in your history
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Most Frequent Category
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-cherry-600 dark:text-cherry-400">
                {overview?.most_frequent_category
                  ? LABELS[overview.most_frequent_category]
                  : 'None yet'}
              </div>
              <div className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {overview?.most_frequent_count ?? 0} specimens logged
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Average Model Confidence
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((overview?.avg_confidence ?? 0) * 100).toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Across recorded items
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Recyclable Stream Share
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((overview?.recyclable_rate ?? 0) * 100).toFixed(0)}%
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Non-residual items sorted
              </div>
            </div>
          </div>

          {/* Empty State if no classifications yet */}
          {overview && overview.total_classifications === 0 ? (
            <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50/60 p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <UploadCloud className="mx-auto h-10 w-10 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl font-bold text-zinc-900 dark:text-zinc-50">
                No waste specimens classified yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-300">
                Upload your first household waste image to receive a six-class prediction,
                confidence breakdown, and disposal guidance.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('classifier')}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-cherry-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cherry-700"
              >
                <span>Classify First Item</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Category Distribution Chart */}
              <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Category Distribution
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics')}
                    className="text-xs font-semibold text-cherry-600 hover:underline dark:text-cherry-400"
                  >
                    Full Analytics
                  </button>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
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
                      <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={32}>
                        {chartData.map((entry) => (
                          <Cell
                            key={entry.category}
                            fill={
                              entry.category === 'trash'
                                ? isDark
                                  ? '#52525B'
                                  : '#71717A'
                                : isDark
                                ? '#F33253'
                                : '#D2042D'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recent Classification Activity */}
              <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Recent Classification Activity
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('history')}
                    className="text-xs font-semibold text-cherry-600 hover:underline dark:text-cherry-400"
                  >
                    View All History
                  </button>
                </div>

                <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {recent.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.image_url}
                          alt={item.original_filename}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 shrink-0 rounded-lg border border-zinc-200 object-cover bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {LABELS[item.predicted_category]}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                            <span className="truncate max-w-[140px]">{item.original_filename}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {new Date(item.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                          {(item.confidence_score * 100).toFixed(1)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('history')}
                          aria-label={`Inspect classification ${item.id}`}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Cumulative Environmental Impact Widget */}
          <EnvironmentalImpactWidget impact={impact} />

          {/* Daily Rotating Recycling Tips */}
          <RecyclingTips onOpenGuidelines={() => onNavigate('guidelines')} />
        </>
      )}
    </div>
  );
}

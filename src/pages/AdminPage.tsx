import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Edit3, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../hooks/useTheme.tsx';
import {
  extractApiError,
  fetchAdminClassifications,
  fetchAdminStatistics,
  fetchAdminUsers,
  fetchWasteCategories,
  updateCategoryGuidelines,
} from '../services/api.ts';
import type {
  AdminClassificationFeedItem,
  AdminStatistics,
  AdminUserRecord,
  WasteCategoryInfo,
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

export function AdminPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [stats, setStats] = useState<AdminStatistics | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [feed, setFeed] = useState<AdminClassificationFeedItem[]>([]);
  const [categories, setCategories] = useState<WasteCategoryInfo[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'feed' | 'guidelines'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingCat, setEditingCat] = useState<WasteCategoryInfo | null>(null);
  const [formDesc, setFormDesc] = useState('');
  const [formMethod, setFormMethod] = useState('');
  const [formGuide, setFormGuide] = useState('');
  const [formRec, setFormRec] = useState('');
  const [formInstr, setFormInstr] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, u, f, c] = await Promise.all([
        fetchAdminStatistics(),
        fetchAdminUsers(),
        fetchAdminClassifications(),
        fetchWasteCategories(),
      ]);
      setStats(s);
      setUsers(u);
      setFeed(f);
      setCategories(c);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load administrator telemetry.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const startEdit = (cat: WasteCategoryInfo) => {
    setEditingCat(cat);
    setFormDesc(cat.description);
    setFormMethod(cat.disposal_method);
    setFormGuide(cat.recycling_guidelines);
    setFormRec(cat.recommendation_text ?? '');
    setFormInstr(cat.disposal_instructions ?? '');
    setSuccessMsg(null);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;
    setSavingCat(true);
    setError(null);
    try {
      const updated = await updateCategoryGuidelines(editingCat.category_name, {
        description: formDesc,
        disposal_method: formMethod,
        recycling_guidelines: formGuide,
        recommendation_text: formRec,
        disposal_instructions: formInstr,
      });
      setCategories((prev) =>
        prev.map((c) => (c.category_name === updated.category_name ? updated : c))
      );
      setEditingCat(null);
      setSuccessMsg(`Updated guidelines for ${updated.display_name}.`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update category guidelines.'));
    } finally {
      setSavingCat(false);
    }
  };

  const chartData =
    stats?.category_distribution.map((d) => ({
      ...d,
      label: LABELS[d.category] ?? d.category,
    })) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
            Platform Administration
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            System Governance & Analytics
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Monitor registered users, platform-wide classification throughput, and waste disposal
            guidelines.
          </p>
        </div>

        {/* Interactive Tab Selector */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
          {(
            [
              ['overview', 'Statistics'],
              ['users', 'Users'],
              ['feed', 'Activity Feed'],
              ['guidelines', 'Manage Guidelines'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === key
                  ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-800 dark:text-cherry-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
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

      {successMsg && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Platform KPIs */}
          <div className="mb-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Registered Users
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {stats?.total_users ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Platform Classifications
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                {stats?.total_classifications ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Global Avg Confidence
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((stats?.avg_confidence ?? 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Recyclable Stream Rate
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                {((stats?.recyclable_rate ?? 0) * 100).toFixed(0)}%
              </div>
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Platform-Wide Waste Category Distribution
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? '#27272a' : '#f4f4f5'}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: isDark ? '#a1a1aa' : '#52525b' }}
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
                    <Bar
                      dataKey="count"
                      fill={isDark ? '#F33253' : '#D2042D'}
                      radius={[4, 4, 0, 0]}
                      barSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                    <tr>
                      <th className="px-6 py-3">User</th>
                      <th className="px-6 py-3">Email</th>
                      <th className="px-6 py-3">Role</th>
                      <th className="px-6 py-3 text-right">Classifications</th>
                      <th className="px-6 py-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-6 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {u.name}
                        </td>
                        <td className="px-6 py-3 text-zinc-600 dark:text-zinc-300">{u.email}</td>
                        <td className="px-6 py-3 font-mono text-xs font-semibold">
                          <span
                            className={
                              u.role === 'admin'
                                ? 'text-cherry-600 dark:text-cherry-400'
                                : 'text-zinc-700 dark:text-zinc-300'
                            }
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                          {u.classification_count}
                        </td>
                        <td className="px-6 py-3 font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'feed' && (
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              {feed.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No classifications recorded on the platform yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                      <tr>
                        <th className="px-4 py-3">Specimen</th>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Confidence</th>
                        <th className="px-4 py-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {feed.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image_url}
                                alt={item.original_filename}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 rounded-lg border border-zinc-200 object-cover bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
                              />
                              <span className="truncate max-w-[160px] font-medium text-zinc-900 dark:text-zinc-100">
                                {item.original_filename}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-zinc-900 dark:text-zinc-100">
                              {item.user_name}
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400">
                              {item.user_email}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
                            {LABELS[item.predicted_category]}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                            {(item.confidence_score * 100).toFixed(1)}%
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                            {new Date(item.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'guidelines' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                        {cat.display_name}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {cat.disposal_method}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-cherry-200 hover:bg-cherry-50 hover:text-cherry-700 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-cherry-700 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
                    {cat.recycling_guidelines}
                  </p>
                  {cat.recommendation_text && (
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                      {cat.recommendation_text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Category Edit Modal */}
      {editingCat && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Edit {editingCat.display_name} Guidelines
              </h2>
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Description
                </label>
                <textarea
                  rows={2}
                  required
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-cherry-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Disposal Method
                </label>
                <input
                  type="text"
                  required
                  value={formMethod}
                  onChange={(e) => setFormMethod(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-cherry-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Recycling Guidelines
                </label>
                <textarea
                  rows={3}
                  required
                  value={formGuide}
                  onChange={(e) => setFormGuide(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-cherry-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Recommendation Summary
                </label>
                <textarea
                  rows={2}
                  required
                  value={formRec}
                  onChange={(e) => setFormRec(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-cherry-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Step-by-Step Disposal Instructions
                </label>
                <textarea
                  rows={2}
                  value={formInstr}
                  onChange={(e) => setFormInstr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-cherry-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="rounded-lg bg-cherry-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cherry-700 disabled:opacity-50"
                >
                  {savingCat ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

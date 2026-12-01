import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Eye, Search, Trash2, X } from 'lucide-react';
import {
  deleteClassificationById,
  extractApiError,
  fetchClassificationHistory,
} from '../services/api.ts';
import type { ClassificationRecord, WasteCategoryKey } from '../types/index.ts';

const FILTER_OPTIONS: Array<{ key: 'all' | WasteCategoryKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'cardboard', label: 'Cardboard' },
  { key: 'glass', label: 'Glass' },
  { key: 'metal', label: 'Metal' },
  { key: 'paper', label: 'Paper' },
  { key: 'plastic', label: 'Plastic' },
  { key: 'trash', label: 'Trash' },
];

const LABELS: Record<WasteCategoryKey, string> = {
  cardboard: 'Cardboard',
  glass: 'Glass',
  metal: 'Metal',
  paper: 'Paper',
  plastic: 'Plastic',
  trash: 'Residual Trash',
};

export function HistoryPage() {
  const [items, setItems] = useState<ClassificationRecord[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | WasteCategoryKey>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ClassificationRecord | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchClassificationHistory({
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        search: search.trim() || undefined,
      });
      setItems(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch classification history.'));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistory();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setError(null);
    try {
      await deleteClassificationById(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete classification record.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
          Classification History
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Specimen Log & Disposal Records
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Inspect past classifications, verify confidence distributions, or remove entries.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setCategoryFilter(opt.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === opt.key
                  ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-800 dark:text-cherry-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename or notes..."
            className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-cherry-600 focus:outline-none focus:ring-2 focus:ring-cherry-600/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-cherry-500"
          />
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

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
          <p className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            No matching classification records found
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Try clearing your filters or upload a new waste image in the Classifier tab.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                <tr>
                  <th className="px-4 py-3">Specimen</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Confidence</th>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image_url}
                          alt={item.original_filename}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 shrink-0 rounded-lg border border-zinc-200 object-cover bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-zinc-900 dark:text-zinc-100 max-w-[220px]">
                            {item.original_filename}
                          </div>
                          <div className="truncate text-xs text-zinc-500 dark:text-zinc-400 max-w-[260px]">
                            {item.material_notes}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {LABELS[item.predicted_category]}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{item.bin_label}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                      {(item.confidence_score * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          aria-label={`View details for ${item.original_filename}`}
                          className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          aria-label={`Delete record ${item.id}`}
                          className="rounded-md p-2 text-zinc-500 hover:bg-cherry-50 hover:text-cherry-600 dark:text-zinc-400 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <div>
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Record #{selected.id} · {new Date(selected.created_at).toLocaleString()}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {LABELS[selected.predicted_category]}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close detail modal"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
                <img
                  src={selected.image_url}
                  alt={selected.original_filename}
                  referrerPolicy="no-referrer"
                  className="h-56 w-full object-contain"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Confidence Score
                  </div>
                  <div className="font-mono text-2xl font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                    {(selected.confidence_score * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Visual Analysis
                  </div>
                  <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-200">
                    {selected.material_notes}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Target Bin Stream
                  </div>
                  <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {selected.bin_label}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-zinc-200 pt-4 space-y-2 dark:border-zinc-800">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Disposal Recommendation
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-200">
                {selected.recommendation_text}
              </p>
              {selected.disposal_instructions && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {selected.disposal_instructions}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDelete(selected.id)}
                disabled={deletingId === selected.id}
                className="rounded-lg border border-cherry-200 bg-cherry-50 px-4 py-2 text-sm font-semibold text-cherry-700 hover:bg-cherry-100 dark:border-cherry-900 dark:bg-cherry-950/60 dark:text-cherry-300 dark:hover:bg-cherry-900/60"
              >
                Delete Record
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

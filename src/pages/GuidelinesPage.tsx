import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { extractApiError, fetchWasteCategories } from '../services/api.ts';
import type { WasteCategoryInfo } from '../types/index.ts';

export function GuidelinesPage() {
  const [categories, setCategories] = useState<WasteCategoryInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchWasteCategories()
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load waste guidelines.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
          Waste Management Directory
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Segregation & Recycling Guidelines
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Official material preparation rules and bin routing recommendations stored in the
          platform database.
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
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {categories.map((cat) => (
            <article
              key={cat.id}
              className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span
                      className={
                        cat.recyclable
                          ? 'text-cherry-600 dark:text-cherry-400 font-semibold'
                          : 'text-zinc-700 dark:text-zinc-200 font-semibold'
                      }
                    >
                      {cat.recyclable ? 'Recyclable' : 'Residual'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{cat.bin_label}</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-zinc-900 dark:text-zinc-50">
                    {cat.display_name}
                  </h2>
                </div>
                {cat.recyclable ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-5 w-5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                )}
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <p className="text-zinc-600 dark:text-zinc-300">{cat.description}</p>
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Disposal Method
                  </div>
                  <div className="mt-0.5 text-zinc-700 dark:text-zinc-200">
                    {cat.disposal_method}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Preparation Guidelines
                  </div>
                  <div className="mt-0.5 text-zinc-600 dark:text-zinc-300">
                    {cat.recycling_guidelines}
                  </div>
                </div>
                {cat.disposal_instructions && (
                  <div className="border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                    {cat.disposal_instructions}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

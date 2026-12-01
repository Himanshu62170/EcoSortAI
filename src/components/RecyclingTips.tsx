import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Leaf } from 'lucide-react';

interface RecyclingTip {
  id: number;
  category: string;
  title: string;
  description: string;
  action: string;
}

const DAILY_TIPS: RecyclingTip[] = [
  {
    id: 1,
    category: 'Plastic',
    title: 'Rinse & Drain Beverage Bottles',
    description:
      'Residual sugary liquids or dairy inside PET bottles can contaminate baled paper and cardboard in single-stream sorting trucks.',
    action: 'Give containers a quick 3-second rinse and shake dry before placing them in the bin.',
  },
  {
    id: 2,
    category: 'Cardboard',
    title: 'Flatten Shipping Cartons Completely',
    description:
      'Unflattened boxes trap non-recyclable packaging fillers and fill collection bins up to three times faster.',
    action: 'Slice tape seams, remove air pillows or foam, and stack flattened cartons dry.',
  },
  {
    id: 3,
    category: 'Paper',
    title: 'Keep Greasy Food Wrappers Separate',
    description:
      'Oil fibers bond permanently to paper pulp during repulping, ruining clean recycled paper batches.',
    action: 'Tear off clean cardboard lids for recycling and place oil-soaked halves in residual or compost.',
  },
  {
    id: 4,
    category: 'Glass',
    title: 'Separate Metal Lids from Glass Jars',
    description:
      'Glass and steel are recovered through different density and magnetic separation stages at material recovery facilities.',
    action: 'Unscrew metal caps and recycle steel lids separately from rinsed glass jars.',
  },
  {
    id: 5,
    category: 'Metal',
    title: 'Leave Aluminum Pull-Tabs Attached',
    description:
      'Loose pull-tabs are too small for optical and eddy-current sorters and frequently fall through screening grates as residue.',
    action: 'Keep tabs attached to empty aluminum cans so both parts stay in the recovery stream.',
  },
  {
    id: 6,
    category: 'Plastic',
    title: 'Keep Thin Plastic Films Out of Curbside Bins',
    description:
      'Grocery bags, bubble wrap, and shrink film wrap tightly around rotating disc screens at sorting plants, halting operations.',
    action: 'Bundle clean dry plastic films for dedicated retail drop-off collection bins.',
  },
  {
    id: 7,
    category: 'Waste Reduction',
    title: 'Audit Single-Use Packaging Weekly',
    description:
      'Reviewing your classification history reveals which packaging materials make up the largest share of your household waste.',
    action: 'Swap one high-frequency single-use item for a refillable or bulk alternative this week.',
  },
  {
    id: 8,
    category: 'Paper',
    title: 'Keep Thermal Receipts Out of Paper Recycling',
    description:
      'Most point-of-sale thermal receipts are coated with color-developing chemicals that should not enter recycled paper pulp.',
    action: 'Opt for digital receipts when available and discard paper thermal slips in residual trash.',
  },
  {
    id: 9,
    category: 'Metal',
    title: 'Check Local Rules Before Crushing Cans',
    description:
      'Optical and 3D shape sorters at automated facilities often identify intact cylindrical cans more accurately than flat crushed disks.',
    action: 'Rinse aluminum cans thoroughly and leave them uncrushed if your municipality uses automated sorting.',
  },
  {
    id: 10,
    category: 'Glass',
    title: 'Exclude Ceramics and Heat-Resistant Glass',
    description:
      'Coffee mugs, window panes, and ovenware melt at different temperatures than container glass, creating weak inclusions in new bottles.',
    action: 'Only place food jars and beverage bottles in the glass recycling stream.',
  },
];

function getDailyTipIndex(): number {
  const now = new Date();
  const localDayNumber = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  );
  return ((localDayNumber % DAILY_TIPS.length) + DAILY_TIPS.length) % DAILY_TIPS.length;
}

interface RecyclingTipsProps {
  onOpenGuidelines: () => void;
}

export function RecyclingTips({ onOpenGuidelines }: RecyclingTipsProps) {
  const initialIndex = useMemo(() => getDailyTipIndex(), []);
  const [tipIndex, setTipIndex] = useState(initialIndex);

  const currentTip = DAILY_TIPS[tipIndex];
  const isTodaysTip = tipIndex === initialIndex;

  const handlePrev = () => {
    setTipIndex((prev) => (prev - 1 + DAILY_TIPS.length) % DAILY_TIPS.length);
  };

  const handleNext = () => {
    setTipIndex((prev) => (prev + 1) % DAILY_TIPS.length);
  };

  return (
    <section
      aria-label="Daily recycling tip"
      className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/70"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cherry-50 text-cherry-600 dark:bg-cherry-950/70 dark:text-cherry-400">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-cherry-600 dark:text-cherry-400">
                {isTodaysTip ? "Today's Recycling Tip" : 'Recycling Tip'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentTip.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {String(tipIndex + 1).padStart(2, '0')} / {String(DAILY_TIPS.length).padStart(2, '0')}
              </span>
            </div>

            <h2 className="mt-1.5 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {currentTip.title}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {currentTip.description}
            </p>
            <p className="mt-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              Habit: <span className="font-normal text-zinc-600 dark:text-zinc-300">{currentTip.action}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous recycling tip"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-cherry-200 hover:text-cherry-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-cherry-700 dark:hover:text-cherry-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next recycling tip"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-cherry-200 hover:text-cherry-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-cherry-700 dark:hover:text-cherry-300"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenGuidelines}
            className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-cherry-200 hover:text-cherry-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-cherry-700 dark:hover:text-cherry-300 whitespace-nowrap shrink-0"
          >
            All Guidelines
          </button>
        </div>
      </div>
    </section>
  );
}

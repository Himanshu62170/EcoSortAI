import { ArrowRight, BookOpen, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { AppView } from '../components/Navbar.tsx';

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
}

const CATEGORY_CARDS = [
  {
    key: 'cardboard',
    title: 'Cardboard',
    stream: 'Dry Paperboard Stream',
    image: '/src/assets/images/waste_cardboard_studio_1796056632154.jpg',
    description:
      'Corrugated shipping boxes, kraft packaging cartons, and rigid paperboard containers.',
  },
  {
    key: 'glass',
    title: 'Glass',
    stream: 'Glass Container Stream',
    image: '/src/assets/images/waste_glass_studio_1796056632746.jpg',
    description:
      'Clear, amber, and green beverage bottles and rinsed food jars free of ceramic mix-ins.',
  },
  {
    key: 'metal',
    title: 'Metal',
    stream: 'Metals & Commingled Bin',
    image: '/src/assets/images/waste_metal_studio_1796056632359.jpg',
    description:
      'Aluminum beverage cans, tin-plated steel food cans, and clean metallic food trays.',
  },
  {
    key: 'paper',
    title: 'Paper',
    stream: 'Dry Mixed Paper Stream',
    image: '/src/assets/images/waste_paper_studio_1796056632835.jpg',
    description:
      'Office printing paper, newspapers, envelopes, and clean unsoiled kraft paper sheets.',
  },
  {
    key: 'plastic',
    title: 'Plastic',
    stream: 'Rigid Plastic Stream',
    image: '/src/assets/images/waste_plastic_studio_1796056631648.jpg',
    description:
      'Rinsed PET (#1) beverage bottles, HDPE (#2) containers, and rigid household polymer packaging.',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      {/* Hero Section */}
      <section className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
                  Intelligent Waste Segregation Platform
                </p>
                <h1
                  className="mt-4 font-display font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
                  style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)', lineHeight: 1.08, textWrap: 'balance' }}
                >
                  Accurate waste sorting powered by computer vision.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
                  EcoSort AI analyzes uploaded household waste imagery across six standard material
                  categories, returns calibrated class confidence scores, and delivers actionable
                  segregation instructions backed by persistent personal analytics.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-2 rounded-lg bg-cherry-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                >
                  <span>Start Classifying</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#categories"
                  className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-800 transition-colors hover:border-cherry-200 hover:bg-cherry-50 hover:text-cherry-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-cherry-800 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-300 whitespace-nowrap shrink-0"
                >
                  Explore Categories
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                <img
                  src="/src/assets/images/hero_ecosort_station_1796056633131.jpg"
                  alt="Modern automated waste segregation laboratory station with glass, aluminum, paper, and plastic sorting bays"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover lg:min-h-[400px]"
                />
              </div>
            </div>
          </div>

          {/* 4-column specification strip below hero split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-zinc-200 pt-8 dark:border-zinc-800 md:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                06
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Material Categories
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                TrashNet classification taxonomy
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                160 × 160
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Vision Pipeline
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                MobileNetV2 & multimodal inference
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                SDG 11 · 12 · 13
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                UN Goal Alignment
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Responsible urban waste literacy
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                REST + JWT
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Role-Based API
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Persistent history & OpenAPI docs
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 01: How It Works */}
      <section
        id="how-it-works"
        className="border-b border-zinc-200 bg-zinc-50/60 py-16 dark:border-zinc-800 dark:bg-zinc-900/40 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
              Classification Workflow
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
              style={{ textWrap: 'balance' }}
            >
              From household waste photograph to verified disposal guidance.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="font-mono text-xs font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                01. INGESTION & VALIDATION
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Upload Waste Specimen
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                Drop a JPG, JPEG, or PNG image up to 5 MB. The backend validates file headers and
                magic bytes before storing a private, user-scoped specimen reference.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="font-mono text-xs font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                02. VISUAL INFERENCE
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Six-Class Probability Scoring
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                The vision model evaluates surface texture, transparency, and geometry to emit
                normalized probabilities across cardboard, glass, metal, paper, plastic, and trash.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="font-mono text-xs font-semibold text-cherry-600 dark:text-cherry-400 tabular-nums">
                03. SEGREGATION ACTION
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Disposal & Trend Tracking
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                Receive contamination-prevention tips, bin routing instructions, and persistent
                logging into your personal waste analytics dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Supported Waste Categories */}
      <section id="categories" className="border-b border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-950 lg:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
                TrashNet Material Taxonomy
              </p>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
                style={{ textWrap: 'balance' }}
              >
                Six standardized household waste classes.
              </h2>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-md">
              Each prediction maps directly to curated municipal preparation rules to reduce batch
              contamination.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_CARDS.map((item) => (
              <article
                key={item.key}
                className="overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-cherry-200 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-cherry-800"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                  <img
                    src={item.image}
                    alt={`${item.title} waste specimen`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span className="text-cherry-600 dark:text-cherry-400 font-semibold">
                      Recyclable
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.stream}</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}

            {/* Slot 6: Residual Trash designed with crisp inline SVG visual */}
            <article className="overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-cherry-200 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-cherry-800">
              <div className="flex aspect-[4/3] w-full items-center justify-center border-b border-zinc-100 bg-zinc-50 p-8 dark:border-zinc-800 dark:bg-zinc-950/60">
                <svg
                  viewBox="0 0 240 160"
                  className="h-full w-full max-w-[220px]"
                  fill="none"
                  aria-label="Residual waste specimen diagram"
                >
                  <rect
                    x="32"
                    y="24"
                    width="176"
                    height="112"
                    rx="10"
                    className="fill-white stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-700"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M84 56H156M94 56V112C94 115.3 96.7 118 100 118H140C143.3 118 146 115.3 146 112V56M108 56V48C108 45.8 109.8 44 112 44H128C130.2 44 132 45.8 132 48V56"
                    className="stroke-zinc-900 dark:stroke-zinc-100"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M112 72V102M128 72V102"
                    stroke="#D2042D"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <span className="text-zinc-700 dark:text-zinc-200 font-semibold">Residual</span>
                  <span aria-hidden="true">·</span>
                  <span>General Residual Bin</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Residual Trash
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Multi-layer wrappers, soiled composites, and non-recyclable items routed away from
                  clean recovery streams.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section 03: Sustainable Development Goals Alignment */}
      <section
        id="sdg-impact"
        className="border-b border-zinc-200 bg-zinc-50/60 py-16 dark:border-zinc-800 dark:bg-zinc-900/40 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold tracking-wide text-cherry-600 dark:text-cherry-400">
                UN Sustainable Development Goals
              </p>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
                style={{ textWrap: 'balance' }}
              >
                Practical AI support for responsible waste literacy.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                EcoSort AI serves as an educational decision-support tool that helps individuals
                identify materials before disposal—supporting cleaner municipal sorting streams
                without making unverified carbon-reduction claims.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:col-span-8">
              <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 text-cherry-600 dark:text-cherry-400">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold tabular-nums">SDG 11</span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Sustainable Cities & Communities
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Encourages consistent household segregation at the source so urban collection
                  systems receive fewer misclassified items.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 text-cherry-600 dark:text-cherry-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold tabular-nums">SDG 12</span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Responsible Consumption
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Surfaces material-specific preparation rules—such as rinsing PET containers and
                  flattening dry cardboard—alongside personal trend analytics.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 text-cherry-600 dark:text-cherry-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold tabular-nums">SDG 13</span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Climate Action Awareness
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Demonstrates how applied computer vision and transparent confidence scoring can
                  support environmental education and municipal sorting awareness.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner */}
      <section className="border-b border-zinc-200 bg-white py-14 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Ready to classify waste specimens and inspect live analytics?
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Create an account or inspect the REST endpoints directly in the interactive OpenAPI
              explorer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 hover:border-cherry-200 hover:bg-cherry-50 hover:text-cherry-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-cherry-800 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-300 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>OpenAPI Explorer</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="inline-flex items-center gap-2 rounded-lg bg-cherry-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 whitespace-nowrap shrink-0"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white py-10 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-sm text-zinc-500 dark:text-zinc-400 sm:flex-row sm:items-center">
          <div className="font-display font-semibold text-zinc-900 dark:text-zinc-100">
            EcoSort AI
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#how-it-works" className="hover:text-cherry-600 dark:hover:text-cherry-400">
              Workflow
            </a>
            <a href="#categories" className="hover:text-cherry-600 dark:hover:text-cherry-400">
              Taxonomy
            </a>
            <a href="#sdg-impact" className="hover:text-cherry-600 dark:hover:text-cherry-400">
              SDG Alignment
            </a>
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cherry-600 dark:hover:text-cherry-400"
            >
              Swagger / OpenAPI
            </a>
          </div>
          <div className="text-xs text-zinc-400 dark:text-zinc-500">
            © {new Date().getFullYear()} EcoSort AI Platform
          </div>
        </div>
      </footer>
    </div>
  );
}

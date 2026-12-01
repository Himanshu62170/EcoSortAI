import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DB_PATH = path.resolve(DATA_DIR, 'ecosort.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS waste_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    description TEXT NOT NULL,
    disposal_method TEXT NOT NULL,
    recycling_guidelines TEXT NOT NULL,
    recyclable INTEGER NOT NULL DEFAULT 1,
    bin_label TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL REFERENCES waste_categories(id) ON DELETE CASCADE,
    recommendation_text TEXT NOT NULL,
    disposal_instructions TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS classifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    predicted_category TEXT NOT NULL,
    confidence_score REAL NOT NULL,
    probabilities_json TEXT NOT NULL,
    material_notes TEXT NOT NULL,
    recommendation_text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_classifications_user_created
    ON classifications(user_id, created_at DESC);

  CREATE INDEX IF NOT EXISTS idx_classifications_category
    ON classifications(predicted_category);
`);

export const WASTE_CLASSES = [
  'cardboard',
  'glass',
  'metal',
  'paper',
  'plastic',
  'trash',
] as const;

export type WasteCategoryKey = (typeof WASTE_CLASSES)[number];

interface SeedCategory {
  category_name: WasteCategoryKey;
  display_name: string;
  description: string;
  disposal_method: string;
  recycling_guidelines: string;
  recyclable: number;
  bin_label: string;
  recommendation_text: string;
  disposal_instructions: string;
}

const SEED_CATEGORIES: SeedCategory[] = [
  {
    category_name: 'cardboard',
    display_name: 'Cardboard',
    description:
      'Corrugated shipping boxes, kraft packaging cartons, and rigid paperboard containers.',
    disposal_method: 'Dry Paper & Cardboard Recycling Stream',
    recycling_guidelines:
      'Flatten boxes completely to save collection volume, remove packing tape and foam inserts, and keep dry away from food grease.',
    recyclable: 1,
    bin_label: 'Blue / Paperboard Stream',
    recommendation_text:
      'Flatten and place clean cardboard in your dry paperboard recycling bin.',
    disposal_instructions:
      '1. Remove plastic tape, shipping labels, and inner cushioning. 2. Break down and flatten all box seams. 3. Exclude grease-soaked food boxes (compost or discard soiled sections).',
  },
  {
    category_name: 'glass',
    display_name: 'Glass',
    description:
      'Clear, amber, and green beverage bottles, food jars, and rigid container glass.',
    disposal_method: 'Glass Container Recycling Stream',
    recycling_guidelines:
      'Empty and rinse containers briefly, remove metal or plastic caps, and avoid mixing heat-resistant cookware or window glass.',
    recyclable: 1,
    bin_label: 'Glass Collection Stream',
    recommendation_text:
      'Rinse empty glass jars and bottles and place them into the glass recycling bin.',
    disposal_instructions:
      '1. Empty all liquid or food residue and rinse lightly. 2. Detach metal lids or corks before recycling. 3. Keep broken ceramics, mirrors, and Pyrex out of container glass.',
  },
  {
    category_name: 'metal',
    display_name: 'Metal',
    description:
      'Aluminum beverage cans, tin-plated steel food cans, and clean metallic foil trays.',
    disposal_method: 'Metals & Commingled Container Recycling',
    recycling_guidelines:
      'Rinse food cans thoroughly, leave tabs attached on aluminum cans, and avoid aerosol cans that still contain pressurized propellant.',
    recyclable: 1,
    bin_label: 'Metal / Commingled Bin',
    recommendation_text:
      'Rinse metallic cans and place them in the commingled metal recycling stream.',
    disposal_instructions:
      '1. Rinse out residual liquids or sauces. 2. Do not crush cans flat if your local optical sorter relies on 3D shape detection. 3. Place loose steel lids inside the empty can and pinch slightly.',
  },
  {
    category_name: 'paper',
    display_name: 'Paper',
    description:
      'Office printing paper, newspapers, magazines, envelopes, and clean kraft paper bags.',
    disposal_method: 'Dry Mixed Paper Recycling Stream',
    recycling_guidelines:
      'Keep paper dry and free of food oil or wax coatings; remove plastic envelope windows or spiral bindings where required.',
    recyclable: 1,
    bin_label: 'Blue / Dry Paper Stream',
    recommendation_text:
      'Keep paper clean and dry, then deposit in the mixed paper recycling bin.',
    disposal_instructions:
      '1. Separate soiled tissues, paper towels, and thermal receipts. 2. Remove metal binder clips and plastic folders. 3. Bundle shredded paper inside a sealed paper bag if accepted locally.',
  },
  {
    category_name: 'plastic',
    display_name: 'Plastic',
    description:
      'Rigid PET (#1) beverage bottles, HDPE (#2) jugs, and molded household polymer containers.',
    disposal_method: 'Rigid Plastic Packaging Recycling Stream',
    recycling_guidelines:
      'Empty and rinse bottles, check local resin code acceptance (#1 PET and #2 HDPE are widely accepted), and exclude thin film bags from curbside bins.',
    recyclable: 1,
    bin_label: 'Plastic / Commingled Bin',
    recommendation_text:
      'Rinse rigid plastic bottles and containers before placing them in the plastic recycling stream.',
    disposal_instructions:
      '1. Empty liquid and rinse briefly to prevent batch contamination. 2. Re-attach caps only if advised by your municipal facility. 3. Take soft plastic films and wraps to store drop-off points.',
  },
  {
    category_name: 'trash',
    display_name: 'Residual Trash',
    description:
      'Multi-layer wrappers, heavily contaminated items, disposable hygiene products, and non-recyclable composites.',
    disposal_method: 'General Residual Waste Stream',
    recycling_guidelines:
      'Items that cannot be cleanly separated or are contaminated with food, oil, or composite films belong in residual waste to protect recyclable batches.',
    recyclable: 0,
    bin_label: 'General Residual Bin',
    recommendation_text:
      'Dispose of this non-recyclable or contaminated item in the general residual waste bin.',
    disposal_instructions:
      '1. Confirm no clean recyclable components can be detached first. 2. Bag loose multi-layer wrappers or soiled materials securely. 3. Keep batteries, electronics, and chemicals out of general trash (use hazardous e-waste drop-off).',
  },
];

function seedDatabase() {
  const existingCountRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM waste_categories')
    .get() as { cnt: number };

  if (existingCountRow.cnt === 0) {
    const insertCategory = db.prepare(`
      INSERT INTO waste_categories (
        category_name, display_name, description, disposal_method,
        recycling_guidelines, recyclable, bin_label
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRecommendation = db.prepare(`
      INSERT INTO recommendations (category_id, recommendation_text, disposal_instructions)
      VALUES (?, ?, ?)
    `);

    for (const item of SEED_CATEGORIES) {
      const result = insertCategory.run(
        item.category_name,
        item.display_name,
        item.description,
        item.disposal_method,
        item.recycling_guidelines,
        item.recyclable,
        item.bin_label
      );
      insertRecommendation.run(
        result.lastInsertRowid,
        item.recommendation_text,
        item.disposal_instructions
      );
    }
  }
}

seedDatabase();

export interface DbUser {
  id: number;
  name: string;
  email: string;
  hashed_password: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
}

export function sanitizeUser(user: DbUser): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

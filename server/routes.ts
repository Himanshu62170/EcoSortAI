import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  hashPassword,
  requireAdmin,
  requireAuth,
  signImageUrl,
  signJwt,
  verifyImageSignature,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { classifyWasteImage, ModelUnavailableError } from './classifier.ts';
import {
  db,
  sanitizeUser,
  UPLOADS_DIR,
  WASTE_CLASSES,
  type DbUser,
  type WasteCategoryKey,
} from './db.ts';
import { OPENAPI_SPEC, renderSwaggerHtml } from './openapi.ts';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function detectImageType(buffer: Buffer): 'image/jpeg' | 'image/png' | null {
  if (buffer.length < 8) return null;
  // JPEG magic bytes: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  return null;
}

function getCategoryWithRecommendation(categoryName: string) {
  const row = db
    .prepare(
      `
      SELECT
        c.id,
        c.category_name,
        c.display_name,
        c.description,
        c.disposal_method,
        c.recycling_guidelines,
        c.recyclable,
        c.bin_label,
        c.updated_at,
        r.recommendation_text,
        r.disposal_instructions
      FROM waste_categories c
      LEFT JOIN recommendations r ON r.category_id = c.id
      WHERE c.category_name = ?
    `
    )
    .get(categoryName) as
    | {
        id: number;
        category_name: string;
        display_name: string;
        description: string;
        disposal_method: string;
        recycling_guidelines: string;
        recyclable: number;
        bin_label: string;
        updated_at: string;
        recommendation_text: string | null;
        disposal_instructions: string | null;
      }
    | undefined;
  return row ?? null;
}

function constantTimePasscodeMatch(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createApiRouter() {
  const router = express.Router();

  // OpenAPI & Swagger Documentation
  router.get('/openapi.json', (_req: Request, res: Response) => {
    res.json(OPENAPI_SPEC);
  });

  router.get('/docs', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderSwaggerHtml());
  });

  // Health Check
  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'EcoSort AI' });
  });

  // ---------------------------------------------------------------------------
  // Authentication Routes
  // ---------------------------------------------------------------------------
  router.get('/auth/admin-status', (_req: Request, res: Response) => {
    const adminRow = db
      .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'")
      .get() as { cnt: number };
    const passcodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      hasAdmin: adminRow.cnt > 0,
      passcodeConfigured,
    });
  });

  router.post('/auth/register', async (req: Request, res: Response) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
        return;
      }
      if (!EMAIL_REGEX.test(email) || email.length > 160) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as
        | { id: number }
        | undefined;
      if (existing) {
        res.status(409).json({ error: 'An account with this email address already exists.' });
        return;
      }

      const hashedPassword = await hashPassword(password);
      const insert = db
        .prepare("INSERT INTO users (name, email, hashed_password, role) VALUES (?, ?, ?, 'user')")
        .run(name, email, hashedPassword);

      const createdUser = db
        .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE id = ?')
        .get(insert.lastInsertRowid) as unknown as DbUser;

      const safeUser = sanitizeUser(createdUser);
      const token = signJwt(safeUser);
      res.status(201).json({ access_token: token, token_type: 'bearer', user: safeUser });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Failed to create user account.' });
    }
  });

  router.post('/auth/login', async (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!EMAIL_REGEX.test(email) || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = db
        .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE email = ?')
        .get(email) as DbUser | undefined;

      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const valid = await verifyPassword(password, user.hashed_password);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const safeUser = sanitizeUser(user);
      const token = signJwt(safeUser);
      res.json({ access_token: token, token_type: 'bearer', user: safeUser });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  router.post('/auth/claim-admin', async (req: Request, res: Response) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';

      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const envPasscode = process.env.ADMIN_PASSCODE?.trim() ?? '';
      const adminRow = db
        .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'")
        .get() as { cnt: number };

      if (envPasscode.length > 0) {
        if (!passcode || !constantTimePasscodeMatch(passcode, envPasscode)) {
          res.status(403).json({ error: 'Invalid administrator passcode.' });
          return;
        }
      } else if (adminRow.cnt > 0) {
        res.status(403).json({
          error:
            'An administrator account has already been claimed. Sign in with your administrator credentials.',
        });
        return;
      }

      const existing = db
        .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE email = ?')
        .get(email) as DbUser | undefined;

      if (existing) {
        const matches = await verifyPassword(password, existing.hashed_password);
        if (!matches) {
          res.status(401).json({ error: 'Incorrect password for existing account.' });
          return;
        }
        db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
        const updated = db
          .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE id = ?')
          .get(existing.id) as unknown as DbUser;
        const safeUser = sanitizeUser(updated);
        res.json({ access_token: signJwt(safeUser), token_type: 'bearer', user: safeUser });
        return;
      }

      if (name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
        return;
      }

      const hashedPassword = await hashPassword(password);
      const insert = db
        .prepare("INSERT INTO users (name, email, hashed_password, role) VALUES (?, ?, ?, 'admin')")
        .run(name, email, hashedPassword);

      const created = db
        .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE id = ?')
        .get(insert.lastInsertRowid) as unknown as DbUser;

      const safeUser = sanitizeUser(created);
      res.status(201).json({ access_token: signJwt(safeUser), token_type: 'bearer', user: safeUser });
    } catch (error) {
      console.error('Admin claim error:', error);
      res.status(500).json({ error: 'Failed to initialize administrator account.' });
    }
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // ---------------------------------------------------------------------------
  // Waste Categories & Guidelines (Public & Authenticated)
  // ---------------------------------------------------------------------------
  router.get('/waste/categories', (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `
        SELECT
          c.id,
          c.category_name,
          c.display_name,
          c.description,
          c.disposal_method,
          c.recycling_guidelines,
          c.recyclable,
          c.bin_label,
          c.updated_at,
          r.recommendation_text,
          r.disposal_instructions
        FROM waste_categories c
        LEFT JOIN recommendations r ON r.category_id = c.id
        ORDER BY c.id ASC
      `
      )
      .all();
    res.json({ categories: rows });
  });

  router.get('/waste/recommendations/:category', (req: Request, res: Response) => {
    const category = String(req.params.category || '').toLowerCase().trim();
    if (!WASTE_CLASSES.includes(category as WasteCategoryKey)) {
      res.status(404).json({ error: `Unknown waste category: ${category}` });
      return;
    }
    const row = getCategoryWithRecommendation(category);
    if (!row) {
      res.status(404).json({ error: 'Category recommendation not found.' });
      return;
    }
    res.json(row);
  });

  // ---------------------------------------------------------------------------
  // Waste Classification & History (Authenticated)
  // ---------------------------------------------------------------------------
  router.post(
    '/waste/classify',
    requireAuth,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      upload.single('image')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ error: 'Image file exceeds the 5 MB maximum upload limit.' });
            return;
          }
          res.status(400).json({ error: `Upload error: ${err.message}` });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'Invalid file upload payload.' });
          return;
        }
        next();
      });
    },
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!req.user) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }

        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'Please upload a JPG, JPEG, or PNG waste image.' });
          return;
        }

        const detectedMime = detectImageType(file.buffer);
        if (!detectedMime) {
          res.status(400).json({
            error: 'Unsupported or corrupted image file. Only valid JPG, JPEG, and PNG files are accepted.',
          });
          return;
        }

        // Run real multimodal AI classification before saving record
        const prediction = await classifyWasteImage(file.buffer, detectedMime);

        const ext = detectedMime === 'image/png' ? 'png' : 'jpg';
        const storedFilename = `${crypto.randomUUID()}.${ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, storedFilename);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(500).json({ error: 'Invalid storage destination.' });
          return;
        }
        fs.writeFileSync(targetPath, file.buffer);

        const categoryDetails = getCategoryWithRecommendation(prediction.predicted_category);
        const combinedRecommendation = prediction.custom_disposal_tip
          ? `${prediction.custom_disposal_tip} ${categoryDetails?.recommendation_text ?? ''}`.trim()
          : categoryDetails?.recommendation_text ?? 'Follow local sorting rules.';

        const originalName = (file.originalname || `upload.${ext}`).slice(0, 120);

        const insertResult = db
          .prepare(
            `
            INSERT INTO classifications (
              user_id, image_filename, original_filename, predicted_category,
              confidence_score, probabilities_json, material_notes, recommendation_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `
          )
          .run(
            req.user.id,
            storedFilename,
            originalName,
            prediction.predicted_category,
            prediction.confidence_score,
            JSON.stringify(prediction.probabilities),
            prediction.material_notes,
            combinedRecommendation
          );

        const inserted = db
          .prepare('SELECT * FROM classifications WHERE id = ?')
          .get(insertResult.lastInsertRowid) as {
          id: number;
          user_id: number;
          image_filename: string;
          original_filename: string;
          predicted_category: WasteCategoryKey;
          confidence_score: number;
          probabilities_json: string;
          material_notes: string;
          recommendation_text: string;
          created_at: string;
        };

        res.status(201).json({
          id: inserted.id,
          predicted_category: inserted.predicted_category,
          confidence_score: inserted.confidence_score,
          probabilities: prediction.probabilities,
          material_notes: inserted.material_notes,
          recommendation_text: inserted.recommendation_text,
          category_details: categoryDetails,
          image_url: signImageUrl(inserted.image_filename, req.user.id),
          original_filename: inserted.original_filename,
          created_at: inserted.created_at,
        });
      } catch (error) {
        if (error instanceof ModelUnavailableError) {
          res.status(error.statusCode).json({ error: error.message });
          return;
        }
        console.error('Waste classification route error:', error);
        res.status(500).json({ error: 'Failed to process waste classification.' });
      }
    }
  );

  router.get('/waste/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const categoryFilter =
      typeof req.query.category === 'string' ? req.query.category.toLowerCase().trim() : '';
    const searchFilter = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    let query = `
      SELECT
        cl.*,
        wc.display_name,
        wc.disposal_method,
        wc.recycling_guidelines,
        wc.recyclable,
        wc.bin_label,
        r.disposal_instructions
      FROM classifications cl
      LEFT JOIN waste_categories wc ON wc.category_name = cl.predicted_category
      LEFT JOIN recommendations r ON r.category_id = wc.id
      WHERE cl.user_id = ?
    `;
    const params: Array<string | number> = [userId];

    if (categoryFilter && WASTE_CLASSES.includes(categoryFilter as WasteCategoryKey)) {
      query += ' AND cl.predicted_category = ?';
      params.push(categoryFilter);
    }
    if (searchFilter) {
      query += ' AND (cl.original_filename LIKE ? OR cl.material_notes LIKE ? OR cl.predicted_category LIKE ?)';
      const like = `%${searchFilter}%`;
      params.push(like, like, like);
    }

    query += ' ORDER BY cl.created_at DESC, cl.id DESC';

    const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

    const records = rows.map((row) => ({
      id: row.id,
      user_id: row.user_id,
      original_filename: row.original_filename,
      predicted_category: row.predicted_category,
      display_name: row.display_name,
      confidence_score: row.confidence_score,
      probabilities: JSON.parse(String(row.probabilities_json || '{}')),
      material_notes: row.material_notes,
      recommendation_text: row.recommendation_text,
      disposal_method: row.disposal_method,
      recycling_guidelines: row.recycling_guidelines,
      disposal_instructions: row.disposal_instructions,
      recyclable: Boolean(row.recyclable),
      bin_label: row.bin_label,
      image_url: signImageUrl(String(row.image_filename), userId),
      created_at: row.created_at,
    }));

    res.json({ items: records });
  });

  router.get('/waste/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid classification ID.' });
      return;
    }

    const row = db
      .prepare(
        `
        SELECT
          cl.*,
          wc.display_name,
          wc.disposal_method,
          wc.recycling_guidelines,
          wc.recyclable,
          wc.bin_label,
          r.disposal_instructions
        FROM classifications cl
        LEFT JOIN waste_categories wc ON wc.category_name = cl.predicted_category
        LEFT JOIN recommendations r ON r.category_id = wc.id
        WHERE cl.id = ?
      `
      )
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Classification record not found.' });
      return;
    }

    if (row.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Access denied to this classification record.' });
      return;
    }

    res.json({
      id: row.id,
      user_id: row.user_id,
      original_filename: row.original_filename,
      predicted_category: row.predicted_category,
      display_name: row.display_name,
      confidence_score: row.confidence_score,
      probabilities: JSON.parse(String(row.probabilities_json || '{}')),
      material_notes: row.material_notes,
      recommendation_text: row.recommendation_text,
      disposal_method: row.disposal_method,
      recycling_guidelines: row.recycling_guidelines,
      disposal_instructions: row.disposal_instructions,
      recyclable: Boolean(row.recyclable),
      bin_label: row.bin_label,
      image_url: signImageUrl(String(row.image_filename), req.user!.id),
      created_at: row.created_at,
    });
  });

  router.delete('/waste/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid classification ID.' });
      return;
    }

    const row = db
      .prepare('SELECT id, user_id, image_filename FROM classifications WHERE id = ?')
      .get(id) as { id: number; user_id: number; image_filename: string } | undefined;

    if (!row) {
      res.status(404).json({ error: 'Classification record not found.' });
      return;
    }

    if (row.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to delete this record.' });
      return;
    }

    db.prepare('DELETE FROM classifications WHERE id = ?').run(id);

    const resolvedFile = path.resolve(UPLOADS_DIR, row.image_filename);
    if (resolvedFile.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolvedFile)) {
      try {
        fs.unlinkSync(resolvedFile);
      } catch (err) {
        console.warn('Could not unlink uploaded image:', err);
      }
    }

    res.json({ deleted: true, id });
  });

  // Signed Upload Retrieval (Path-Confined + Ownership Verified)
  router.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[0-9a-f-]{36}\.(jpg|png)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid file reference.' });
      return;
    }

    const uid = String(req.query.uid || '');
    const exp = String(req.query.exp || '');
    const sig = String(req.query.sig || '');
    const verified = verifyImageSignature(filename, uid, exp, sig);
    if (!verified.valid || !verified.viewerUserId) {
      res.status(403).json({ error: 'Unauthorized or expired image signature.' });
      return;
    }

    const viewer = db
      .prepare('SELECT id, role FROM users WHERE id = ?')
      .get(verified.viewerUserId) as { id: number; role: string } | undefined;
    if (!viewer) {
      res.status(403).json({ error: 'Unauthorized viewer.' });
      return;
    }

    if (viewer.role !== 'admin') {
      const record = db
        .prepare('SELECT id FROM classifications WHERE image_filename = ? AND user_id = ?')
        .get(filename, viewer.id) as { id: number } | undefined;
      if (!record) {
        res.status(403).json({ error: 'Access denied to image resource.' });
        return;
      }
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image file not found.' });
      return;
    }

    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(resolvedPath);
  });

  // ---------------------------------------------------------------------------
  // User Analytics Routes
  // ---------------------------------------------------------------------------
  router.get('/analytics/overview', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;

    const stats = db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_classifications,
          AVG(confidence_score) AS avg_confidence,
          MIN(confidence_score) AS min_confidence,
          MAX(confidence_score) AS max_confidence,
          SUM(CASE WHEN predicted_category != 'trash' THEN 1 ELSE 0 END) AS recyclable_count
        FROM classifications
        WHERE user_id = ?
      `
      )
      .get(userId) as {
      total_classifications: number;
      avg_confidence: number | null;
      min_confidence: number | null;
      max_confidence: number | null;
      recyclable_count: number | null;
    };

    const topRow = db
      .prepare(
        `
        SELECT predicted_category, COUNT(*) AS cnt
        FROM classifications
        WHERE user_id = ?
        GROUP BY predicted_category
        ORDER BY cnt DESC
        LIMIT 1
      `
      )
      .get(userId) as { predicted_category: string; cnt: number } | undefined;

    const total = stats.total_classifications || 0;
    const recyclableCount = stats.recyclable_count || 0;

    res.json({
      total_classifications: total,
      most_frequent_category: topRow?.predicted_category ?? null,
      most_frequent_count: topRow?.cnt ?? 0,
      avg_confidence: stats.avg_confidence ? Number(stats.avg_confidence.toFixed(4)) : 0,
      min_confidence: stats.min_confidence ? Number(stats.min_confidence.toFixed(4)) : 0,
      max_confidence: stats.max_confidence ? Number(stats.max_confidence.toFixed(4)) : 0,
      recyclable_rate: total > 0 ? Number((recyclableCount / total).toFixed(4)) : 0,
    });
  });

  router.get(
    '/analytics/category-distribution',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const userId = req.user!.id;
      const rows = db
        .prepare(
          `
          SELECT
            predicted_category AS category,
            COUNT(*) AS count,
            AVG(confidence_score) AS avg_confidence
          FROM classifications
          WHERE user_id = ?
          GROUP BY predicted_category
          ORDER BY count DESC
        `
        )
        .all(userId) as Array<{ category: string; count: number; avg_confidence: number }>;

      const countMap = new Map(rows.map((r) => [r.category, r]));
      const distribution = WASTE_CLASSES.map((category) => {
        const hit = countMap.get(category);
        return {
          category,
          count: hit ? hit.count : 0,
          avg_confidence: hit ? Number(hit.avg_confidence.toFixed(4)) : 0,
        };
      });

      res.json({ distribution });
    }
  );

  router.get('/analytics/activity', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const rows = db
      .prepare(
        `
        SELECT
          substr(created_at, 1, 10) AS date,
          COUNT(*) AS count,
          AVG(confidence_score) AS avg_confidence
        FROM classifications
        WHERE user_id = ?
        GROUP BY substr(created_at, 1, 10)
        ORDER BY date ASC
        LIMIT 30
      `
      )
      .all(userId) as Array<{ date: string; count: number; avg_confidence: number }>;

    res.json({
      activity: rows.map((r) => ({
        date: r.date,
        count: r.count,
        avg_confidence: Number(r.avg_confidence.toFixed(4)),
      })),
    });
  });

  router.get('/analytics/impact', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const rows = db
      .prepare(
        `
        SELECT
          substr(created_at, 1, 10) AS date,
          predicted_category,
          COUNT(*) AS count
        FROM classifications
        WHERE user_id = ?
        GROUP BY substr(created_at, 1, 10), predicted_category
        ORDER BY date ASC
      `
      )
      .all(userId) as Array<{ date: string; predicted_category: WasteCategoryKey; count: number }>;

    const IMPACT_FACTORS: Record<WasteCategoryKey, { massKg: number; co2Kg: number }> = {
      cardboard: { massKg: 0.18, co2Kg: 0.24 },
      glass: { massKg: 0.32, co2Kg: 0.1 },
      metal: { massKg: 0.04, co2Kg: 0.31 },
      paper: { massKg: 0.08, co2Kg: 0.12 },
      plastic: { massKg: 0.03, co2Kg: 0.08 },
      trash: { massKg: 0, co2Kg: 0 },
    };

    const byDate = new Map<
      string,
      { dailyWasteKg: number; dailyCo2Kg: number; dailyItems: number }
    >();

    for (const row of rows) {
      const factor = IMPACT_FACTORS[row.predicted_category] ?? { massKg: 0, co2Kg: 0 };
      const existing = byDate.get(row.date) ?? {
        dailyWasteKg: 0,
        dailyCo2Kg: 0,
        dailyItems: 0,
      };
      existing.dailyWasteKg += row.count * factor.massKg;
      existing.dailyCo2Kg += row.count * factor.co2Kg;
      if (row.predicted_category !== 'trash') {
        existing.dailyItems += row.count;
      }
      byDate.set(row.date, existing);
    }

    let cumulativeWasteKg = 0;
    let cumulativeCo2Kg = 0;
    let totalDivertedItems = 0;

    const timeline = Array.from(byDate.entries()).map(([date, vals]) => {
      cumulativeWasteKg += vals.dailyWasteKg;
      cumulativeCo2Kg += vals.dailyCo2Kg;
      totalDivertedItems += vals.dailyItems;
      return {
        date,
        daily_waste_diverted_kg: Number(vals.dailyWasteKg.toFixed(2)),
        daily_co2_saved_kg: Number(vals.dailyCo2Kg.toFixed(2)),
        cumulative_waste_diverted_kg: Number(cumulativeWasteKg.toFixed(2)),
        cumulative_co2_saved_kg: Number(cumulativeCo2Kg.toFixed(2)),
        diverted_items: vals.dailyItems,
      };
    });

    res.json({
      total_waste_diverted_kg: Number(cumulativeWasteKg.toFixed(2)),
      total_co2_saved_kg: Number(cumulativeCo2Kg.toFixed(2)),
      diverted_items_count: totalDivertedItems,
      timeline,
    });
  });

  // ---------------------------------------------------------------------------
  // Admin Routes (Strict RBAC)
  // ---------------------------------------------------------------------------
  router.get('/admin/users', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const users = db
      .prepare(
        `
        SELECT
          u.id,
          u.name,
          u.email,
          u.role,
          u.created_at,
          COUNT(c.id) AS classification_count,
          MAX(c.created_at) AS last_activity
        FROM users u
        LEFT JOIN classifications c ON c.user_id = u.id
        GROUP BY u.id
        ORDER BY u.created_at DESC
      `
      )
      .all();
    res.json({ users });
  });

  router.get(
    '/admin/statistics',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const userCount = (
        db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }
      ).cnt;

      const globalStats = db
        .prepare(
          `
          SELECT
            COUNT(*) AS total_classifications,
            AVG(confidence_score) AS avg_confidence,
            SUM(CASE WHEN predicted_category != 'trash' THEN 1 ELSE 0 END) AS recyclable_count
          FROM classifications
        `
        )
        .get() as {
        total_classifications: number;
        avg_confidence: number | null;
        recyclable_count: number | null;
      };

      const categoryRows = db
        .prepare(
          `
          SELECT
            predicted_category AS category,
            COUNT(*) AS count,
            AVG(confidence_score) AS avg_confidence
          FROM classifications
          GROUP BY predicted_category
        `
        )
        .all() as Array<{ category: string; count: number; avg_confidence: number }>;

      const countMap = new Map(categoryRows.map((r) => [r.category, r]));
      const category_distribution = WASTE_CLASSES.map((category) => {
        const hit = countMap.get(category);
        return {
          category,
          count: hit ? hit.count : 0,
          avg_confidence: hit ? Number(hit.avg_confidence.toFixed(4)) : 0,
        };
      });

      const activityRows = db
        .prepare(
          `
          SELECT
            substr(created_at, 1, 10) AS date,
            COUNT(*) AS count,
            AVG(confidence_score) AS avg_confidence
          FROM classifications
          GROUP BY substr(created_at, 1, 10)
          ORDER BY date ASC
          LIMIT 30
        `
        )
        .all() as Array<{ date: string; count: number; avg_confidence: number }>;

      const total = globalStats.total_classifications || 0;
      const recyclable = globalStats.recyclable_count || 0;

      res.json({
        total_users: userCount,
        total_classifications: total,
        avg_confidence: globalStats.avg_confidence
          ? Number(globalStats.avg_confidence.toFixed(4))
          : 0,
        recyclable_rate: total > 0 ? Number((recyclable / total).toFixed(4)) : 0,
        category_distribution,
        daily_activity: activityRows.map((r) => ({
          date: r.date,
          count: r.count,
          avg_confidence: Number(r.avg_confidence.toFixed(4)),
        })),
      });
    }
  );

  router.get(
    '/admin/classifications',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const adminId = req.user!.id;
      const rows = db
        .prepare(
          `
          SELECT
            cl.*,
            u.name AS user_name,
            u.email AS user_email
          FROM classifications cl
          INNER JOIN users u ON u.id = cl.user_id
          ORDER BY cl.created_at DESC, cl.id DESC
          LIMIT 100
        `
        )
        .all() as Array<Record<string, unknown>>;

      const items = rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        user_name: row.user_name,
        user_email: row.user_email,
        original_filename: row.original_filename,
        predicted_category: row.predicted_category,
        confidence_score: row.confidence_score,
        material_notes: row.material_notes,
        recommendation_text: row.recommendation_text,
        image_url: signImageUrl(String(row.image_filename), adminId),
        created_at: row.created_at,
      }));

      res.json({ items });
    }
  );

  router.put(
    '/admin/categories/:category',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const category = String(req.params.category || '').toLowerCase().trim();
      if (!WASTE_CLASSES.includes(category as WasteCategoryKey)) {
        res.status(404).json({ error: `Unknown waste category: ${category}` });
        return;
      }

      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const disposal_method =
        typeof req.body?.disposal_method === 'string' ? req.body.disposal_method.trim() : '';
      const recycling_guidelines =
        typeof req.body?.recycling_guidelines === 'string'
          ? req.body.recycling_guidelines.trim()
          : '';
      const recommendation_text =
        typeof req.body?.recommendation_text === 'string'
          ? req.body.recommendation_text.trim()
          : '';
      const disposal_instructions =
        typeof req.body?.disposal_instructions === 'string'
          ? req.body.disposal_instructions.trim()
          : '';

      if (!description || !disposal_method || !recycling_guidelines || !recommendation_text) {
        res.status(400).json({
          error:
            'Description, disposal method, recycling guidelines, and recommendation text are required.',
        });
        return;
      }

      const existing = db
        .prepare('SELECT id FROM waste_categories WHERE category_name = ?')
        .get(category) as { id: number } | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }

      db.prepare(
        `
        UPDATE waste_categories
        SET description = ?, disposal_method = ?, recycling_guidelines = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
        WHERE id = ?
      `
      ).run(description, disposal_method, recycling_guidelines, existing.id);

      db.prepare(
        `
        UPDATE recommendations
        SET recommendation_text = ?, disposal_instructions = ?
        WHERE category_id = ?
      `
      ).run(
        recommendation_text,
        disposal_instructions || recycling_guidelines,
        existing.id
      );

      const updated = getCategoryWithRecommendation(category);
      res.json({ category: updated });
    }
  );

  return router;
}

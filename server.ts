import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { DEFAULT_WORLD_DATA } from './src/data/defaultSeed.ts';
import type { CalendarEntry, MemoryPhoto, WorldData } from './src/types/world.ts';

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim() || 'navidad2026';
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  crypto.createHash('sha256').update(`npm-secret-${ADMIN_PASSWORD}`).digest('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'world-data.json');

async function ensureDataFile(): Promise<WorldData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<WorldData>;
    return {
      ...DEFAULT_WORLD_DATA,
      ...parsed,
      introSettings: {
        ...DEFAULT_WORLD_DATA.introSettings,
        ...(parsed.introSettings ?? {}),
      },
      finalSurprise: {
        ...DEFAULT_WORLD_DATA.finalSurprise,
        ...(parsed.finalSurprise ?? {}),
      },
      themeSettings: {
        ...DEFAULT_WORLD_DATA.themeSettings,
        ...(parsed.themeSettings ?? {}),
      },
      questions: Array.isArray(parsed.questions) ? parsed.questions : DEFAULT_WORLD_DATA.questions,
      memories: Array.isArray(parsed.memories) ? parsed.memories : DEFAULT_WORLD_DATA.memories,
      importantDates: Array.isArray(parsed.importantDates)
        ? parsed.importantDates
        : DEFAULT_WORLD_DATA.importantDates,
      letters: Array.isArray(parsed.letters) ? parsed.letters : DEFAULT_WORLD_DATA.letters,
      plans: Array.isArray(parsed.plans) ? parsed.plans : DEFAULT_WORLD_DATA.plans,
      surpriseMessages: Array.isArray(parsed.surpriseMessages)
        ? parsed.surpriseMessages
        : DEFAULT_WORLD_DATA.surpriseMessages,
      rouletteOptions: Array.isArray(parsed.rouletteOptions)
        ? parsed.rouletteOptions
        : DEFAULT_WORLD_DATA.rouletteOptions,
      calendarEntries: Array.isArray(parsed.calendarEntries)
        ? parsed.calendarEntries
        : DEFAULT_WORLD_DATA.calendarEntries,
    };
  } catch {
    const initial = structuredClone(DEFAULT_WORLD_DATA);
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

async function writeDataFile(data: WorldData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function createAdminToken(): string {
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: expiresAt })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  try {
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return false;
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', app: 'Nuestro Pequeño Mundo' });
  });

  app.get('/api/world', async (_req: Request, res: Response) => {
    try {
      const data = await ensureDataFile();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'No se pudo cargar la información.' });
    }
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = req.body as { password?: string };
    const candidate = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!candidate || candidate !== ADMIN_PASSWORD) {
      res.status(401).json({ error: 'Contraseña incorrecta.' });
      return;
    }
    res.json({ token: createAdminToken() });
  });

  app.put('/api/admin/world', async (req: Request, res: Response) => {
    const token = extractBearer(req);
    if (!verifyAdminToken(token)) {
      res.status(401).json({ error: 'No autorizado.' });
      return;
    }
    const incoming = req.body as Partial<WorldData>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Datos inválidos.' });
      return;
    }
    try {
      const current = await ensureDataFile();
      const merged: WorldData = {
        ...current,
        ...incoming,
        updatedAt: new Date().toISOString(),
      };
      await writeDataFile(merged);
      res.json({ ok: true, updatedAt: merged.updatedAt });
    } catch {
      res.status(500).json({ error: 'No se pudo guardar el archivo de datos.' });
    }
  });

  app.post('/api/plans/:id/toggle', async (req: Request, res: Response) => {
    const planId = req.params.id;
    try {
      const data = await ensureDataFile();
      let found = false;
      const updatedPlans = data.plans.map((plan) => {
        if (plan.id !== planId) return plan;
        found = true;
        const completed = !plan.completed;
        return {
          ...plan,
          completed,
          completedAt: completed ? new Date().toISOString().slice(0, 10) : undefined,
        };
      });
      if (!found) {
        res.status(404).json({ error: 'Plan no encontrado.' });
        return;
      }
      const updated: WorldData = {
        ...data,
        plans: updatedPlans,
        updatedAt: new Date().toISOString(),
      };
      await writeDataFile(updated);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'No se pudo actualizar el plan.' });
    }
  });

  app.post('/api/memories', async (req: Request, res: Response) => {
    const incoming = req.body as Partial<MemoryPhoto>;
    if (!incoming || typeof incoming.title !== 'string' || typeof incoming.imageUrl !== 'string') {
      res.status(400).json({ error: 'Datos de recuerdo incompletos.' });
      return;
    }
    try {
      const data = await ensureDataFile();
      const mem: MemoryPhoto = {
        id: typeof incoming.id === 'string' && incoming.id.trim() ? incoming.id : `mem-${Date.now().toString(36)}`,
        title: incoming.title.trim().slice(0, 140),
        date: typeof incoming.date === 'string' ? incoming.date.slice(0, 40) : new Date().toISOString().slice(0, 10),
        category:
          incoming.category === 'Invierno' ||
          incoming.category === 'Viajes' ||
          incoming.category === 'Cotidiano' ||
          incoming.category === 'Especial'
            ? incoming.category
            : 'Especial',
        description: typeof incoming.description === 'string' ? incoming.description.slice(0, 1200) : '',
        imageUrl: incoming.imageUrl.slice(0, 450000),
        addedBy: typeof incoming.addedBy === 'string' ? incoming.addedBy.slice(0, 80) : undefined,
      };
      const updated: WorldData = {
        ...data,
        memories: [mem, ...data.memories],
        updatedAt: new Date().toISOString(),
      };
      await writeDataFile(updated);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'No se pudo guardar el recuerdo.' });
    }
  });

  app.put('/api/calendar/:date', async (req: Request, res: Response) => {
    const dateParam = req.params.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      res.status(400).json({ error: 'Fecha inválida.' });
      return;
    }
    const incoming = req.body as Partial<CalendarEntry>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Datos inválidos.' });
      return;
    }
    try {
      const data = await ensureDataFile();
      const entry: CalendarEntry = {
        id: dateParam,
        date: dateParam,
        status: incoming.status === 'no-cita' ? 'no-cita' : 'cita',
        reason: typeof incoming.reason === 'string' ? incoming.reason.slice(0, 800) : '',
        createdByRole: incoming.createdByRole === 'yo' ? 'yo' : 'ella',
        createdByName: typeof incoming.createdByName === 'string' && incoming.createdByName.trim() ? incoming.createdByName.slice(0, 80) : 'Pareja',
        permissionStatus:
          incoming.permissionStatus === 'autorizado' || incoming.permissionStatus === 'no-autorizado'
            ? incoming.permissionStatus
            : 'pendiente',
        permissionNote: typeof incoming.permissionNote === 'string' ? incoming.permissionNote.slice(0, 400) : '',
        permissionBy: typeof incoming.permissionBy === 'string' ? incoming.permissionBy.slice(0, 80) : '',
        updatedAt: new Date().toISOString(),
      };
      const exists = data.calendarEntries.some((c) => c.date === dateParam);
      const calendarEntries = exists
        ? data.calendarEntries.map((c) => (c.date === dateParam ? entry : c))
        : [...data.calendarEntries, entry].sort((a, b) => a.date.localeCompare(b.date));
      await writeDataFile({ ...data, calendarEntries, updatedAt: new Date().toISOString() });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'No se pudo guardar la fecha en el calendario.' });
    }
  });

  app.delete('/api/calendar/:date', async (req: Request, res: Response) => {
    const dateParam = req.params.date;
    try {
      const data = await ensureDataFile();
      const calendarEntries = data.calendarEntries.filter((c) => c.date !== dateParam);
      await writeDataFile({ ...data, calendarEntries, updatedAt: new Date().toISOString() });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'No se pudo eliminar la fecha.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nuestro Pequeño Mundo escuchando en http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});

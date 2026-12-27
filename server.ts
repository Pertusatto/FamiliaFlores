import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local env files if present (does not overwrite existing environment variables)
try {
  process.loadEnvFile?.(path.join(__dirname, '.env.local'));
} catch {
  // Ignore if missing
}
try {
  process.loadEnvFile?.(path.join(__dirname, '.env'));
} catch {
  // Ignore if missing
}

const ALLOWED_MODELS = new Set([
  'gemini-3-flash-preview',
  'gemini-2.5-flash-preview-tts',
]);

// --- STRICT COST CAPS (configurable via env vars) ---
const DAILY_TEXT_LIMIT = Math.max(1, Number(process.env.AI_DAILY_TEXT_LIMIT) || 60);
const DAILY_TTS_LIMIT = Math.max(1, Number(process.env.AI_DAILY_TTS_LIMIT) || 15);
const USER_HOURLY_LIMIT = Math.max(1, Number(process.env.AI_USER_HOURLY_LIMIT) || 15);
const MAX_OUTPUT_TOKENS = Math.min(1500, Math.max(64, Number(process.env.AI_MAX_OUTPUT_TOKENS) || 1000));
const MAX_TEXT_INPUT_CHARS = 14000;
const MAX_TTS_INPUT_CHARS = 2500;
const MAX_CONCURRENT_REQUESTS = 2;
const TEXT_COOLDOWN_MS = 1500;
const TTS_COOLDOWN_MS = 4000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const CACHE_MAX_ENTRIES = 50;

const USAGE_FILE = path.join(__dirname, '.runtime', 'ai-usage.json');

interface DailyUsage {
  day: string;
  textCount: number;
  ttsCount: number;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadUsage(): DailyUsage {
  const today = getTodayKey();
  try {
    if (fs.existsSync(USAGE_FILE)) {
      const raw = fs.readFileSync(USAGE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.day === today) {
        return {
          day: today,
          textCount: Number(parsed.textCount) || 0,
          ttsCount: Number(parsed.ttsCount) || 0,
        };
      }
    }
  } catch {
    // Fallback to fresh counter if unreadable
  }
  return { day: today, textCount: 0, ttsCount: 0 };
}

function saveUsage(usage: DailyUsage): void {
  try {
    fs.mkdirSync(path.dirname(USAGE_FILE), { recursive: true });
    fs.writeFileSync(USAGE_FILE, JSON.stringify(usage), 'utf8');
  } catch {
    // Ignore read-only filesystem errors; in-memory counters still enforce caps
  }
}

let dailyUsage: DailyUsage = loadUsage();
const ipRequestLog = new Map<string, number[]>();
const ipLastCall = new Map<string, { text: number; tts: number }>();
const responseCache = new Map<string, { expiresAt: number; payload: { text: string; audioBase64: string | null } }>();
let activeRequests = 0;

function ensureTodayUsage(): DailyUsage {
  const today = getTodayKey();
  if (dailyUsage.day !== today) {
    dailyUsage = { day: today, textCount: 0, ttsCount: 0 };
    saveUsage(dailyUsage);
  }
  return dailyUsage;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function extractTextLength(contents: unknown, config: unknown): number {
  let len = 0;
  if (typeof contents === 'string') {
    len += contents.length;
  } else if (contents !== undefined) {
    try {
      len += JSON.stringify(contents).length;
    } catch {
      len += MAX_TEXT_INPUT_CHARS + 1;
    }
  }
  if (config && typeof config === 'object' && 'systemInstruction' in config) {
    const sys = (config as { systemInstruction?: unknown }).systemInstruction;
    if (typeof sys === 'string') len += sys.length;
  }
  return len;
}

function pruneCache(): void {
  const now = Date.now();
  for (const [k, v] of responseCache.entries()) {
    if (v.expiresAt <= now) responseCache.delete(k);
  }
  while (responseCache.size > CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (!oldestKey) break;
    responseCache.delete(oldestKey);
  }
}

function getCliArg(name: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === `--${name}` && i + 1 < args.length) return args[i + 1];
    if (arg.startsWith(`--${name}=`)) return arg.slice(name.length + 3);
  }
  return undefined;
}

async function startServer() {
  const app = express();
  const cliPort = Number(getCliArg('port'));
  const PORT = Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : Number(process.env.PORT) || 3000;
  const HOST = getCliArg('host') || process.env.HOST || '0.0.0.0';
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Lightweight quota endpoint so the UI can show remaining daily usage (no secrets)
  app.get('/api/gemini/usage', (_req, res) => {
    const usage = ensureTodayUsage();
    res.json({
      day: usage.day,
      textUsed: usage.textCount,
      textLimit: DAILY_TEXT_LIMIT,
      textRemaining: Math.max(0, DAILY_TEXT_LIMIT - usage.textCount),
      ttsUsed: usage.ttsCount,
      ttsLimit: DAILY_TTS_LIMIT,
      ttsRemaining: Math.max(0, DAILY_TTS_LIMIT - usage.ttsCount),
      userHourlyLimit: USER_HOURLY_LIMIT,
    });
  });

  app.post('/api/gemini/generate', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'API Key no configurada en el servidor.' });
      return;
    }

    const { model, contents, config } = req.body ?? {};
    const selectedModel = typeof model === 'string' && ALLOWED_MODELS.has(model)
      ? model
      : 'gemini-3-flash-preview';
    const isTts = selectedModel === 'gemini-2.5-flash-preview-tts';

    if (!contents) {
      res.status(400).json({ error: 'Falta el contenido de la solicitud.' });
      return;
    }

    // 1. Input size cap
    const inputLen = extractTextLength(contents, config);
    const maxAllowed = isTts ? MAX_TTS_INPUT_CHARS : MAX_TEXT_INPUT_CHARS;
    if (inputLen > maxAllowed) {
      res.status(413).json({
        error: `La solicitud es demasiado larga (${inputLen} caracteres, máximo ${maxAllowed}) para mantener los costes controlados.`,
      });
      return;
    }

    // 2. Cache identical requests to avoid duplicate billing
    const cacheKey = crypto
      .createHash('sha256')
      .update(JSON.stringify({ selectedModel, contents, config: config ?? null }))
      .digest('hex');
    pruneCache();
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ...cached.payload, cached: true });
      return;
    }

    // 3. Global daily quota cap
    const usage = ensureTodayUsage();
    if (isTts && usage.ttsCount >= DAILY_TTS_LIMIT) {
      res.status(429).json({
        error: `Se ha alcanzado el límite diario de episodios de radio (${DAILY_TTS_LIMIT}/día) para proteger el presupuesto. Vuelve mañana.`,
      });
      return;
    }
    if (!isTts && usage.textCount >= DAILY_TEXT_LIMIT) {
      res.status(429).json({
        error: `Se ha alcanzado el límite diario de consultas de IA (${DAILY_TEXT_LIMIT}/día) para proteger el presupuesto. Vuelve mañana.`,
      });
      return;
    }

    // 4. Per-IP sliding hourly rate limit & cooldown
    const ip = getClientIp(req);
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const recent = (ipRequestLog.get(ip) ?? []).filter((ts) => ts > oneHourAgo);
    if (recent.length >= USER_HOURLY_LIMIT) {
      res.status(429).json({
        error: `Has alcanzado tu límite de ${USER_HOURLY_LIMIT} solicitudes de IA por hora. Espera un poco antes de continuar.`,
      });
      return;
    }
    const last = ipLastCall.get(ip) ?? { text: 0, tts: 0 };
    const cooldown = isTts ? TTS_COOLDOWN_MS : TEXT_COOLDOWN_MS;
    const lastTime = isTts ? last.tts : last.text;
    if (now - lastTime < cooldown) {
      res.status(429).json({
        error: 'Espera unos segundos antes de enviar otra solicitud de IA.',
      });
      return;
    }

    // 5. Global concurrency cap
    if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
      res.status(429).json({
        error: 'El servicio de IA está atendiendo otras solicitudes. Inténtalo de nuevo en unos segundos.',
      });
      return;
    }

    // Build safe config with enforced maxOutputTokens for text calls
    const safeConfig: Record<string, unknown> = config && typeof config === 'object' ? { ...config } : {};
    if (!isTts) {
      const requestedMax = Number(safeConfig.maxOutputTokens);
      safeConfig.maxOutputTokens = Number.isFinite(requestedMax) && requestedMax > 0
        ? Math.min(requestedMax, MAX_OUTPUT_TOKENS)
        : MAX_OUTPUT_TOKENS;
    }

    // Reserve quota slots before calling upstream to prevent race bursts
    activeRequests += 1;
    if (isTts) {
      usage.ttsCount += 1;
      last.tts = now;
    } else {
      usage.textCount += 1;
      last.text = now;
    }
    saveUsage(usage);
    recent.push(now);
    ipRequestLog.set(ip, recent);
    ipLastCall.set(ip, last);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        ...(Object.keys(safeConfig).length > 0 ? { config: safeConfig } : {}),
      });

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null;
      const payload = {
        text: response.text ?? '',
        audioBase64,
      };
      responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
      pruneCache();

      res.json(payload);
    } catch (err: any) {
      console.error('Gemini proxy error:', err);
      // Refund daily quota if upstream rejected before billing (e.g. invalid key / bad request)
      const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600
        ? err.status
        : 500;
      if (status === 400 || status === 401 || status === 403) {
        if (isTts && usage.ttsCount > 0) usage.ttsCount -= 1;
        if (!isTts && usage.textCount > 0) usage.textCount -= 1;
        saveUsage(usage);
      }
      res.status(status).json({
        error: err?.message || 'Error al comunicarse con el servicio de IA.',
      });
    } finally {
      activeRequests = Math.max(0, activeRequests - 1);
    }
  });

  if (!isProd) {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
export class ErrorOverlay {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export function removeStyle() {}
export function updateStyle() {}
`);
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Familia Flores Portal listening on http://${HOST}:${PORT}`);
  });
  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

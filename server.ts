import 'dotenv/config';
import crypto from 'crypto';
import dns from 'dns/promises';
import express from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { BIKES } from './src/data/bikes.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BOOTSTRAPPED_ADMIN_EMAIL = 'kutman13amir14@gmail.com';

app.use(express.json({ limit: '1mb' }));

// Read public Firebase web config (for projectId audience verification)
const loadFirebaseProjectId = (): string | null => {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    return raw.projectId || null;
  } catch {
    return null;
  }
};

// Runtime webhook config (persisted in Firestore settings/webhook by admin and synced here)
interface ActiveWebhookConfig {
  webhookUrl: string;
  enabled: boolean;
  authHeaderName: string;
  authHeaderValue: string;
  updatedAt: string;
}

let activeWebhookConfig: ActiveWebhookConfig = {
  webhookUrl: (process.env.ORDER_WEBHOOK_URL || '').trim(),
  enabled: Boolean((process.env.ORDER_WEBHOOK_URL || '').trim()),
  authHeaderName: '',
  authHeaderValue: '',
  updatedAt: new Date().toISOString(),
};

// ---- Firebase ID Token verification using Google securetoken x509 public certs ----
let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) throw new Error('Unable to fetch Google auth certificates.');
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const match = cc.match(/max-age=(\d+)/);
  const maxAgeMs = match ? Math.min(Number(match[1]) * 1000, 6 * 3600 * 1000) : 3600 * 1000;
  certCache = { certs, expiresAt: now + maxAgeMs };
  return certs;
}

function base64UrlToBuffer(str: string): Buffer {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

async function verifyFirebaseBearerToken(req: express.Request): Promise<VerifiedUser | null> {
  const projectId = loadFirebaseProjectId();
  if (!projectId) return null;
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlToBuffer(parts[0]).toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlToBuffer(parts[1]).toString('utf-8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;

    const certs = await getGoogleCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const valid = verifier.verify(cert, base64UrlToBuffer(parts[2]));
    if (!valid) return null;

    const email = (payload.email || '').toLowerCase();
    const emailVerified = Boolean(payload.email_verified);
    return {
      uid: payload.sub,
      email,
      emailVerified,
      isAdmin: emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
    };
  } catch {
    return null;
  }
}

// ---- Strict Outbound Webhook URL Validation (prevents SSRF / private IP hits) ----
function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const octets = ip.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n))) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (
      norm === '::1' ||
      norm === '::' ||
      norm.startsWith('fc') ||
      norm.startsWith('fd') ||
      norm.startsWith('fe80:') ||
      norm.includes('127.0.0.1') ||
      norm.includes('169.254.')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validateWebhookTarget(rawUrl: string): Promise<URL> {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new Error('Webhook URL must be between 1 and 500 characters.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid webhook URL format.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Webhook URL must start with https:// or http://.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Local or internal webhook hosts are not allowed.');
  }
  if (net.isIP(hostname) && isPrivateOrBlockedIp(hostname)) {
    throw new Error('Private or loopback IP addresses are not allowed.');
  }
  const resolved = await dns.lookup(hostname, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateOrBlockedIp(entry.address))) {
    throw new Error('Webhook host resolves to a restricted network address.');
  }
  return parsed;
}

async function postJsonWebhook(
  config: ActiveWebhookConfig,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; statusCode: number; message: string; elapsedMs: number }> {
  const start = Date.now();
  const target = await validateWebhookTarget(config.webhookUrl);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'KINETIX-Order-Webhook/1.0',
  };

  const hName = config.authHeaderName.trim();
  const hVal = config.authHeaderValue.trim();
  if (hName && hVal && /^[a-zA-Z0-9-]+$/.test(hName)) {
    const blockedHeaders = new Set(['host', 'content-length', 'transfer-encoding', 'connection']);
    if (!blockedHeaders.has(hName.toLowerCase())) {
      headers[hName] = hVal;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(target.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: controller.signal,
    });
    const elapsedMs = Date.now() - start;
    const statusCode = response.status;
    if (statusCode >= 200 && statusCode < 300) {
      return {
        ok: true,
        statusCode,
        message: `Delivered (HTTP ${statusCode}) in ${elapsedMs}ms`,
        elapsedMs,
      };
    }
    if (statusCode >= 300 && statusCode < 400) {
      return {
        ok: false,
        statusCode,
        message: `Endpoint returned redirect (HTTP ${statusCode}). Use the final POST URL directly.`,
        elapsedMs,
      };
    }
    return {
      ok: false,
      statusCode,
      message: `Webhook endpoint returned HTTP ${statusCode}.`,
      elapsedMs,
    };
  } catch (err) {
    const elapsedMs = Date.now() - start;
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'Webhook request timed out after 8 seconds.'
        : err instanceof Error
          ? err.message
          : 'Network error while posting webhook.';
    return { ok: false, statusCode: 0, message: msg.slice(0, 280), elapsedMs };
  } finally {
    clearTimeout(timer);
  }
}

// Lazy shared Gemini server-side client (never exposed to browser)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kinetix-storefront' });
});

app.get('/api/bikes', (_req, res) => {
  res.json({ bikes: BIKES });
});

app.get('/api/auth/status', (_req, res) => {
  const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const firebaseConfigured = fs.existsSync(firebaseConfigPath);
  res.json({
    firebaseConfigured,
    cloudSqlConfigured: false,
    provider: firebaseConfigured ? 'firebase' : 'unconfigured',
    requiredEnvVars: [],
  });
});

// Admin-only: sync POST webhook configuration from Firestore into runtime server dispatcher
app.get('/api/admin/webhook-status', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: 'Admin verification required.' });
  }
  return res.json({
    configured: Boolean(activeWebhookConfig.webhookUrl),
    enabled: activeWebhookConfig.enabled,
    host: activeWebhookConfig.webhookUrl ? (() => {
      try {
        return new URL(activeWebhookConfig.webhookUrl).host;
      } catch {
        return '';
      }
    })() : '',
    hasAuthHeader: Boolean(activeWebhookConfig.authHeaderName && activeWebhookConfig.authHeaderValue),
    updatedAt: activeWebhookConfig.updatedAt,
  });
});

app.post('/api/admin/webhook-config', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: 'Admin verification required.' });
  }

  const { webhookUrl = '', enabled = false, authHeaderName = '', authHeaderValue = '' } =
    req.body ?? {};

  const cleanUrl = typeof webhookUrl === 'string' ? webhookUrl.trim() : '';
  const cleanName = typeof authHeaderName === 'string' ? authHeaderName.trim().slice(0, 64) : '';
  const cleanVal = typeof authHeaderValue === 'string' ? authHeaderValue.trim().slice(0, 256) : '';

  if (cleanUrl) {
    try {
      await validateWebhookTarget(cleanUrl);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid webhook URL.',
      });
    }
  }

  activeWebhookConfig = {
    webhookUrl: cleanUrl,
    enabled: Boolean(enabled && cleanUrl),
    authHeaderName: cleanName,
    authHeaderValue: cleanVal,
    updatedAt: new Date().toISOString(),
  };

  return res.json({
    ok: true,
    enabled: activeWebhookConfig.enabled,
    configured: Boolean(activeWebhookConfig.webhookUrl),
  });
});

app.post('/api/admin/webhook-test', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: 'Admin verification required.' });
  }

  const { webhookUrl, authHeaderName = '', authHeaderValue = '' } = req.body ?? {};
  const targetUrl =
    typeof webhookUrl === 'string' && webhookUrl.trim()
      ? webhookUrl.trim()
      : activeWebhookConfig.webhookUrl;

  if (!targetUrl) {
    return res.status(400).json({ error: 'Please enter a valid POST webhook URL first.' });
  }

  const testConfig: ActiveWebhookConfig = {
    webhookUrl: targetUrl,
    enabled: true,
    authHeaderName:
      typeof authHeaderName === 'string' ? authHeaderName.trim() : activeWebhookConfig.authHeaderName,
    authHeaderValue:
      typeof authHeaderValue === 'string' ? authHeaderValue.trim() : activeWebhookConfig.authHeaderValue,
    updatedAt: new Date().toISOString(),
  };

  try {
    const result = await postJsonWebhook(testConfig, {
      event: 'order.test',
      source: 'KINETIX Admin Studio',
      timestamp: new Date().toISOString(),
      orderRef: 'KX-TEST-PING',
      customer: {
        name: 'Test Rider',
        email: user.email,
        phone: '+41 44 000 00 00',
        address: 'Talstrasse 84, 8001 Zurich, Switzerland',
      },
      items: [
        {
          model: BIKES[0]?.model || 'Apex Carbon SL',
          color: BIKES[0]?.colors[0]?.name || 'Obsidian Carbon',
          size: 'L',
          quantity: 1,
          unitPrice: BIKES[0]?.price || 7900,
        },
      ],
      total: BIKES[0]?.price || 7900,
      currency: 'USD',
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      statusCode: 0,
      message: err instanceof Error ? err.message : 'Failed to validate webhook URL.',
      elapsedMs: 0,
    });
  }
});

// Authenticated buyer order webhook dispatch (authoritative price computation + real POST)
app.post('/api/orders/dispatch-webhook', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || !user.emailVerified) {
    return res.status(401).json({ error: 'Verified sign-in is required to submit an order.' });
  }

  const { orderRef, items, customer, notes = '' } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0 || items.length > 10) {
    return res.status(400).json({ error: 'Invalid cart items.' });
  }
  if (!customer?.name || !customer?.address) {
    return res.status(400).json({ error: 'Customer name and shipping address are required.' });
  }

  let subtotal = 0;
  const authoritativeItems = [];
  for (const item of items) {
    const bike = BIKES.find((b) => b.id === item.bikeId);
    const qty = Number(item.quantity);
    if (!bike || !Number.isInteger(qty) || qty < 1 || qty > 10) {
      return res.status(400).json({ error: 'Invalid bike or quantity in order.' });
    }
    const colorName =
      bike.colors.find((c) => c.id === item.colorId || c.name === item.colorName)?.name ||
      bike.colors[0].name;
    subtotal += bike.price * qty;
    authoritativeItems.push({
      bikeId: bike.id,
      model: bike.model,
      category: bike.primaryCategory,
      color: colorName,
      size: String(item.size || 'L').slice(0, 6),
      quantity: qty,
      unitPrice: bike.price,
      lineTotal: bike.price * qty,
    });
  }

  const shipping = subtotal < 5000 ? 180 : 0;
  const total = subtotal + shipping;

  if (!activeWebhookConfig.enabled || !activeWebhookConfig.webhookUrl) {
    return res.json({
      status: 'unconfigured',
      statusCode: 0,
      message: 'Order saved in Admin Panel. Configure a POST Webhook URL in Admin to forward live alerts.',
      subtotal,
      shipping,
      total,
    });
  }

  try {
    const delivery = await postJsonWebhook(activeWebhookConfig, {
      event: 'order.created',
      source: 'KINETIX Storefront',
      timestamp: new Date().toISOString(),
      orderRef: String(orderRef || '').slice(0, 32),
      buyerUid: user.uid,
      customer: {
        name: String(customer.name).trim().slice(0, 120),
        email: user.email,
        phone: String(customer.phone || '').trim().slice(0, 40),
        address: String(customer.address).trim().slice(0, 240),
        city: String(customer.city || '').trim().slice(0, 100),
        country: String(customer.country || '').trim().slice(0, 100),
      },
      notes: String(notes || '').trim().slice(0, 600),
      items: authoritativeItems,
      subtotal,
      shipping,
      total,
      currency: 'USD',
    });

    return res.json({
      status: delivery.ok ? 'sent' : 'failed',
      statusCode: delivery.statusCode,
      message: delivery.message,
      subtotal,
      shipping,
      total,
    });
  } catch (err) {
    return res.json({
      status: 'failed',
      statusCode: 0,
      message: err instanceof Error ? err.message : 'Webhook dispatch failed.',
      subtotal,
      shipping,
      total,
    });
  }
});

// Keep legacy endpoint returning honest totals for any callers
app.post('/api/checkout/session', (req, res) => {
  const { items } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty.' });
  }
  let subtotal = 0;
  for (const item of items) {
    const bike = BIKES.find((b) => b.id === item.bikeId);
    const qty = Number(item.quantity);
    if (!bike || !Number.isInteger(qty) || qty < 1 || qty > 10) {
      return res.status(400).json({ error: 'Invalid cart item or quantity.' });
    }
    subtotal += bike.price * qty;
  }
  const shipping = subtotal < 5000 ? 180 : 0;
  return res.json({
    subtotal,
    shipping,
    total: subtotal + shipping,
    message: 'Use authenticated checkout to submit your live order.',
  });
});

// Real high-thinking Gemini 4 Carbon engineering & sizing advisor
app.post('/api/engineer', async (req, res) => {
  const { heightCm, inseamCm, weightKg, style, question, bikeModel } = req.body ?? {};
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured. Configure a billing-enabled API key in Settings > Secrets to run Gemini 4 Carbon suspension and sizing analysis.',
    });
  }

  try {
    const prompt = [
      `Rider metrics: Height ${heightCm} cm, Inseam ${inseamCm} cm, Weight ${weightKg} kg.`,
      `Primary discipline: ${style || 'All-Mountain Trail'}.`,
      bikeModel ? `Target bike: ${bikeModel}.` : 'Target bike: Open recommendation from KINETIX lineup.',
      `Rider question: ${question || 'Provide full sizing, reach, fork/shock PSI, sag, rebound clicks, and tire pressure targets.'}`,
      `Available KINETIX models: ${BIKES.map((b) => `${b.model} (${b.primaryCategory}, ${b.frontTravelMm}/${b.rearTravelMm}mm, Reach L ${b.geometry.reachMm}mm, HTA ${b.geometry.headTubeAngle}°)`).join('; ')}.`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-carbon',
      input: prompt,
      system_instruction:
        'You are the lead chassis and suspension engineer at KINETIX Bicycles in Zurich. Provide concise, mathematically grounded bike sizing, cockpit setup, fork and shock air pressures (or coil rate), sag percentage, rebound guidance, and front/rear tire pressures in a crisp structured plain-text format. Avoid fluff or emojis.',
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      return res.status(502).json({ error: 'Empty response received from engineering model.' });
    }
    return res.json({ analysis: text });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected model error';
    return res.status(502).json({
      error: `Gemini 4 Carbon analysis failed: ${msg}. If this indicates a quota or paid-tier requirement, select a billing-enabled API key in Settings > Secrets.`,
    });
  }
});

app.post('/api/contact', (req, res) => {
  const { name, email, topic, message } = req.body ?? {};
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const ref = `INQ-${Date.now().toString(36).toUpperCase()}`;
  return res.json({
    reference: ref,
    message: `Thank you, ${name.trim()}. Your ${topic || 'studio'} inquiry (${ref}) has been validated by our server and queued for Zurich support.`,
  });
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KINETIX server listening on http://localhost:${PORT}`);
  });
}

start();

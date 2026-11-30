import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Express, NextFunction, Request, Response, Router } from 'express';
import {
  buildNewUser,
  createSessionToken,
  hashPassword,
  readVault,
  toPublicProfile,
  verifyPassword,
  verifySessionToken,
  writeVault,
} from './cryptoVault.ts';
import type { LanguageCode, PrototypeTransaction, TrustedContact } from './types.ts';

dotenv.config();

const SESSION_COOKIE_NAME = 'swara_session';
const ALLOWED_LANGUAGES: readonly LanguageCode[] = ['en', 'kn', 'hi', 'ta', 'te', 'ml', 'mr', 'bn'];

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      out[key] = val;
    }
  }
  return out;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME];
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const userId = verifySessionToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.userId = userId;
  next();
}

function cookieOptionsForRequest(req: Request) {
  const proto = req.headers['x-forwarded-proto'];
  const isHttps =
    req.secure || (typeof proto === 'string' && proto.split(',')[0].trim() === 'https');
  return {
    httpOnly: true,
    sameSite: (isHttps ? 'none' : 'lax') as 'none' | 'lax',
    secure: isHttps,
    path: '/',
  };
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...cookieOptionsForRequest(req),
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });
}

function rejectSensitiveFields(body: Record<string, unknown>): string | null {
  const forbiddenKeys = ['upiPin', 'pin', 'otp', 'cvv', 'mpin', 'voiceTranscript', 'audioData'];
  for (const key of forbiddenKeys) {
    if (key in body && body[key] !== undefined && body[key] !== '') {
      return `For your safety, SwaraUPI never accepts or stores sensitive fields like ${key}.`;
    }
  }
  return null;
}

export function createCorsMiddleware() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  };
}

export function createApiRouter(): Router {
  const router = express.Router();
  router.use(createCorsMiddleware());
  router.use(express.json({ limit: '256kb' }));

  // Ensure encrypted vault exists when router initializes
  readVault();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'swara-upi-backend',
      encryption: 'aes-256-gcm',
      sensitiveCredentialsStored: false,
      voiceTranscriptsStored: false,
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/auth/signup', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const blocked = rejectSensitiveFields(body);
    if (blocked) {
      res.status(400).json({ error: blocked });
      return;
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const phoneLast4 = typeof body.phoneLast4 === 'string' ? body.phoneLast4.trim() : '3092';
    const rawLang = String(body.language) as LanguageCode;
    const language: LanguageCode = ALLOWED_LANGUAGES.includes(rawLang) ? rawLang : 'en';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 letters).' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Please choose a password with at least 6 characters.' });
      return;
    }

    const vault = readVault();
    if (vault.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const newUser = buildNewUser({ fullName, email, password, phoneLast4, language });
    vault.users.push(newUser);
    writeVault(vault);

    const token = createSessionToken(newUser.id);
    setSessionCookie(req, res, token);
    res.status(201).json({ token, user: toPublicProfile(newUser) });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Please enter both your email and password.' });
      return;
    }

    const vault = readVault();
    const user = vault.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Email or password did not match. Please try again.' });
      return;
    }

    const token = createSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ token, user: toPublicProfile(user) });
  });

  router.post('/auth/demo', (req: Request, res: Response) => {
    const vault = readVault();
    let demoUser = vault.users.find((u) => u.id === 'user-demo-elder');
    if (!demoUser) {
      const { salt, hash } = hashPassword('Swara@2026');
      demoUser = buildNewUser({
        fullName: 'Mahantesh Rao',
        email: 'mahantesh.rao@example.in',
        password: 'Swara@2026',
        phoneLast4: '4821',
        language: 'en',
      });
      demoUser.id = 'user-demo-elder';
      demoUser.passwordSalt = salt;
      demoUser.passwordHash = hash;
      demoUser.balance = 24500;
      vault.users.push(demoUser);
      writeVault(vault);
    }

    const token = createSessionToken(demoUser.id);
    setSessionCookie(req, res, token);
    res.json({ token, user: toPublicProfile(demoUser) });
  });

  router.post('/auth/logout', (req: Request, res: Response) => {
    res.clearCookie(SESSION_COOKIE_NAME, cookieOptionsForRequest(req));
    res.json({ ok: true });
  });

  router.get('/auth/session', (req: Request, res: Response) => {
    const token = extractToken(req);
    const userId = verifySessionToken(token);
    if (!userId) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const vault = readVault();
    const user = vault.users.find((u) => u.id === userId);
    if (!user) {
      res.clearCookie(SESSION_COOKIE_NAME, cookieOptionsForRequest(req));
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: toPublicProfile(user) });
  });

  router.get('/account/summary', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toPublicProfile(user) });
  });

  router.patch('/account/preferences', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    if (typeof body.language === 'string' && ALLOWED_LANGUAGES.includes(body.language as LanguageCode)) {
      user.preferences.language = body.language as LanguageCode;
    }
    if (typeof body.textSize === 'string' && ['standard', 'large', 'xlarge'].includes(body.textSize)) {
      user.preferences.textSize = body.textSize as 'standard' | 'large' | 'xlarge';
    }
    if (typeof body.speechSpeed === 'string' && ['slow', 'normal'].includes(body.speechSpeed)) {
      user.preferences.speechSpeed = body.speechSpeed as 'slow' | 'normal';
    }
    if (typeof body.autoSpeak === 'boolean') {
      user.preferences.autoSpeak = body.autoSpeak;
    }
    if (typeof body.micConsentGranted === 'boolean') {
      user.preferences.micConsentGranted = body.micConsentGranted;
    }

    writeVault(vault);
    res.json({ user: toPublicProfile(user) });
  });

  router.post('/contacts', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const relation = typeof body.relation === 'string' ? body.relation.trim() : 'Family';
    const upiId = typeof body.upiId === 'string' ? body.upiId.trim().toLowerCase() : '';
    const phoneLast4 = typeof body.phoneLast4 === 'string' ? body.phoneLast4.replace(/\D/g, '').slice(-4) : '0000';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter the recipient name.' });
      return;
    }
    if (!upiId.includes('@') || upiId.length < 5) {
      res.status(400).json({ error: 'Please enter a valid UPI ID (example: name@okbank).' });
      return;
    }

    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const newContact: TrustedContact = {
      id: `c-${crypto.randomUUID().slice(0, 8)}`,
      name,
      relation: relation || 'Trusted Contact',
      upiId,
      phoneLast4: phoneLast4 || '0000',
      aliases: [name.toLowerCase(), relation.toLowerCase()].filter(Boolean),
    };

    user.contacts.unshift(newContact);
    writeVault(vault);
    res.status(201).json({ contact: newContact, user: toPublicProfile(user) });
  });

  router.delete('/contacts/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const contactId = req.params.id;
    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.contacts = user.contacts.filter((c) => c.id !== contactId);
    writeVault(vault);
    res.json({ user: toPublicProfile(user) });
  });

  router.post('/transactions/simulate', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const blocked = rejectSensitiveFields(body);
    if (blocked) {
      res.status(400).json({ error: blocked });
      return;
    }

    const recipientName = typeof body.recipientName === 'string' ? body.recipientName.trim() : '';
    const recipientUpiId = typeof body.recipientUpiId === 'string' ? body.recipientUpiId.trim() : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 80) : 'Guided UPI practice payment';
    const type = body.type === 'bill' ? 'bill' : 'sent';
    const amount = Number(body.amount);

    if (!recipientName || !recipientUpiId) {
      res.status(400).json({ error: 'Recipient details are required.' });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      res.status(400).json({ error: 'Please enter a valid amount between ₹1 and ₹1,00,000.' });
      return;
    }

    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    if (amount > user.balance) {
      res.status(400).json({
        error: `Insufficient prototype balance. Available balance is ₹${user.balance.toLocaleString('en-IN')}.`,
      });
      return;
    }

    user.balance = Math.round((user.balance - amount) * 100) / 100;
    const tx: PrototypeTransaction = {
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      referenceId: `SWARA-${Math.floor(100000 + Math.random() * 900000)}`,
      type,
      recipientName,
      recipientUpiId,
      amount,
      note: note || 'Voice-guided prototype transfer',
      status: 'Completed',
      createdAt: new Date().toISOString(),
    };
    user.transactions.unshift(tx);
    writeVault(vault);

    res.status(201).json({ transaction: tx, user: toPublicProfile(user) });
  });

  router.post('/account/add-demo-funds', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const vault = readVault();
    const user = vault.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const addedAmount = 5000;
    user.balance = Math.round((user.balance + addedAmount) * 100) / 100;
    const tx: PrototypeTransaction = {
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      referenceId: `SWARA-${Math.floor(100000 + Math.random() * 900000)}`,
      type: 'added',
      recipientName: 'Demo Prototype Wallet',
      recipientUpiId: 'practice@swara',
      amount: addedAmount,
      note: 'Added ₹5,000 practice funds',
      status: 'Completed',
      createdAt: new Date().toISOString(),
    };
    user.transactions.unshift(tx);
    writeVault(vault);
    res.json({ transaction: tx, user: toPublicProfile(user) });
  });

  return router;
}

export function createApiServer(): Express {
  const app = express();
  app.use('/api', createApiRouter());
  return app;
}

function isRunningDirectly(): boolean {
  const currentFile = path.resolve(fileURLToPath(import.meta.url));
  const invokedFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
  return currentFile === invokedFile;
}

if (isRunningDirectly()) {
  const apiPort = Number(process.env.API_PORT || 3001);
  const app = createApiServer();
  app.listen(apiPort, '0.0.0.0', () => {
    console.log(`SwaraUPI standalone backend API listening on http://localhost:${apiPort}/api`);
  });
}

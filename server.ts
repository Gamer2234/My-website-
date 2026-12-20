import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { CANONICAL_RANKS, DEFAULT_SERVER_CONFIG } from './src/data/ranks.ts';
import type {
  AdminAuditLog,
  MinecraftEdition,
  OrderStatus,
  RankItem,
  RankOrder,
  ServerConfig,
  ThemeAccent,
  ThreeDQuality,
} from './src/types/store.ts';

interface StoredUser {
  uid: string;
  email: string;
  displayName: string;
  passwordHash: string;
  passwordSalt: string;
  authProvider: 'password' | 'google';
  minecraftIgn: string;
  minecraftEdition: MinecraftEdition;
  discordUsername: string;
  themeAccent: ThemeAccent;
  reducedMotion: boolean;
  threeDQuality: ThreeDQuality;
  createdAt: string;
  updatedAt: string;
}

interface AdminCredential {
  hash: string;
  salt: string;
  claimedByUid: string;
  claimedByEmail: string;
  claimedAt: string;
}

interface StoreDatabase {
  users: StoredUser[];
  ranks: RankItem[];
  serverConfig: ServerConfig;
  orders: RankOrder[];
  auditLogs: AdminAuditLog[];
  adminCredential: AdminCredential | null;
}

interface SessionPayload {
  uid: string;
  email: string;
  adminVerified: boolean;
  exp: number;
}

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'apex-store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_THEMES: ThemeAccent[] = [
  'amber',
  'crimson',
  'emerald',
  'cobalt',
  'violet',
  'obsidian',
];
const VALID_QUALITIES: ThreeDQuality[] = ['high', 'balanced', 'off'];
const VALID_EDITIONS: MinecraftEdition[] = ['Java', 'Bedrock'];

function readFirebaseApiKey(): string {
  try {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      'utf8',
    );
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
  } catch {
    return '';
  }
}

function loadDatabase(): StoreDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: StoreDatabase = {
      users: [],
      ranks: CANONICAL_RANKS,
      serverConfig: DEFAULT_SERVER_CONFIG,
      orders: [],
      auditLogs: [],
      adminCredential: null,
    };
    saveDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      ranks:
        Array.isArray(parsed.ranks) && parsed.ranks.length > 0
          ? parsed.ranks
          : CANONICAL_RANKS,
      serverConfig: parsed.serverConfig
        ? { ...DEFAULT_SERVER_CONFIG, ...parsed.serverConfig }
        : DEFAULT_SERVER_CONFIG,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    return {
      users: [],
      ranks: CANONICAL_RANKS,
      serverConfig: DEFAULT_SERVER_CONFIG,
      orders: [],
      auditLogs: [],
      adminCredential: null,
    };
  }
}

function saveDatabase(db: StoreDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `apex-store.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_FILE);
}

let dbState = loadDatabase();

function hashSecret(secret: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifySecret(secret: string, expectedHashHex: string, saltHex: string): boolean {
  try {
    const derived = crypto.scryptSync(secret, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signSession(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as SessionPayload;
    if (!payload.uid || typeof payload.email !== 'string' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser) {
  return {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    authProvider: u.authProvider,
    minecraftIgn: u.minecraftIgn,
    minecraftEdition: u.minecraftEdition,
    discordUsername: u.discordUsername,
    themeAccent: u.themeAccent,
    reducedMotion: u.reducedMotion,
    threeDQuality: u.threeDQuality,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.session?.adminVerified) {
      res.status(403).json({ error: 'Administrator authorization required.' });
      return;
    }
    next();
  });
}

function appendAuditLog(
  actorUid: string,
  actorEmail: string,
  action: string,
  targetId: string,
  summary: string,
): void {
  const entry: AdminAuditLog = {
    logId: `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    actorUid,
    actorEmail,
    action: action.slice(0, 80),
    targetId: targetId.slice(0, 80),
    summary: summary.slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  dbState.auditLogs.unshift(entry);
  if (dbState.auditLogs.length > 500) {
    dbState.auditLogs = dbState.auditLogs.slice(0, 500);
  }
  saveDatabase(dbState);
}

function getActorLabel(session: SessionPayload): string {
  if (session.email) return session.email;
  const user = dbState.users.find((u) => u.uid === session.uid);
  return user?.minecraftIgn || session.uid;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isValidMinecraftUsername(ign: string): boolean {
  return /^[a-zA-Z0-9_.-](?:[a-zA-Z0-9_.\- ]{0,22}[a-zA-Z0-9_.-])?$/.test(ign);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Store Catalog
  app.get('/api/store', (_req, res) => {
    res.json({
      ranks: [...dbState.ranks].sort((a, b) => a.order - b.order),
      serverConfig: dbState.serverConfig,
    });
  });

  // Register new account (Minecraft Username + Password, optional Email)
  app.post('/api/auth/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const minecraftIgn =
      typeof body.minecraftIgn === 'string' ? body.minecraftIgn.trim() : '';
    const rawDisplayName =
      typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const displayName = rawDisplayName || minecraftIgn;
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const minecraftEdition = VALID_EDITIONS.includes(
      body.minecraftEdition as MinecraftEdition,
    )
      ? (body.minecraftEdition as MinecraftEdition)
      : 'Java';
    const discordUsername =
      typeof body.discordUsername === 'string' ? body.discordUsername.trim() : '';
    const themeAccent = VALID_THEMES.includes(body.themeAccent as ThemeAccent)
      ? (body.themeAccent as ThemeAccent)
      : 'amber';

    if (
      minecraftIgn.length < 2 ||
      minecraftIgn.length > 24 ||
      !isValidMinecraftUsername(minecraftIgn)
    ) {
      res.status(400).json({
        error:
          'Minecraft username must be 2–24 characters using letters, numbers, underscores, dots, or hyphens.',
      });
      return;
    }
    if (displayName.length < 2 || displayName.length > 80) {
      res.status(400).json({ error: 'Display name must be between 2 and 80 characters.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (discordUsername.length > 48) {
      res.status(400).json({ error: 'Discord username must be 48 characters or fewer.' });
      return;
    }

    const existingIgn = dbState.users.find(
      (u) => u.minecraftIgn && u.minecraftIgn.toLowerCase() === minecraftIgn.toLowerCase(),
    );
    if (existingIgn) {
      res.status(409).json({
        error: 'This Minecraft username is already registered. Please sign in.',
      });
      return;
    }

    if (email) {
      const existingEmail = dbState.users.find((u) => u.email && u.email === email);
      if (existingEmail) {
        res.status(409).json({
          error: 'An account with this email already exists. Please sign in.',
        });
        return;
      }
    }

    const { hash, salt } = hashSecret(password);
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      uid: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email,
      displayName,
      passwordHash: hash,
      passwordSalt: salt,
      authProvider: 'password',
      minecraftIgn,
      minecraftEdition,
      discordUsername,
      themeAccent,
      reducedMotion: false,
      threeDQuality: 'high',
      createdAt: now,
      updatedAt: now,
    };

    dbState.users.push(newUser);
    saveDatabase(dbState);

    const token = signSession({
      uid: newUser.uid,
      email: newUser.email,
      adminVerified: false,
    });

    res.status(201).json({ token, user: sanitizeUser(newUser), orders: [] });
  });

  // Login with Minecraft Username (IGN) or Email + Password
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawIdentifier =
      typeof body.identifier === 'string'
        ? body.identifier
        : typeof body.minecraftIgn === 'string'
        ? body.minecraftIgn
        : typeof body.email === 'string'
        ? body.email
        : '';
    const identifier = rawIdentifier.trim();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identifier || !password) {
      res
        .status(400)
        .json({ error: 'Minecraft username (or email) and password are required.' });
      return;
    }

    const idLower = identifier.toLowerCase();
    const user = dbState.users.find(
      (u) =>
        (u.minecraftIgn && u.minecraftIgn.toLowerCase() === idLower) ||
        (u.email && u.email.toLowerCase() === idLower),
    );
    if (!user || !user.passwordHash || !user.passwordSalt) {
      res.status(401).json({
        error:
          user && user.authProvider === 'google'
            ? 'This account was registered with Google. Use Google Sign-In or sign up with your Minecraft username.'
            : 'Invalid Minecraft username/email or password.',
      });
      return;
    }

    if (!verifySecret(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid Minecraft username/email or password.' });
      return;
    }

    const token = signSession({
      uid: user.uid,
      email: user.email,
      adminVerified: false,
    });
    const orders = dbState.orders.filter((o) => o.userId === user.uid);

    res.json({ token, user: sanitizeUser(user), orders });
  });

  // Exchange verified Firebase Google ID token for unified backend session
  app.post('/api/auth/firebase', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      res.status(400).json({ error: 'Missing Firebase ID token.' });
      return;
    }

    const apiKey = readFirebaseApiKey();
    if (!apiKey) {
      res.status(503).json({ error: 'Firebase client configuration unavailable.' });
      return;
    }

    try {
      const verifyResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        },
      );
      if (!verifyResp.ok) {
        res.status(401).json({ error: 'Could not verify Google sign-in token.' });
        return;
      }
      const data = (await verifyResp.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
        }>;
      };
      const fbUser = data.users?.[0];
      if (!fbUser?.localId || !fbUser.email || !fbUser.emailVerified) {
        res.status(401).json({ error: 'Verified Google email is required.' });
        return;
      }

      const normalizedEmail = fbUser.email.toLowerCase();
      let user = dbState.users.find(
        (u) => u.uid === fbUser.localId || u.email === normalizedEmail,
      );
      const now = new Date().toISOString();

      if (!user) {
        user = {
          uid: fbUser.localId,
          email: normalizedEmail,
          displayName: (fbUser.displayName || 'Apex Player').slice(0, 80),
          passwordHash: '',
          passwordSalt: '',
          authProvider: 'google',
          minecraftIgn: '',
          minecraftEdition: 'Java',
          discordUsername: '',
          themeAccent: 'amber',
          reducedMotion: false,
          threeDQuality: 'high',
          createdAt: now,
          updatedAt: now,
        };
        dbState.users.push(user);
        saveDatabase(dbState);
      }

      const token = signSession({
        uid: user.uid,
        email: user.email,
        adminVerified: false,
      });
      const orders = dbState.orders.filter((o) => o.userId === user.uid);
      res.json({ token, user: sanitizeUser(user), orders });
    } catch {
      res.status(502).json({ error: 'Unable to verify Google token right now.' });
    }
  });

  // Current user session & orders
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = dbState.users.find((u) => u.uid === req.session?.uid);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    const orders = dbState.orders.filter((o) => o.userId === user.uid);
    res.json({
      user: sanitizeUser(user),
      orders,
      adminVerified: Boolean(req.session?.adminVerified),
    });
  });

  // Change or set password for Minecraft Username login
  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const user = dbState.users.find((u) => u.uid === req.session?.uid);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    if (user.passwordHash && user.passwordSalt) {
      if (!currentPassword || !verifySecret(currentPassword, user.passwordHash, user.passwordSalt)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
    }

    const { hash, salt } = hashSecret(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.updatedAt = new Date().toISOString();
    saveDatabase(dbState);

    res.json({ ok: true, user: sanitizeUser(user) });
  });

  // Update player profile & persistent theme preferences
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = dbState.users.find((u) => u.uid === req.session?.uid);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (typeof body.displayName === 'string') {
      const dn = body.displayName.trim();
      if (dn.length < 1 || dn.length > 80) {
        res.status(400).json({ error: 'Display name must be 1–80 characters.' });
        return;
      }
      user.displayName = dn;
    }
    if (typeof body.minecraftIgn === 'string') {
      const nextIgn = body.minecraftIgn.trim();
      if (!nextIgn && user.authProvider === 'password' && !user.email) {
        res.status(400).json({
          error: 'Minecraft username is required because your account uses it to sign in.',
        });
        return;
      }
      if (nextIgn) {
        if (
          nextIgn.length < 2 ||
          nextIgn.length > 24 ||
          !isValidMinecraftUsername(nextIgn)
        ) {
          res.status(400).json({
            error:
              'Minecraft username must be 2–24 characters using letters, numbers, underscores, dots, or hyphens.',
          });
          return;
        }
        const duplicate = dbState.users.find(
          (u) =>
            u.uid !== user.uid &&
            u.minecraftIgn &&
            u.minecraftIgn.toLowerCase() === nextIgn.toLowerCase(),
        );
        if (duplicate) {
          res.status(409).json({
            error: 'That Minecraft username is already claimed by another player.',
          });
          return;
        }
      }
      user.minecraftIgn = nextIgn;
    }
    if (VALID_EDITIONS.includes(body.minecraftEdition as MinecraftEdition)) {
      user.minecraftEdition = body.minecraftEdition as MinecraftEdition;
    }
    if (typeof body.discordUsername === 'string') {
      user.discordUsername = body.discordUsername.trim().slice(0, 48);
    }
    if (VALID_THEMES.includes(body.themeAccent as ThemeAccent)) {
      user.themeAccent = body.themeAccent as ThemeAccent;
    }
    if (typeof body.reducedMotion === 'boolean') {
      user.reducedMotion = body.reducedMotion;
    }
    if (VALID_QUALITIES.includes(body.threeDQuality as ThreeDQuality)) {
      user.threeDQuality = body.threeDQuality as ThreeDQuality;
    }
    user.updatedAt = new Date().toISOString();

    saveDatabase(dbState);
    res.json({ user: sanitizeUser(user) });
  });

  // Submit Rank Order (Manual UPI Verification — server enforces canonical price)
  app.post('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const user = dbState.users.find((u) => u.uid === req.session?.uid);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const rankId = typeof body.rankId === 'string' ? body.rankId.trim() : '';
    const minecraftIgn =
      typeof body.minecraftIgn === 'string' ? body.minecraftIgn.trim() : '';
    const minecraftEdition = VALID_EDITIONS.includes(
      body.minecraftEdition as MinecraftEdition,
    )
      ? (body.minecraftEdition as MinecraftEdition)
      : 'Java';
    const discordUsername =
      typeof body.discordUsername === 'string' ? body.discordUsername.trim() : '';
    const utrNumber = typeof body.utrNumber === 'string' ? body.utrNumber.trim() : '';
    const playerNote =
      typeof body.playerNote === 'string' ? body.playerNote.trim().slice(0, 240) : '';

    const rank = dbState.ranks.find((r) => r.id === rankId);
    if (!rank) {
      res.status(400).json({ error: 'Selected rank does not exist.' });
      return;
    }
    if (minecraftIgn.length < 2 || minecraftIgn.length > 24) {
      res.status(400).json({ error: 'Minecraft IGN must be 2–24 characters.' });
      return;
    }
    if (discordUsername.length < 2 || discordUsername.length > 48) {
      res.status(400).json({ error: 'Discord username must be 2–48 characters.' });
      return;
    }
    if (utrNumber.length < 6 || utrNumber.length > 40 || !/^[a-zA-Z0-9_-]+$/.test(utrNumber)) {
      res.status(400).json({
        error: 'UTR / Reference ID must be at least 6 alphanumeric characters.',
      });
      return;
    }

    const now = new Date().toISOString();
    const order: RankOrder = {
      orderId: `ord_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      userId: user.uid,
      userEmail: user.email || '',
      minecraftIgn,
      minecraftEdition,
      discordUsername,
      rankId: rank.id,
      rankName: rank.name,
      amountInr: rank.priceInr,
      upiIdUsed: dbState.serverConfig.upiId,
      utrNumber,
      playerNote,
      status: 'pending_verification',
      adminNote: '',
      reviewedBy: '',
      createdAt: now,
      updatedAt: now,
    };

    dbState.orders.unshift(order);
    if (!user.minecraftIgn) {
      const taken = dbState.users.some(
        (u) =>
          u.uid !== user.uid &&
          u.minecraftIgn &&
          u.minecraftIgn.toLowerCase() === minecraftIgn.toLowerCase(),
      );
      if (!taken) {
        user.minecraftIgn = minecraftIgn;
        user.minecraftEdition = minecraftEdition;
      }
    }
    if (!user.discordUsername) {
      user.discordUsername = discordUsername;
    }
    user.updatedAt = now;
    saveDatabase(dbState);

    res.status(201).json({ order, user: sanitizeUser(user) });
  });

  app.get('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const orders = dbState.orders.filter((o) => o.userId === req.session?.uid);
    res.json({ orders });
  });

  // Admin status & first-run claim / unlock
  app.get('/api/admin/status', requireAuth, (req: AuthedRequest, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const claimed = Boolean(dbState.adminCredential);
    res.json({
      configuredViaEnv: envConfigured,
      claimed,
      needsFirstRunSetup: !envConfigured && !claimed,
      adminVerified: Boolean(req.session?.adminVerified),
    });
  });

  app.post('/api/admin/claim', requireAuth, (req: AuthedRequest, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode || dbState.adminCredential) {
      res.status(409).json({
        error: 'Admin passcode is already configured. Please unlock with your passcode.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
      return;
    }

    const { hash, salt } = hashSecret(passcode);
    const actorLabel = getActorLabel(req.session!);
    dbState.adminCredential = {
      hash,
      salt,
      claimedByUid: req.session!.uid,
      claimedByEmail: actorLabel,
      claimedAt: new Date().toISOString(),
    };
    saveDatabase(dbState);

    appendAuditLog(
      req.session!.uid,
      actorLabel,
      'CLAIM_ADMIN_CONSOLE',
      'admin_credential',
      'First-run administrator passcode claimed.',
    );

    const token = signSession({
      uid: req.session!.uid,
      email: req.session!.email,
      adminVerified: true,
    });
    res.json({ token, adminVerified: true });
  });

  app.post('/api/admin/unlock', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    if (!passcode) {
      res.status(400).json({ error: 'Admin passcode is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let authorized = false;

    if (envPasscode) {
      authorized = constantTimeStringMatch(passcode, envPasscode);
    } else if (dbState.adminCredential) {
      authorized = verifySecret(
        passcode,
        dbState.adminCredential.hash,
        dbState.adminCredential.salt,
      );
    }

    if (!authorized) {
      res.status(403).json({ error: 'Incorrect administrator passcode.' });
      return;
    }

    const actorLabel = getActorLabel(req.session!);
    appendAuditLog(
      req.session!.uid,
      actorLabel,
      'ADMIN_UNLOCK',
      'staff_console',
      'Verified administrator session unlocked.',
    );

    const token = signSession({
      uid: req.session!.uid,
      email: req.session!.email,
      adminVerified: true,
    });
    res.json({ token, adminVerified: true });
  });

  // Strictly Protected Admin Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      orders: dbState.orders,
      auditLogs: dbState.auditLogs,
    });
  });

  app.post('/api/admin/orders/:orderId/review', requireAdmin, (req: AuthedRequest, res) => {
    const { orderId } = req.params;
    const order = dbState.orders.find((o) => o.orderId === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const status = body.status as OrderStatus;
    if (status !== 'verified' && status !== 'rejected') {
      res.status(400).json({ error: 'Invalid review status.' });
      return;
    }
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 240) : '';

    const actorLabel = getActorLabel(req.session!);
    order.status = status;
    order.adminNote = adminNote;
    order.reviewedBy = actorLabel;
    order.updatedAt = new Date().toISOString();
    saveDatabase(dbState);

    appendAuditLog(
      req.session!.uid,
      actorLabel,
      `ORDER_${status.toUpperCase()}`,
      order.orderId,
      `Marked ${order.rankName} (₹${order.amountInr}) for ${order.minecraftIgn} [UTR ${order.utrNumber}] as ${status}.`,
    );

    res.json({ order });
  });

  app.put('/api/admin/ranks/:rankId', requireAdmin, (req: AuthedRequest, res) => {
    const { rankId } = req.params;
    const idx = dbState.ranks.findIndex((r) => r.id === rankId);
    if (idx === -1) {
      res.status(404).json({ error: 'Rank not found.' });
      return;
    }
    const body = req.body as Partial<RankItem>;
    const priceInr = Number(body.priceInr);
    if (!Number.isFinite(priceInr) || priceInr < 1 || priceInr > 100000) {
      res.status(400).json({ error: 'Price must be between ₹1 and ₹100,000.' });
      return;
    }
    const perks = Array.isArray(body.perks)
      ? body.perks.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 20)
      : [];
    const kitItems = Array.isArray(body.kitItems)
      ? body.kitItems.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 25)
      : [];
    if (perks.length === 0 || kitItems.length === 0) {
      res.status(400).json({ error: 'Each rank requires at least 1 perk and 1 kit item.' });
      return;
    }

    dbState.ranks[idx] = {
      ...dbState.ranks[idx],
      priceInr,
      kitCooldown:
        typeof body.kitCooldown === 'string' && body.kitCooldown.trim()
          ? body.kitCooldown.trim().slice(0, 40)
          : dbState.ranks[idx].kitCooldown,
      tagline:
        typeof body.tagline === 'string'
          ? body.tagline.trim().slice(0, 140)
          : dbState.ranks[idx].tagline,
      perks,
      kitItems,
    };
    saveDatabase(dbState);

    appendAuditLog(
      req.session!.uid,
      getActorLabel(req.session!),
      'UPDATE_RANK',
      rankId,
      `Updated ${dbState.ranks[idx].name} (₹${priceInr}, ${perks.length} perks, ${kitItems.length} kit items).`,
    );

    res.json({ rank: dbState.ranks[idx] });
  });

  app.post('/api/admin/seed', requireAdmin, (req: AuthedRequest, res) => {
    dbState.ranks = CANONICAL_RANKS;
    dbState.serverConfig = DEFAULT_SERVER_CONFIG;
    saveDatabase(dbState);

    appendAuditLog(
      req.session!.uid,
      getActorLabel(req.session!),
      'SEED_CANONICAL_STORE',
      'all_ranks_and_config',
      'Restored all 7 canonical APEX SMP S1 ranks and official server/UPI settings.',
    );

    res.json({ ranks: dbState.ranks, serverConfig: dbState.serverConfig });
  });

  app.put('/api/admin/config', requireAdmin, (req: AuthedRequest, res) => {
    const body = req.body as Partial<ServerConfig>;
    dbState.serverConfig = {
      serverIp:
        typeof body.serverIp === 'string'
          ? body.serverIp.trim().slice(0, 120)
          : dbState.serverConfig.serverIp,
      serverPort:
        typeof body.serverPort === 'string'
          ? body.serverPort.trim().slice(0, 16)
          : dbState.serverConfig.serverPort,
      seasonLabel:
        typeof body.seasonLabel === 'string'
          ? body.seasonLabel.trim().slice(0, 40)
          : dbState.serverConfig.seasonLabel,
      discordInvite:
        typeof body.discordInvite === 'string'
          ? body.discordInvite.trim().slice(0, 120)
          : dbState.serverConfig.discordInvite,
      upiId:
        typeof body.upiId === 'string'
          ? body.upiId.trim().slice(0, 80)
          : dbState.serverConfig.upiId,
      upiPayee:
        typeof body.upiPayee === 'string'
          ? body.upiPayee.trim().slice(0, 80)
          : dbState.serverConfig.upiPayee,
      paymentNotice:
        typeof body.paymentNotice === 'string'
          ? body.paymentNotice.trim().slice(0, 500)
          : dbState.serverConfig.paymentNotice,
    };
    saveDatabase(dbState);

    appendAuditLog(
      req.session!.uid,
      getActorLabel(req.session!),
      'UPDATE_SERVER_CONFIG',
      'public',
      `Updated Server IP (${dbState.serverConfig.serverIp}) & store settings.`,
    );

    res.json({ serverConfig: dbState.serverConfig });
  });

  // Vite dev middleware or static production dist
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
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APEX SMP S1 server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

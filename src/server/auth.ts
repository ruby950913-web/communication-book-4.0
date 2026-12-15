import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';
import type { StaffRole } from '../shared/types.ts';

// Ephemeral fallback signing key per server boot when SESSION_SECRET env var is unset
const SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface TokenPayload {
  actorType: 'staff' | 'family';
  staffId?: number;
  role?: StaffRole;
  name: string;
  lineUserId?: string;
  exp: number;
}

export interface MediaTokenPayload {
  photoId: number;
  elderId: number;
  actorType: 'staff' | 'family';
  staffId?: number;
  lineUserId?: string;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signHmac(dataBase64: string): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(dataBase64).digest('base64url');
}

export function issueSessionToken(payload: Omit<TokenPayload, 'exp'>, ttlMs = 12 * 3600 * 1000): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = signHmac(body);
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = signHmac(body);
    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function issueMediaToken(
  payload: Omit<MediaTokenPayload, 'exp'>,
  ttlMs = 30 * 60 * 1000
): string {
  const fullPayload: MediaTokenPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = signHmac(`media:${body}`);
  return `${body}.${sig}`;
}

export function verifyMediaToken(token: string): MediaTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = signHmac(`media:${body}`);
    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as MediaTokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function isBootstrapRequired(): boolean {
  if (process.env.STAFF_ADMIN_PASSCODE && process.env.STAFF_ADMIN_PASSCODE.trim().length > 0) {
    return false;
  }
  const claimed = db.prepare("SELECT value FROM app_settings WHERE key = 'staff_passcode_claimed'").get() as
    | { value: string }
    | undefined;
  if (claimed?.value === '1') {
    return false;
  }
  const withHash = db
    .prepare("SELECT count(*) as c FROM staff WHERE password_hash IS NOT NULL AND password_hash != ''")
    .get() as { c: number };
  return withHash.c === 0;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ success: false, error: '請先登入系統後再進行操作' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ success: false, error: '登入憑證已過期或無效，請重新登入' });
    return;
  }
  req.auth = payload;
  next();
}

export function requireStaff(allowedRoles?: StaffRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth || req.auth.actorType !== 'staff' || !req.auth.staffId) {
      res.status(403).json({ success: false, error: '僅限機構工作人員存取此功能' });
      return;
    }
    const staffRow = db
      .prepare('SELECT id, role, is_active FROM staff WHERE id = ?')
      .get(req.auth.staffId) as { id: number; role: StaffRole; is_active: number } | undefined;
    if (!staffRow || staffRow.is_active !== 1) {
      res.status(403).json({ success: false, error: '工作人員帳號已停用或不存在' });
      return;
    }
    req.auth.role = staffRow.role;
    if (allowedRoles && !allowedRoles.includes(staffRow.role)) {
      res.status(403).json({ success: false, error: '您目前的角色權限無法執行此操作' });
      return;
    }
    next();
  };
}

export function getAuthorizedElderIds(auth: TokenPayload): number[] | 'all' {
  if (auth.actorType === 'family') {
    if (!auth.lineUserId) return [];
    const rows = db
      .prepare("SELECT id FROM elders WHERE line_user_id = ? AND status = 'active'")
      .all(auth.lineUserId) as Array<{ id: number }>;
    return rows.map((r) => r.id);
  }

  if (auth.actorType === 'staff' && auth.staffId) {
    const staff = db
      .prepare('SELECT role, authorized_elder_ids FROM staff WHERE id = ?')
      .get(auth.staffId) as { role: StaffRole; authorized_elder_ids: string | null } | undefined;
    if (!staff) return [];
    if (staff.role === 'director' || !staff.authorized_elder_ids) {
      return 'all';
    }
    try {
      const parsed = JSON.parse(staff.authorized_elder_ids);
      return Array.isArray(parsed) ? parsed.map(Number) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function canAccessElder(auth: TokenPayload, elderId: number): boolean {
  const scope = getAuthorizedElderIds(auth);
  if (scope === 'all') return true;
  return scope.includes(elderId);
}

export function logAudit(
  auth: TokenPayload | undefined,
  action: string,
  targetType: string,
  targetId: string | number,
  detail: Record<string, unknown> | string
): void {
  try {
    const detailStr = typeof detail === 'string' ? detail : JSON.stringify(detail);
    db.prepare(`
      INSERT INTO audit_logs (actor_type, actor_id, actor_name, actor_role, action, target_type, target_id, detail, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      auth?.actorType || 'system',
      auth?.staffId ?? null,
      auth?.name || 'System',
      auth?.role || (auth?.actorType === 'family' ? 'family' : 'system'),
      action,
      targetType,
      String(targetId),
      detailStr,
      new Date().toISOString()
    );
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

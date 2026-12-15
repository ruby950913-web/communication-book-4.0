import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import {
  db,
  initDatabase,
  UPLOADS_DIR,
  getPrivatePhotoFilePath,
} from './src/server/db.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  verifyPassword,
  issueSessionToken,
  verifySessionToken,
  issueMediaToken,
  verifyMediaToken,
  isBootstrapRequired,
  requireAuth,
  requireStaff,
  getAuthorizedElderIds,
  canAccessElder,
  logAudit,
} from './src/server/auth.ts';
import { organizeCaregiverNote } from './src/server/gemini.ts';
import type { StaffRole } from './src/shared/types.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function attachPhotoSignedUrl(
  photo: { id: number; elder_id: number; [key: string]: unknown },
  req: AuthenticatedRequest
) {
  const auth = req.auth!;
  const mediaToken = issueMediaToken({
    photoId: photo.id,
    elderId: photo.elder_id,
    actorType: auth.actorType,
    staffId: auth.staffId,
    lineUserId: auth.lineUserId,
  });
  return {
    ...photo,
    signed_url: `/api/photos/${photo.id}/file?media_token=${encodeURIComponent(mediaToken)}`,
  };
}

// ==========================================
// 1. Health & Auth / Bootstrap Routes
// ==========================================
app.get('/api/health', (_req, res) => {
  res.json({ success: true, status: 'ok' });
});

app.get(
  [
    '/api/export/project-zip',
    '/daycare-contact-book-v2.zip',
    '/溫心智慧日照家庭聯絡簿-完整專案包.zip',
  ],
  (_req, res) => {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'daycare-contact-book-v2.zip'),
      path.resolve(process.cwd(), 'dist', 'daycare-contact-book-v2.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      res.status(404).json({ success: false, error: '找不到專案壓縮檔' });
      return;
    }
    const encodedName = encodeURIComponent('溫心智慧日照家庭聯絡簿-完整專案包.zip');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="daycare-contact-book-v2.zip"; filename*=UTF-8''${encodedName}`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(zipPath);
  }
);

app.get('/api/auth/bootstrap-status', (_req, res) => {
  res.json({
    success: true,
    data: {
      needs_bootstrap: isBootstrapRequired(),
      env_passcode_configured: Boolean(
        process.env.STAFF_ADMIN_PASSCODE && process.env.STAFF_ADMIN_PASSCODE.trim().length > 0
      ),
    },
  });
});

app.post('/api/auth/bootstrap', (req, res) => {
  if (!isBootstrapRequired()) {
    res.status(403).json({
      success: false,
      error: '系統已完成初始密碼設定，請直接使用工作人員帳號密碼登入。',
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6) {
    res.status(400).json({
      success: false,
      error: '請設定至少 6 個字元的工作人員初始登入密碼。',
    });
    return;
  }

  const hashed = hashPassword(passcode);
  const now = new Date().toISOString();

  db.prepare("UPDATE staff SET password_hash = ? WHERE password_hash IS NULL OR password_hash = ''").run(
    hashed
  );
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES ('staff_passcode_claimed', '1', ?)
    ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = excluded.updated_at
  `).run(now);

  logAudit(undefined, 'BOOTSTRAP_STAFF_PASSCODE', 'system', 'staff', {
    message: '初次啟用設定工作人員登入密碼',
  });

  res.json({
    success: true,
    message: '初始密碼設定完成！所有預設工作人員帳號（director / nurse / caregiver）皆可使用此密碼登入。',
  });
});

app.post('/api/auth/staff/login', (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    res.status(400).json({ success: false, error: '請輸入帳號與密碼' });
    return;
  }

  const staffRow = db
    .prepare(
      'SELECT id, name, role, role_title, username, avatar, phone, password_hash, authorized_elder_ids, is_active FROM staff WHERE username = ?'
    )
    .get(username) as
    | {
        id: number;
        name: string;
        role: StaffRole;
        role_title: string;
        username: string;
        avatar: string;
        phone: string;
        password_hash: string | null;
        authorized_elder_ids: string | null;
        is_active: number;
      }
    | undefined;

  if (!staffRow || staffRow.is_active !== 1) {
    res.status(401).json({ success: false, error: '帳號不存在或已停用' });
    return;
  }

  const envPasscode = (process.env.STAFF_ADMIN_PASSCODE || '').trim();
  let valid = false;

  if (envPasscode.length > 0) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(envPasscode, 'utf8');
    const envMatch = a.length === b.length && crypto.timingSafeEqual(a, b);
    const hashMatch = staffRow.password_hash ? verifyPassword(password, staffRow.password_hash) : false;
    valid = envMatch || hashMatch;
  } else if (staffRow.password_hash) {
    valid = verifyPassword(password, staffRow.password_hash);
  }

  if (!valid) {
    res.status(401).json({ success: false, error: '帳號或密碼錯誤' });
    return;
  }

  const token = issueSessionToken({
    actorType: 'staff',
    staffId: staffRow.id,
    role: staffRow.role,
    name: `${staffRow.name} (${staffRow.role_title})`,
  });

  const safeStaff = {
    id: staffRow.id,
    name: staffRow.name,
    role: staffRow.role,
    role_title: staffRow.role_title,
    username: staffRow.username,
    avatar: staffRow.avatar,
    phone: staffRow.phone,
    authorized_elder_ids: staffRow.authorized_elder_ids
      ? parseJsonArray<number>(staffRow.authorized_elder_ids)
      : null,
    is_active: staffRow.is_active,
  };

  logAudit(
    {
      actorType: 'staff',
      staffId: staffRow.id,
      role: staffRow.role,
      name: `${staffRow.name} (${staffRow.role_title})`,
      exp: 0,
    },
    'STAFF_LOGIN',
    'staff',
    staffRow.id,
    { username: staffRow.username, role: staffRow.role }
  );

  res.json({
    success: true,
    data: {
      token,
      staff: safeStaff,
    },
  });
});

// ==========================================
// 2. Family LINE LIFF Auth & Binding Routes
// ==========================================
app.get('/api/liff/profiles', (_req, res) => {
  // Returns masked preview binding directory for LIFF login selector without exposing full PII
  const rows = db
    .prepare(
      `SELECT id, name, case_no, emergency_contact_name, emergency_contact_phone, family_relationship, line_user_id
       FROM elders
       WHERE status = 'active' AND line_user_id IS NOT NULL AND line_user_id != ''
       ORDER BY id ASC`
    )
    .all() as Array<{
    id: number;
    name: string;
    case_no: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    family_relationship: string;
    line_user_id: string;
  }>;

  const masked = rows.map((r) => {
    const digits = (r.emergency_contact_phone || '').replace(/\D/g, '');
    const last4 = digits.slice(-4);
    return {
      line_user_id: r.line_user_id,
      elder_name: r.name,
      case_no: r.case_no,
      contact_name: r.emergency_contact_name,
      family_relationship: r.family_relationship,
      phone_hint_last4: last4,
    };
  });

  res.json({ success: true, data: masked });
});

app.post('/api/liff/login', (req, res) => {
  const lineUserId = typeof req.body?.line_user_id === 'string' ? req.body.line_user_id.trim() : '';
  const phoneLast4 = typeof req.body?.phone_last4 === 'string' ? req.body.phone_last4.replace(/\D/g, '') : '';

  if (!lineUserId || !phoneLast4) {
    res.status(400).json({ success: false, error: '請提供 LINE 帳號識別碼與緊急聯絡人電話末四碼' });
    return;
  }

  const boundElders = db
    .prepare("SELECT * FROM elders WHERE line_user_id = ? AND status = 'active' ORDER BY id ASC")
    .all(lineUserId) as Array<Record<string, unknown>>;

  if (boundElders.length === 0) {
    res.status(404).json({
      success: false,
      error: '此 LINE 帳號尚未綁定任何長輩，請先使用「長輩姓名＋電話驗證」完成綁定。',
    });
    return;
  }

  const verified = boundElders.some((e) => {
    const digits = String(e.emergency_contact_phone || '').replace(/\D/g, '');
    return digits.endsWith(phoneLast4) && phoneLast4.length === 4;
  });

  if (!verified) {
    res.status(401).json({ success: false, error: '緊急聯絡電話末四碼驗證失敗' });
    return;
  }

  const primary = boundElders[0];
  const displayName = `${primary.emergency_contact_name || '家屬'} (${primary.family_relationship || '家屬'})`;

  const token = issueSessionToken({
    actorType: 'family',
    lineUserId,
    name: displayName,
  });

  res.json({
    success: true,
    data: {
      token,
      line_user_id: lineUserId,
      display_name: displayName,
      elders: boundElders,
    },
  });
});

app.post('/api/liff/bind', (req, res) => {
  const elderName = typeof req.body?.elder_name === 'string' ? req.body.elder_name.trim() : '';
  const phone = typeof req.body?.emergency_contact_phone === 'string' ? req.body.emergency_contact_phone.replace(/\D/g, '') : '';
  const lineUserId = typeof req.body?.line_user_id === 'string' ? req.body.line_user_id.trim() : '';

  if (!elderName || !phone || !lineUserId) {
    res.status(400).json({
      success: false,
      error: '請輸入長輩姓名、緊急聯絡電話與您的 LINE 帳號代碼',
    });
    return;
  }

  const elder = db
    .prepare("SELECT * FROM elders WHERE name = ? AND status = 'active'")
    .get(elderName) as Record<string, unknown> | undefined;

  if (!elder) {
    res.status(404).json({ success: false, error: '查無此長輩資料，請確認姓名是否與中心建檔一致' });
    return;
  }

  const storedDigits = String(elder.emergency_contact_phone || '').replace(/\D/g, '');
  if (!storedDigits || storedDigits !== phone) {
    res.status(403).json({
      success: false,
      error: '緊急聯絡電話核對不符，請向日照中心主任確認登記之聯絡電話',
    });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE elders SET line_user_id = ?, updated_at = ? WHERE id = ?').run(
    lineUserId,
    now,
    elder.id as number
  );

  const boundElders = db
    .prepare("SELECT * FROM elders WHERE line_user_id = ? AND status = 'active' ORDER BY id ASC")
    .all(lineUserId) as Array<Record<string, unknown>>;

  const displayName = `${elder.emergency_contact_name || '家屬'} (${elder.family_relationship || '家屬'})`;
  const token = issueSessionToken({
    actorType: 'family',
    lineUserId,
    name: displayName,
  });

  logAudit(
    { actorType: 'family', lineUserId, name: displayName, exp: 0 },
    'BIND_LINE_ACCOUNT',
    'elder',
    String(elder.id),
    { elder_name: elderName, line_user_id: lineUserId }
  );

  res.json({
    success: true,
    message: `已成功將 LINE 帳號與「${elderName}」長輩綁定！`,
    data: {
      token,
      line_user_id: lineUserId,
      display_name: displayName,
      elders: boundElders,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  if (auth.actorType === 'staff' && auth.staffId) {
    const staffRow = db
      .prepare(
        'SELECT id, name, role, role_title, username, avatar, phone, authorized_elder_ids, is_active FROM staff WHERE id = ?'
      )
      .get(auth.staffId) as Record<string, unknown> | undefined;
    if (!staffRow) {
      res.status(401).json({ success: false, error: '找不到工作人員資料' });
      return;
    }
    res.json({
      success: true,
      data: {
        actorType: 'staff',
        staff: {
          ...staffRow,
          authorized_elder_ids: staffRow.authorized_elder_ids
            ? parseJsonArray<number>(String(staffRow.authorized_elder_ids))
            : null,
        },
      },
    });
    return;
  }

  if (auth.actorType === 'family' && auth.lineUserId) {
    const elders = db
      .prepare("SELECT * FROM elders WHERE line_user_id = ? AND status = 'active' ORDER BY id ASC")
      .all(auth.lineUserId);
    res.json({
      success: true,
      data: {
        actorType: 'family',
        family: {
          line_user_id: auth.lineUserId,
          display_name: auth.name,
          elders,
        },
      },
    });
    return;
  }

  res.status(401).json({ success: false, error: '無效的登入狀態' });
});

// ==========================================
// 3. Elders Routes (Protected + Isolated)
// ==========================================
app.get('/api/elders', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  const scope = getAuthorizedElderIds(auth);
  const includeInactive = req.query.include_inactive === '1' && auth.actorType === 'staff' && auth.role === 'director';

  let sql = `
    SELECT id, name, gender, birth_date, case_no, care_level,
           emergency_contact_name, emergency_contact_phone, family_relationship,
           line_user_id, avatar, chronic_diseases,
           service_start_date, dietary_notes, care_notes, notes, status, updated_at
    FROM elders
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (!includeInactive) {
    sql += " AND status = 'active'";
  }

  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
    sql += ` AND id IN (${scope.map(() => '?').join(',')})`;
    params.push(...scope);
  }

  sql += ' ORDER BY id ASC';
  const elders = db.prepare(sql).all(...params);
  res.json({ success: true, data: elders });
});

app.get('/api/elders/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const elderId = Number(req.params.id);
  if (!Number.isInteger(elderId) || elderId <= 0) {
    res.status(400).json({ success: false, error: '無效的長輩編號' });
    return;
  }

  if (!canAccessElder(req.auth!, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您無法存取此長輩資料' });
    return;
  }

  const elder = db.prepare('SELECT * FROM elders WHERE id = ?').get(elderId);
  if (!elder) {
    res.status(404).json({ success: false, error: '找不到長輩資料' });
    return;
  }

  const today = new Date().toISOString().split('T')[0];
  const todayLog = db
    .prepare('SELECT * FROM care_logs WHERE elder_id = ? AND date = ?')
    .get(elderId, today);

  res.json({
    success: true,
    data: {
      ...(elder as Record<string, unknown>),
      today_log: todayLog || null,
    },
  });
});

app.post('/api/elders', requireAuth, requireStaff(['director']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const caseNo = typeof b.case_no === 'string' ? b.case_no.trim() : '';

  if (!name || !caseNo) {
    res.status(400).json({ success: false, error: '長輩姓名與案號為必填欄位' });
    return;
  }

  const existingCase = db.prepare('SELECT id FROM elders WHERE case_no = ?').get(caseNo);
  if (existingCase) {
    res.status(409).json({ success: false, error: `案號 ${caseNo} 已存在，請使用其他案號` });
    return;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT INTO elders (
        name, gender, birth_date, case_no, care_level,
        emergency_contact_name, emergency_contact_phone, family_relationship,
        line_user_id, avatar, chronic_diseases,
        service_start_date, dietary_notes, care_notes, notes, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `)
    .run(
      name,
      b.gender || '男',
      b.birth_date || '',
      caseNo,
      b.care_level || 'CMS 第 3 級',
      b.emergency_contact_name || '',
      b.emergency_contact_phone || '',
      b.family_relationship || '子女',
      b.line_user_id || null,
      b.avatar || '/src/assets/images/elder_avatar_chen_1797252779181.jpg',
      b.chronic_diseases || '',
      b.service_start_date || now.split('T')[0],
      b.dietary_notes || '',
      b.care_notes || '',
      b.notes || '',
      now
    );

  const newId = Number(result.lastInsertRowid);
  logAudit(req.auth, 'CREATE_ELDER', 'elder', newId, { name, case_no: caseNo });

  const created = db.prepare('SELECT * FROM elders WHERE id = ?').get(newId);
  res.status(201).json({ success: true, data: created, message: '長輩資料建立成功' });
});

app.put('/api/elders/:id', requireAuth, requireStaff(['director']), (req: AuthenticatedRequest, res) => {
  const elderId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM elders WHERE id = ?').get(elderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ success: false, error: '找不到長輩資料' });
    return;
  }

  const b = req.body || {};
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE elders SET
      name = ?, gender = ?, birth_date = ?, case_no = ?, care_level = ?,
      emergency_contact_name = ?, emergency_contact_phone = ?, family_relationship = ?,
      line_user_id = ?, avatar = ?, chronic_diseases = ?,
      service_start_date = ?, dietary_notes = ?, care_notes = ?, notes = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(
    b.name ?? existing.name,
    b.gender ?? existing.gender,
    b.birth_date ?? existing.birth_date,
    b.case_no ?? existing.case_no,
    b.care_level ?? existing.care_level,
    b.emergency_contact_name ?? existing.emergency_contact_name,
    b.emergency_contact_phone ?? existing.emergency_contact_phone,
    b.family_relationship ?? existing.family_relationship,
    b.line_user_id !== undefined ? b.line_user_id : existing.line_user_id,
    b.avatar ?? existing.avatar,
    b.chronic_diseases ?? existing.chronic_diseases,
    b.service_start_date ?? existing.service_start_date,
    b.dietary_notes ?? existing.dietary_notes,
    b.care_notes ?? existing.care_notes,
    b.notes ?? existing.notes,
    b.status ?? existing.status,
    now,
    elderId
  );

  logAudit(req.auth, 'UPDATE_ELDER', 'elder', elderId, {
    name: b.name ?? existing.name,
    line_user_id: b.line_user_id !== undefined ? b.line_user_id : existing.line_user_id,
  });

  const updated = db.prepare('SELECT * FROM elders WHERE id = ?').get(elderId);
  res.json({ success: true, data: updated, message: '長輩資料更新成功' });
});

// ==========================================
// 4. Staff Management Routes
// ==========================================
app.get('/api/staff', requireAuth, requireStaff(), (_req, res) => {
  const rows = db
    .prepare(
      'SELECT id, name, role, role_title, username, avatar, phone, authorized_elder_ids, is_active FROM staff ORDER BY id ASC'
    )
    .all() as Array<Record<string, unknown>>;

  const formatted = rows.map((r) => ({
    ...r,
    authorized_elder_ids: r.authorized_elder_ids
      ? parseJsonArray<number>(String(r.authorized_elder_ids))
      : null,
  }));
  res.json({ success: true, data: formatted });
});

app.post('/api/staff', requireAuth, requireStaff(['director']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const username = typeof b.username === 'string' ? b.username.trim() : '';
  const password = typeof b.password === 'string' ? b.password : '';
  const role = b.role as StaffRole;

  if (!name || !username || !password || !['director', 'nurse', 'caregiver'].includes(role)) {
    res.status(400).json({ success: false, error: '請完整填寫姓名、帳號、角色與密碼（至少 6 碼）' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ success: false, error: '密碼長度需至少 6 個字元' });
    return;
  }

  const dup = db.prepare('SELECT id FROM staff WHERE username = ?').get(username);
  if (dup) {
    res.status(409).json({ success: false, error: '帳號已存在' });
    return;
  }

  const roleTitleMap: Record<StaffRole, string> = {
    director: '日照中心主任',
    nurse: '專職護理師',
    caregiver: '照服員',
  };

  const authIds =
    role === 'director'
      ? null
      : JSON.stringify(Array.isArray(b.authorized_elder_ids) ? b.authorized_elder_ids.map(Number) : [1, 2, 3]);

  const result = db
    .prepare(`
      INSERT INTO staff (name, role, role_title, username, password_hash, avatar, phone, authorized_elder_ids, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `)
    .run(
      name,
      role,
      b.role_title || roleTitleMap[role],
      username,
      hashPassword(password),
      name.slice(0, 1),
      b.phone || '',
      authIds
    );

  const newId = Number(result.lastInsertRowid);
  logAudit(req.auth, 'CREATE_STAFF', 'staff', newId, { name, username, role });
  res.status(201).json({ success: true, message: '工作人員帳號建立成功' });
});

app.put('/api/staff/:id', requireAuth, requireStaff(['director']), (req: AuthenticatedRequest, res) => {
  const staffId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM staff WHERE id = ?').get(staffId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ success: false, error: '找不到工作人員' });
    return;
  }

  const b = req.body || {};
  const role = (b.role || existing.role) as StaffRole;
  const authIds =
    role === 'director'
      ? null
      : b.authorized_elder_ids !== undefined
      ? JSON.stringify(Array.isArray(b.authorized_elder_ids) ? b.authorized_elder_ids.map(Number) : [])
      : (existing.authorized_elder_ids as string | null);

  let passwordHash = existing.password_hash as string | null;
  if (typeof b.password === 'string' && b.password.trim().length >= 6) {
    passwordHash = hashPassword(b.password.trim());
  }

  db.prepare(`
    UPDATE staff SET
      name = ?, role = ?, role_title = ?, phone = ?,
      authorized_elder_ids = ?, is_active = ?, password_hash = ?
    WHERE id = ?
  `).run(
    String(b.name ?? existing.name ?? ''),
    role,
    String(b.role_title ?? existing.role_title ?? ''),
    String(b.phone ?? existing.phone ?? ''),
    authIds,
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : Number(existing.is_active ?? 1),
    passwordHash,
    staffId
  );

  logAudit(req.auth, 'UPDATE_STAFF', 'staff', staffId, {
    name: b.name ?? existing.name,
    role,
    is_active: b.is_active !== undefined ? Boolean(b.is_active) : Boolean(existing.is_active),
  });

  res.json({ success: true, message: '工作人員權限與資料已更新' });
});

// ==========================================
// 5. Care Logs Routes (Protected + Non-Duplicate)
// ==========================================
app.get('/api/care-logs', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  const scope = getAuthorizedElderIds(auth);

  const elderId = req.query.elder_id ? Number(req.query.elder_id) : null;
  const date = typeof req.query.date === 'string' ? req.query.date : null;
  const month = typeof req.query.month === 'string' ? req.query.month : null; // YYYY-MM
  const from = typeof req.query.from === 'string' ? req.query.from : null;
  const to = typeof req.query.to === 'string' ? req.query.to : null;

  if (elderId && !canAccessElder(auth, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您無法檢視此長輩的聯絡簿紀錄' });
    return;
  }

  let sql = `
    SELECT c.*, e.name as elder_name, e.case_no, e.avatar as elder_avatar, e.care_level
    FROM care_logs c
    JOIN elders e ON c.elder_id = e.id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
    sql += ` AND c.elder_id IN (${scope.map(() => '?').join(',')})`;
    params.push(...scope);
  }

  if (elderId) {
    sql += ' AND c.elder_id = ?';
    params.push(elderId);
  }
  if (date) {
    sql += ' AND c.date = ?';
    params.push(date);
  }
  if (month) {
    sql += ' AND substr(c.date, 1, 7) = ?';
    params.push(month);
  }
  if (from) {
    sql += ' AND c.date >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND c.date <= ?';
    params.push(to);
  }

  sql += ' ORDER BY c.date DESC, c.id DESC';
  const logs = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  const formatted = logs.map((l) => ({
    ...l,
    activity_photos: parseJsonArray<string>(l.activity_photos as string),
  }));

  res.json({ success: true, data: formatted });
});

app.post('/api/care-logs', requireAuth, requireStaff(), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const elderId = Number(b.elder_id);
  const date = typeof b.date === 'string' ? b.date.trim() : '';

  if (!elderId || !date) {
    res.status(400).json({ success: false, error: '請選擇長輩與日期' });
    return;
  }

  if (!canAccessElder(req.auth!, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您未獲授權填寫此長輩的聯絡簿' });
    return;
  }

  const existing = db
    .prepare('SELECT * FROM care_logs WHERE elder_id = ? AND date = ?')
    .get(elderId, date) as Record<string, unknown> | undefined;

  const isNurseOrDirector = req.auth!.role === 'nurse' || req.auth!.role === 'director';
  const aiOrganized = typeof b.ai_organized_note === 'string' ? b.ai_organized_note : (existing?.ai_organized_note as string) || '';
  const aiConfirmed = b.ai_confirmed ? 1 : 0;

  // Enforce staff confirmation if AI organized text is adopted
  if (b.use_ai_note && aiConfirmed !== 1) {
    res.status(400).json({
      success: false,
      error: 'AI 整理文字必須經過工作人員勾選確認後方可儲存',
    });
    return;
  }

  const photosJson = Array.isArray(b.activity_photos)
    ? JSON.stringify(b.activity_photos)
    : existing?.activity_photos || '[]';

  const now = new Date().toISOString();
  const nextReviewStatus =
    isNurseOrDirector && b.review_status === 'approved'
      ? 'approved'
      : b.review_status === 'draft'
      ? 'draft'
      : 'submitted';

  const photosJsonStr = Array.isArray(b.activity_photos)
    ? JSON.stringify(b.activity_photos)
    : typeof existing?.activity_photos === 'string'
    ? existing.activity_photos
    : '[]';

  db.prepare(`
    INSERT INTO care_logs (
      elder_id, date, attendance_status, arrival_time, departure_time,
      temperature, systolic, diastolic, pulse, blood_sugar,
      meal_breakfast, meal_lunch, meal_snack, water_intake, toilet_record,
      nap_status, medication_status, activity_name,
      mood_status, mental_status, physical_observation,
      activity_photos, caregiver_note, caregiver_note_raw, ai_organized_note, ai_confirmed,
      nurse_note, recorded_by, review_status, reviewed_by, reviewed_at, updated_at, updated_by_staff_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(elder_id, date) DO UPDATE SET
      attendance_status = excluded.attendance_status,
      arrival_time = excluded.arrival_time,
      departure_time = excluded.departure_time,
      temperature = excluded.temperature,
      systolic = excluded.systolic,
      diastolic = excluded.diastolic,
      pulse = excluded.pulse,
      blood_sugar = excluded.blood_sugar,
      meal_breakfast = excluded.meal_breakfast,
      meal_lunch = excluded.meal_lunch,
      meal_snack = excluded.meal_snack,
      water_intake = excluded.water_intake,
      toilet_record = excluded.toilet_record,
      nap_status = excluded.nap_status,
      medication_status = excluded.medication_status,
      activity_name = excluded.activity_name,
      mood_status = excluded.mood_status,
      mental_status = excluded.mental_status,
      physical_observation = excluded.physical_observation,
      activity_photos = excluded.activity_photos,
      caregiver_note = excluded.caregiver_note,
      caregiver_note_raw = excluded.caregiver_note_raw,
      ai_organized_note = excluded.ai_organized_note,
      ai_confirmed = excluded.ai_confirmed,
      nurse_note = excluded.nurse_note,
      recorded_by = excluded.recorded_by,
      review_status = excluded.review_status,
      reviewed_by = CASE WHEN excluded.review_status = 'approved' THEN excluded.reviewed_by ELSE care_logs.reviewed_by END,
      reviewed_at = CASE WHEN excluded.review_status = 'approved' THEN excluded.reviewed_at ELSE care_logs.reviewed_at END,
      updated_at = excluded.updated_at,
      updated_by_staff_id = excluded.updated_by_staff_id
  `).run(
    elderId,
    date,
    String(b.attendance_status || '出席'),
    String(b.arrival_time || '08:45'),
    String(b.departure_time || '16:30'),
    b.temperature !== undefined && b.temperature !== '' && b.temperature !== null ? Number(b.temperature) : null,
    b.systolic !== undefined && b.systolic !== '' && b.systolic !== null ? Number(b.systolic) : null,
    b.diastolic !== undefined && b.diastolic !== '' && b.diastolic !== null ? Number(b.diastolic) : null,
    b.pulse !== undefined && b.pulse !== '' && b.pulse !== null ? Number(b.pulse) : null,
    b.blood_sugar !== undefined && b.blood_sugar !== '' && b.blood_sugar !== null ? Number(b.blood_sugar) : null,
    String(b.meal_breakfast || ''),
    String(b.meal_lunch || ''),
    String(b.meal_snack || ''),
    b.water_intake ? Number(b.water_intake) : 0,
    String(b.toilet_record || ''),
    String(b.nap_status || ''),
    String(b.medication_status || ''),
    String(b.activity_name || ''),
    String(b.mood_status || ''),
    String(b.mental_status || ''),
    String(b.physical_observation || ''),
    photosJsonStr,
    String(b.caregiver_note || ''),
    String(b.caregiver_note_raw || (typeof existing?.caregiver_note_raw === 'string' ? existing.caregiver_note_raw : '')),
    String(aiOrganized),
    aiConfirmed,
    String(
      isNurseOrDirector
        ? b.nurse_note ?? (typeof existing?.nurse_note === 'string' ? existing.nurse_note : '')
        : typeof existing?.nurse_note === 'string'
        ? existing.nurse_note
        : ''
    ),
    String(b.recorded_by || req.auth!.name),
    nextReviewStatus,
    nextReviewStatus === 'approved' ? req.auth!.name : null,
    nextReviewStatus === 'approved' ? now : null,
    now,
    req.auth!.staffId ?? null
  );

  const saved = db
    .prepare('SELECT * FROM care_logs WHERE elder_id = ? AND date = ?')
    .get(elderId, date) as Record<string, unknown>;

  logAudit(req.auth, existing ? 'UPDATE_CARE_LOG' : 'CREATE_CARE_LOG', 'care_log', String(saved.id), {
    elder_id: elderId,
    date,
    review_status: nextReviewStatus,
  });

  res.json({
    success: true,
    data: {
      ...saved,
      activity_photos: parseJsonArray<string>(saved.activity_photos as string),
    },
    message: existing ? '已更新該日家庭聯絡簿紀錄' : '每日家庭聯絡簿儲存成功',
  });
});

app.patch(
  '/api/care-logs/:id/review',
  requireAuth,
  requireStaff(['director', 'nurse']),
  (req: AuthenticatedRequest, res) => {
    const logId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM care_logs WHERE id = ?').get(logId) as
      | { id: number; elder_id: number; date: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ success: false, error: '找不到聯絡簿紀錄' });
      return;
    }

    if (!canAccessElder(req.auth!, existing.elder_id)) {
      res.status(403).json({ success: false, error: '權限不足' });
      return;
    }

    const status = req.body?.review_status === 'submitted' ? 'submitted' : 'approved';
    const now = new Date().toISOString();
    db.prepare(
      'UPDATE care_logs SET review_status = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ?'
    ).run(status, status === 'approved' ? req.auth!.name : null, status === 'approved' ? now : null, now, logId);

    logAudit(req.auth, 'APPROVE_CARE_LOG', 'care_log', logId, {
      elder_id: existing.elder_id,
      date: existing.date,
      review_status: status,
    });

    res.json({ success: true, message: status === 'approved' ? '聯絡簿已完成審核' : '已退回待審核狀態' });
  }
);

// ==========================================
// 6. Consultations & Triage Routes (Preserved + Protected)
// ==========================================
app.get('/api/consultations', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  const scope = getAuthorizedElderIds(auth);

  const elderId = req.query.elder_id ? Number(req.query.elder_id) : null;
  const targetRole = typeof req.query.target_role === 'string' ? req.query.target_role : null;
  const status = typeof req.query.status === 'string' ? req.query.status : null;

  if (elderId && !canAccessElder(auth, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您無法檢視此長輩的諮詢紀錄' });
    return;
  }

  let sql = `
    SELECT c.*, e.name as elder_name, e.case_no, e.avatar as elder_avatar,
           (SELECT message FROM consultation_messages WHERE consultation_id = c.id ORDER BY id DESC LIMIT 1) as latest_message,
           (SELECT count(*) FROM consultation_messages WHERE consultation_id = c.id) as message_count,
           (SELECT count(*) FROM consultation_messages WHERE consultation_id = c.id AND is_read = 0 AND sender_type = 'family') as unread_by_staff_count
    FROM consultations c
    JOIN elders e ON c.elder_id = e.id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
    sql += ` AND c.elder_id IN (${scope.map(() => '?').join(',')})`;
    params.push(...scope);
  }

  if (elderId) {
    sql += ' AND c.elder_id = ?';
    params.push(elderId);
  }
  if (targetRole) {
    sql += ' AND c.target_role = ?';
    params.push(targetRole);
  }
  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }

  sql += " ORDER BY CASE WHEN c.status = 'waiting' THEN 0 ELSE 1 END, c.created_at DESC";
  const consultations = db.prepare(sql).all(...params);
  res.json({ success: true, data: consultations });
});

app.get('/api/consultations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const consultationId = Number(req.params.id);
  const consultation = db
    .prepare(`
      SELECT c.*, e.name as elder_name, e.case_no, e.care_level, e.avatar as elder_avatar, e.chronic_diseases
      FROM consultations c
      JOIN elders e ON c.elder_id = e.id
      WHERE c.id = ?
    `)
    .get(consultationId) as Record<string, unknown> | undefined;

  if (!consultation) {
    res.status(404).json({ success: false, error: '找不到諮詢案件' });
    return;
  }

  if (!canAccessElder(req.auth!, Number(consultation.elder_id))) {
    res.status(403).json({ success: false, error: '權限不足：無法檢視其他長輩的諮詢內容' });
    return;
  }

  if (req.auth!.actorType === 'staff') {
    db.prepare('UPDATE consultation_messages SET is_read = 1 WHERE consultation_id = ?').run(consultationId);
  }

  const messages = db
    .prepare('SELECT * FROM consultation_messages WHERE consultation_id = ? ORDER BY created_at ASC, id ASC')
    .all(consultationId);

  const today = new Date().toISOString().split('T')[0];
  const todayLog = db
    .prepare('SELECT * FROM care_logs WHERE elder_id = ? AND date = ?')
    .get(Number(consultation.elder_id), today);

  res.json({
    success: true,
    data: {
      ...consultation,
      messages,
      today_elder_log: todayLog || null,
    },
  });
});

app.post('/api/consultations', requireAuth, (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const elderId = Number(b.elder_id);
  const targetRole = b.target_role;
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const message = typeof b.message === 'string' ? b.message.trim() : '';

  if (!elderId || !['nurse', 'director'].includes(targetRole) || !title || !message) {
    res.status(400).json({
      success: false,
      error: '請完整填寫長輩、詢問對象（主任或護理師）、主旨與問題內容',
    });
    return;
  }

  if (!canAccessElder(req.auth!, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：無法為未綁定之長輩提出諮詢' });
    return;
  }

  const now = new Date().toISOString();
  const staffMember = db
    .prepare('SELECT id FROM staff WHERE role = ? AND is_active = 1 ORDER BY id ASC LIMIT 1')
    .get(targetRole) as { id: number } | undefined;

  const ticketResult = db
    .prepare(`
      INSERT INTO consultations (
        elder_id, target_role, category, title, status, created_by_name, contact_phone, created_at, assigned_staff_id
      ) VALUES (?, ?, ?, ?, 'waiting', ?, ?, ?, ?)
    `)
    .run(
      elderId,
      targetRole,
      b.category || (targetRole === 'nurse' ? '健康身體與用藥' : '行政/請假/交通'),
      title,
      b.created_by_name || req.auth!.name,
      b.contact_phone || '',
      now,
      staffMember?.id ?? null
    );

  const consultationId = Number(ticketResult.lastInsertRowid);

  db.prepare(`
    INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
    VALUES (?, 'family', ?, ?, ?, 0)
  `).run(consultationId, b.created_by_name || req.auth!.name, message, now);

  logAudit(req.auth, 'CREATE_CONSULTATION', 'consultation', consultationId, {
    elder_id: elderId,
    target_role: targetRole,
    title,
  });

  res.status(201).json({
    success: true,
    data: { consultation_id: consultationId },
    message: `您的提問已送出給中心【${targetRole === 'nurse' ? '護理師' : '主任'}】，同仁將儘速在線上為您回覆！`,
  });
});

app.post('/api/consultations/:id/reply', requireAuth, (req: AuthenticatedRequest, res) => {
  const consultationId = Number(req.params.id);
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!message) {
    res.status(400).json({ success: false, error: '回覆內容不可為空' });
    return;
  }

  const consultation = db.prepare('SELECT * FROM consultations WHERE id = ?').get(consultationId) as
    | { id: number; elder_id: number; target_role: 'nurse' | 'director'; title: string; status: string }
    | undefined;

  if (!consultation) {
    res.status(404).json({ success: false, error: '找不到諮詢案件' });
    return;
  }

  if (!canAccessElder(req.auth!, consultation.elder_id)) {
    res.status(403).json({ success: false, error: '權限不足：無法回覆其他長輩的諮詢案件' });
    return;
  }

  // Enforce role triage permissions on staff replies
  if (req.auth!.actorType === 'staff') {
    if (req.auth!.role === 'caregiver') {
      res.status(403).json({ success: false, error: '照服員僅負責日常照護紀錄，諮詢回覆請由護理師或主任處理' });
      return;
    }
    if (req.auth!.role === 'nurse' && consultation.target_role !== 'nurse') {
      res.status(403).json({ success: false, error: '此為主任專區諮詢案件，請由主任處理回覆' });
      return;
    }
  }

  const senderType =
    req.auth!.actorType === 'family' ? 'family' : (req.auth!.role as 'nurse' | 'director');
  const senderName = req.body?.sender_name || req.auth!.name;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(consultationId, senderType, senderName, message, now, senderType === 'family' ? 0 : 1);

  const newStatus = senderType === 'family' ? 'waiting' : 'resolved';
  db.prepare('UPDATE consultations SET status = ?, last_reply_at = ? WHERE id = ?').run(
    newStatus,
    now,
    consultationId
  );

  logAudit(req.auth, 'REPLY_CONSULTATION', 'consultation', consultationId, {
    sender_type: senderType,
    status: newStatus,
  });

  res.json({
    success: true,
    message: '訊息已送出！',
    line_push_sent: {
      recipient_elder_id: consultation.elder_id,
      channel: 'LINE Messaging API / Push Message',
      target:
        senderType === 'family'
          ? `日照中心 ${consultation.target_role === 'nurse' ? '護理師' : '主任'}`
          : '家屬 LINE 帳號',
      preview: `【日照線上聯絡簿通知】${senderName} 回覆了「${consultation.title}」：${message.slice(0, 40)}`,
      timestamp: now,
    },
  });
});

app.patch(
  '/api/consultations/:id/status',
  requireAuth,
  requireStaff(['director', 'nurse']),
  (req: AuthenticatedRequest, res) => {
    const consultationId = Number(req.params.id);
    const status = req.body?.status;

    if (!['waiting', 'in_progress', 'resolved'].includes(status)) {
      res.status(400).json({ success: false, error: '無效的狀態值' });
      return;
    }

    const consultation = db.prepare('SELECT * FROM consultations WHERE id = ?').get(consultationId) as
      | { id: number; elder_id: number; target_role: string }
      | undefined;
    if (!consultation) {
      res.status(404).json({ success: false, error: '找不到諮詢案件' });
      return;
    }

    if (req.auth!.role === 'nurse' && consultation.target_role !== 'nurse') {
      res.status(403).json({ success: false, error: '護理師僅可更新護理師專區案件狀態' });
      return;
    }

    db.prepare('UPDATE consultations SET status = ? WHERE id = ?').run(status, consultationId);
    logAudit(req.auth, 'UPDATE_CONSULTATION_STATUS', 'consultation', consultationId, { status });

    res.json({ success: true, message: '狀態更新成功' });
  }
);

// ==========================================
// 7. Announcements Routes
// ==========================================
app.get('/api/announcements', (_req, res) => {
  const announcements = db
    .prepare('SELECT * FROM announcements ORDER BY is_pinned DESC, published_at DESC, id DESC')
    .all();
  res.json({ success: true, data: announcements });
});

app.post('/api/announcements', requireAuth, requireStaff(['director']), (req: AuthenticatedRequest, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category : '活動通知';
  const isPinned = req.body?.is_pinned ? 1 : 0;

  if (!title || !content) {
    res.status(400).json({ success: false, error: '請填寫公告標題與內容' });
    return;
  }

  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT INTO announcements (title, category, content, is_pinned, published_at, author_name, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(title, category, content, isPinned, today, req.auth!.name, now);

  logAudit(req.auth, 'CREATE_ANNOUNCEMENT', 'announcement', Number(result.lastInsertRowid), { title });
  res.status(201).json({ success: true, message: '中心公告已發布' });
});

app.delete(
  '/api/announcements/:id',
  requireAuth,
  requireStaff(['director']),
  (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    logAudit(req.auth, 'DELETE_ANNOUNCEMENT', 'announcement', id, {});
    res.json({ success: true, message: '公告已刪除' });
  }
);

// ==========================================
// 8. Secure Photos Routes (Private Storage + Signed Access)
// ==========================================
app.get('/api/photos', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  const scope = getAuthorizedElderIds(auth);
  const elderId = req.query.elder_id ? Number(req.query.elder_id) : null;
  const date = typeof req.query.date === 'string' ? req.query.date : null;
  const month = typeof req.query.month === 'string' ? req.query.month : null;

  if (elderId && !canAccessElder(auth, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您無法檢視此長輩的活動照片' });
    return;
  }

  let sql = `
    SELECT p.id, p.elder_id, e.name as elder_name, p.date, p.caption, p.activity_type, p.uploaded_by_name, p.created_at
    FROM photos p
    JOIN elders e ON p.elder_id = e.id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
    sql += ` AND p.elder_id IN (${scope.map(() => '?').join(',')})`;
    params.push(...scope);
  }
  if (elderId) {
    sql += ' AND p.elder_id = ?';
    params.push(elderId);
  }
  if (date) {
    sql += ' AND p.date = ?';
    params.push(date);
  }
  if (month) {
    sql += ' AND substr(p.date, 1, 7) = ?';
    params.push(month);
  }

  sql += ' ORDER BY p.date DESC, p.id DESC';
  const rows = db.prepare(sql).all(...params) as Array<{ id: number; elder_id: number; [k: string]: unknown }>;
  const data = rows.map((row) => attachPhotoSignedUrl(row, req));

  res.json({ success: true, data });
});

app.post('/api/photos', requireAuth, requireStaff(), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const elderId = Number(b.elder_id);
  const date = typeof b.date === 'string' ? b.date.trim() : '';
  const caption = typeof b.caption === 'string' ? b.caption.trim() : '';
  const activityType = typeof b.activity_type === 'string' ? b.activity_type.trim() : '日常活動';
  const files = Array.isArray(b.files) ? b.files : [];

  if (!elderId || !date || files.length === 0) {
    res.status(400).json({ success: false, error: '請選擇長輩、日期與至少一張照片' });
    return;
  }

  if (!canAccessElder(req.auth!, elderId)) {
    res.status(403).json({ success: false, error: '權限不足：您未獲授權為此長輩上傳照片' });
    return;
  }

  const allowedMimes: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };

  const insertedIds: number[] = [];
  const now = new Date().toISOString();

  for (const f of files.slice(0, 10)) {
    const mimeType = typeof f?.mimeType === 'string' ? f.mimeType.toLowerCase() : '';
    const ext = allowedMimes[mimeType];
    const rawBase64 = typeof f?.dataBase64 === 'string' ? f.dataBase64 : '';
    if (!ext || !rawBase64) {
      res.status(400).json({ success: false, error: '僅支援 JPG / PNG / WebP 圖片格式' });
      return;
    }

    const base64Body = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ success: false, error: '單張照片不可超過 8MB' });
      return;
    }

    const fileName = `photo_${elderId}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    const targetPath = getPrivatePhotoFilePath(fileName);
    if (!targetPath) {
      res.status(400).json({ success: false, error: '無效的檔案路徑' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    const itemCaption = typeof f.caption === 'string' && f.caption.trim() ? f.caption.trim() : caption;

    const result = db
      .prepare(`
        INSERT INTO photos (elder_id, date, file_name, mime_type, caption, activity_type, uploaded_by_staff_id, uploaded_by_name, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        elderId,
        date,
        fileName,
        mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        itemCaption,
        activityType,
        req.auth!.staffId ?? null,
        req.auth!.name,
        now
      );

    insertedIds.push(Number(result.lastInsertRowid));
  }

  logAudit(req.auth, 'UPLOAD_PHOTO', 'photo', insertedIds.join(','), {
    elder_id: elderId,
    date,
    count: insertedIds.length,
  });

  res.status(201).json({
    success: true,
    data: { photo_ids: insertedIds },
    message: `成功上傳 ${insertedIds.length} 張安全活動照片`,
  });
});

app.delete('/api/photos/:id', requireAuth, requireStaff(), (req: AuthenticatedRequest, res) => {
  const photoId = Number(req.params.id);
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId) as
    | { id: number; elder_id: number; file_name: string }
    | undefined;

  if (!photo) {
    res.status(404).json({ success: false, error: '找不到照片紀錄' });
    return;
  }

  if (!canAccessElder(req.auth!, photo.elder_id)) {
    res.status(403).json({ success: false, error: '權限不足' });
    return;
  }

  const filePath = getPrivatePhotoFilePath(photo.file_name);
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM photos WHERE id = ?').run(photoId);

  logAudit(req.auth, 'DELETE_PHOTO', 'photo', photoId, { elder_id: photo.elder_id });
  res.json({ success: true, message: '照片已刪除' });
});

// Secure private photo file delivery — NEVER publicly accessible!
app.get('/api/photos/:id/file', (req: AuthenticatedRequest, res) => {
  const photoId = Number(req.params.id);
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId) as
    | { id: number; elder_id: number; file_name: string; mime_type: string }
    | undefined;

  if (!photo) {
    res.status(404).json({ success: false, error: '找不到照片' });
    return;
  }

  let authorized = false;
  const authHeader = req.headers.authorization || '';
  const mediaTokenStr = typeof req.query.media_token === 'string' ? req.query.media_token : '';

  if (mediaTokenStr) {
    const mediaPayload = verifyMediaToken(mediaTokenStr);
    if (
      mediaPayload &&
      mediaPayload.photoId === photo.id &&
      mediaPayload.elderId === photo.elder_id
    ) {
      authorized = canAccessElder(
        {
          actorType: mediaPayload.actorType,
          staffId: mediaPayload.staffId,
          lineUserId: mediaPayload.lineUserId,
          name: '',
          exp: mediaPayload.exp,
        },
        photo.elder_id
      );
    }
  } else if (authHeader.startsWith('Bearer ')) {
    const payload = verifySessionToken(authHeader.slice(7).trim());
    if (payload && canAccessElder(payload, photo.elder_id)) {
      authorized = true;
    }
  }

  if (!authorized) {
    res.status(403).json({ success: false, error: '照片為受保護資料，未經授權不可存取' });
    return;
  }

  const filePath = getPrivatePhotoFilePath(photo.file_name);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).json({ success: false, error: '照片檔案遺失' });
    return;
  }

  res.setHeader('Content-Type', photo.mime_type || 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=300');
  fs.createReadStream(filePath).pipe(res);
});

// ==========================================
// 9. Server-Side AI Text Organizer (Gemini API)
// ==========================================
app.post('/api/ai/organize-note', requireAuth, requireStaff(), async (req: AuthenticatedRequest, res) => {
  const elderId = Number(req.body?.elder_id);
  const rawText = typeof req.body?.raw_text === 'string' ? req.body.raw_text.trim() : '';

  if (!elderId || !rawText) {
    res.status(400).json({ success: false, error: '請先選擇長輩並輸入照服員原始觀察文字' });
    return;
  }

  if (!canAccessElder(req.auth!, elderId)) {
    res.status(403).json({ success: false, error: '權限不足' });
    return;
  }

  const elder = db.prepare('SELECT name FROM elders WHERE id = ?').get(elderId) as
    | { name: string }
    | undefined;
  if (!elder) {
    res.status(404).json({ success: false, error: '找不到長輩資料' });
    return;
  }

  try {
    const organizedText = await organizeCaregiverNote({
      elderName: elder.name,
      rawText,
      activityName: typeof req.body?.activity_name === 'string' ? req.body.activity_name : undefined,
      moodStatus: typeof req.body?.mood_status === 'string' ? req.body.mood_status : undefined,
      mealLunch: typeof req.body?.meal_lunch === 'string' ? req.body.meal_lunch : undefined,
    });

    logAudit(req.auth, 'AI_ORGANIZE_NOTE', 'elder', elderId, {
      raw_length: rawText.length,
      organized_length: organizedText.length,
    });

    res.json({
      success: true,
      data: {
        raw_text: rawText,
        organized_text: organizedText,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI 文字整理失敗';
    res.status(502).json({ success: false, error: message });
  }
});

// ==========================================
// 10. Dashboard Stats, Audit Logs & PDF Report Data
// ==========================================
app.get('/api/stats', requireAuth, requireStaff(), (req: AuthenticatedRequest, res) => {
  const today = new Date().toISOString().split('T')[0];
  const scope = getAuthorizedElderIds(req.auth!);

  let elderFilterSql = "status = 'active'";
  const elderParams: number[] = [];
  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({
        success: true,
        data: {
          waiting_nurse_count: 0,
          waiting_director_count: 0,
          total_resolved_count: 0,
          total_elders: 0,
          today_logs_completed: 0,
          today_logs_pending: 0,
          today_consultations_count: 0,
          today_date: today,
        },
      });
      return;
    }
    elderFilterSql += ` AND id IN (${scope.map(() => '?').join(',')})`;
    elderParams.push(...scope);
  }

  const totalElders = (
    db.prepare(`SELECT count(*) as c FROM elders WHERE ${elderFilterSql}`).get(...elderParams) as { c: number }
  ).c;

  let logWhere = 'date = ?';
  const logParams: Array<string | number> = [today];
  if (scope !== 'all') {
    logWhere += ` AND elder_id IN (${scope.map(() => '?').join(',')})`;
    logParams.push(...scope);
  }

  const todayLogs = (
    db.prepare(`SELECT count(*) as c FROM care_logs WHERE ${logWhere}`).get(...logParams) as { c: number }
  ).c;

  const waitingNurse = (
    db
      .prepare("SELECT count(*) as c FROM consultations WHERE target_role = 'nurse' AND status = 'waiting'")
      .get() as { c: number }
  ).c;
  const waitingDirector = (
    db
      .prepare("SELECT count(*) as c FROM consultations WHERE target_role = 'director' AND status = 'waiting'")
      .get() as { c: number }
  ).c;
  const totalResolved = (
    db.prepare("SELECT count(*) as c FROM consultations WHERE status = 'resolved'").get() as { c: number }
  ).c;
  const todayConsultations = (
    db
      .prepare('SELECT count(*) as c FROM consultations WHERE substr(created_at, 1, 10) = ?')
      .get(today) as { c: number }
  ).c;

  res.json({
    success: true,
    data: {
      waiting_nurse_count: waitingNurse,
      waiting_director_count: waitingDirector,
      total_resolved_count: totalResolved,
      total_elders: totalElders,
      today_logs_completed: todayLogs,
      today_logs_pending: Math.max(0, totalElders - todayLogs),
      today_consultations_count: todayConsultations,
      today_date: today,
    },
  });
});

app.get('/api/audit-logs', requireAuth, requireStaff(['director']), (req, res) => {
  const limit = Math.min(100, Number(req.query.limit || 40));
  const logs = db
    .prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?')
    .all(limit);
  res.json({ success: true, data: logs });
});

app.get('/api/reports/data', requireAuth, requireStaff(), (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  const scope = getAuthorizedElderIds(auth);
  const reportType = typeof req.query.type === 'string' ? req.query.type : 'daily';
  const elderId = req.query.elder_id ? Number(req.query.elder_id) : null;
  const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];
  const month = typeof req.query.month === 'string' ? req.query.month : date.slice(0, 7);
  const from = typeof req.query.from === 'string' ? req.query.from : `${month}-01`;
  const to = typeof req.query.to === 'string' ? req.query.to : date;

  if (elderId && !canAccessElder(auth, elderId)) {
    res.status(403).json({ success: false, error: '權限不足' });
    return;
  }

  let logSql = `
    SELECT c.*, e.name as elder_name, e.case_no, e.care_level, e.emergency_contact_name, e.dietary_notes, e.care_notes
    FROM care_logs c
    JOIN elders e ON c.elder_id = e.id
    WHERE 1=1
  `;
  const logParams: Array<string | number> = [];

  if (scope !== 'all') {
    if (scope.length === 0) {
      res.json({ success: true, data: { logs: [], photos: [], summary: {} } });
      return;
    }
    logSql += ` AND c.elder_id IN (${scope.map(() => '?').join(',')})`;
    logParams.push(...scope);
  }
  if (elderId) {
    logSql += ' AND c.elder_id = ?';
    logParams.push(elderId);
  }

  if (reportType === 'daily') {
    logSql += ' AND c.date = ?';
    logParams.push(date);
  } else if (reportType === 'monthly') {
    logSql += ' AND substr(c.date, 1, 7) = ?';
    logParams.push(month);
  } else {
    logSql += ' AND c.date >= ? AND c.date <= ?';
    logParams.push(from, to);
  }

  logSql += ' ORDER BY c.date DESC, e.id ASC';
  const logs = db.prepare(logSql).all(...logParams);

  // Photos query matching the report period
  let photoSql = `
    SELECT p.id, p.elder_id, e.name as elder_name, p.date, p.caption, p.activity_type, p.uploaded_by_name, p.created_at
    FROM photos p
    JOIN elders e ON p.elder_id = e.id
    WHERE 1=1
  `;
  const photoParams: Array<string | number> = [];
  if (scope !== 'all') {
    photoSql += ` AND p.elder_id IN (${scope.map(() => '?').join(',')})`;
    photoParams.push(...scope);
  }
  if (elderId) {
    photoSql += ' AND p.elder_id = ?';
    photoParams.push(elderId);
  }
  if (reportType === 'daily') {
    photoSql += ' AND p.date = ?';
    photoParams.push(date);
  } else if (reportType === 'monthly') {
    photoSql += ' AND substr(p.date, 1, 7) = ?';
    photoParams.push(month);
  } else {
    photoSql += ' AND p.date >= ? AND p.date <= ?';
    photoParams.push(from, to);
  }
  photoSql += ' ORDER BY p.date DESC, p.id DESC';

  const photoRows = db.prepare(photoSql).all(...photoParams) as Array<{
    id: number;
    elder_id: number;
    [k: string]: unknown;
  }>;
  const photos = photoRows.map((p) => attachPhotoSignedUrl(p, req));

  res.json({
    success: true,
    data: {
      report_type: reportType,
      generated_at: new Date().toISOString(),
      generated_by: auth.name,
      logs,
      photos,
    },
  });
});

// ==========================================
// 11. Vite Middleware / Production Static Serving
// ==========================================
async function startServer() {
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
    app.use('/liff', express.static(distDir));
    app.use('/admin', express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ success: false, error: 'API route not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const onListening = () => {
    console.log(`Daycare Contact Book V2.0 running on http://localhost:${PORT}`);
    if (process.env.OPEN_BROWSER === '1' && process.platform === 'win32') {
      try {
        spawn('cmd', ['/c', 'start', '', `http://localhost:${PORT}`], {
          detached: true,
          stdio: 'ignore',
        }).unref();
      } catch {
        // Ignore browser launch errors
      }
    }
  };

  const server =
    process.platform === 'win32'
      ? app.listen(PORT, onListening)
      : app.listen(PORT, '0.0.0.0', onListening);

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[錯誤] Port ${PORT} 已被其他程式佔用，請先關閉原本開啟的視窗或更換 PORT。`);
    } else {
      console.error('[錯誤] 伺服器啟動失敗:', err);
    }
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

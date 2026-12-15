import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads', 'photos');
export const DB_PATH = path.resolve(DATA_DIR, 'daycare.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

function columnExists(table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return cols.some((c) => c.name === column);
}

function addColumnIfMissing(table: string, column: string, definition: string): void {
  if (!columnExists(table, column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function ensurePrivateSeedPhoto(sourceRelative: string, destFilename: string): string {
  const destPath = path.resolve(UPLOADS_DIR, destFilename);
  if (!fs.existsSync(destPath)) {
    const srcPath = path.resolve(process.cwd(), sourceRelative);
    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
  return destFilename;
}

export function initDatabase(): void {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // 1. Original V1.0 base tables (preserved 100%)
  db.exec(`
    CREATE TABLE IF NOT EXISTS elders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      gender TEXT,
      birth_date TEXT,
      case_no TEXT UNIQUE,
      care_level TEXT,
      emergency_contact_name TEXT,
      emergency_contact_phone TEXT,
      family_relationship TEXT,
      line_user_id TEXT,
      avatar TEXT,
      chronic_diseases TEXT
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      role_title TEXT NOT NULL,
      avatar TEXT,
      phone TEXT
    );

    CREATE TABLE IF NOT EXISTS care_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      elder_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      attendance_status TEXT DEFAULT '出席',
      arrival_time TEXT,
      departure_time TEXT,
      temperature REAL,
      systolic INTEGER,
      diastolic INTEGER,
      pulse INTEGER,
      blood_sugar INTEGER,
      meal_breakfast TEXT,
      meal_lunch TEXT,
      water_intake INTEGER DEFAULT 0,
      toilet_record TEXT,
      nap_status TEXT,
      medication_status TEXT,
      activity_name TEXT,
      activity_photos TEXT,
      caregiver_note TEXT,
      nurse_note TEXT,
      recorded_by TEXT,
      UNIQUE(elder_id, date)
    );

    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      elder_id INTEGER NOT NULL,
      target_role TEXT NOT NULL,
      category TEXT,
      title TEXT NOT NULL,
      status TEXT DEFAULT 'waiting',
      created_by_name TEXT,
      contact_phone TEXT,
      created_at TEXT,
      last_reply_at TEXT,
      assigned_staff_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS consultation_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consultation_id INTEGER NOT NULL,
      sender_type TEXT NOT NULL,
      sender_name TEXT,
      message TEXT NOT NULL,
      created_at TEXT,
      is_read INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      content TEXT NOT NULL,
      is_pinned INTEGER DEFAULT 0,
      published_at TEXT
    );
  `);

  // 2. V2.0 Migration tracking & new tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      applied_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      elder_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT DEFAULT 'image/jpeg',
      caption TEXT DEFAULT '',
      activity_type TEXT DEFAULT '日常活動',
      uploaded_by_staff_id INTEGER,
      uploaded_by_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_type TEXT NOT NULL,
      actor_id INTEGER,
      actor_name TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      target_type TEXT,
      target_id TEXT,
      detail TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // 3. Idempotent V2.0 column migrations on existing tables
  addColumnIfMissing('elders', 'service_start_date', "TEXT DEFAULT ''");
  addColumnIfMissing('elders', 'dietary_notes', "TEXT DEFAULT ''");
  addColumnIfMissing('elders', 'care_notes', "TEXT DEFAULT ''");
  addColumnIfMissing('elders', 'notes', "TEXT DEFAULT ''");
  addColumnIfMissing('elders', 'status', "TEXT DEFAULT 'active'");
  addColumnIfMissing('elders', 'updated_at', "TEXT DEFAULT ''");

  addColumnIfMissing('staff', 'username', 'TEXT');
  addColumnIfMissing('staff', 'password_hash', 'TEXT');
  addColumnIfMissing('staff', 'authorized_elder_ids', 'TEXT');
  addColumnIfMissing('staff', 'is_active', 'INTEGER DEFAULT 1');

  addColumnIfMissing('care_logs', 'meal_snack', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'mood_status', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'mental_status', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'physical_observation', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'caregiver_note_raw', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'ai_organized_note', "TEXT DEFAULT ''");
  addColumnIfMissing('care_logs', 'ai_confirmed', 'INTEGER DEFAULT 0');
  addColumnIfMissing('care_logs', 'review_status', "TEXT DEFAULT 'submitted'");
  addColumnIfMissing('care_logs', 'reviewed_by', 'TEXT');
  addColumnIfMissing('care_logs', 'reviewed_at', 'TEXT');
  addColumnIfMissing('care_logs', 'updated_at', 'TEXT');
  addColumnIfMissing('care_logs', 'updated_by_staff_id', 'INTEGER');

  addColumnIfMissing('announcements', 'author_name', "TEXT DEFAULT '日照行政團隊'");
  addColumnIfMissing('announcements', 'updated_at', 'TEXT');

  const migrationName = 'v2_0_schema_upgrade';
  const existingMig = db.prepare('SELECT id FROM migrations WHERE name = ?').get(migrationName);
  if (!existingMig) {
    db.prepare('INSERT INTO migrations (name, applied_at) VALUES (?, ?)').run(
      migrationName,
      new Date().toISOString()
    );
  }

  seedInitialData();
}

function seedInitialData(): void {
  const elderCount = (db.prepare('SELECT count(*) as c FROM elders').get() as { c: number }).c;
  const today = new Date().toISOString().split('T')[0];
  const yesterdayDate = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const twoDaysAgoDate = new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0];

  if (elderCount === 0) {
    const insertElder = db.prepare(`
      INSERT INTO elders (
        name, gender, birth_date, case_no, care_level,
        emergency_contact_name, emergency_contact_phone, family_relationship,
        line_user_id, avatar, chronic_diseases,
        service_start_date, dietary_notes, care_notes, notes, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `);

    const now = new Date().toISOString();
    insertElder.run(
      '陳建國',
      '男',
      '1947-05-12',
      'DC-2024-001',
      'CMS 第 4 級',
      '陳子豪',
      '0912-345-678',
      '長子',
      'U_family_chen_001',
      '/src/assets/images/elder_avatar_chen_1797252779181.jpg',
      '高血壓、輕度退化性關節炎',
      '2024-03-15',
      '軟質飲食、少鹽少油、飯後溫水 150ml',
      '上下樓梯需旁人輕扶，午後喜聽台語老歌',
      '每周二固定上午 08:30 搭中心第一班交通車',
      now
    );

    insertElder.run(
      '林秀琴',
      '女',
      '1950-09-23',
      'DC-2024-002',
      'CMS 第 3 級',
      '林淑芬',
      '0928-765-432',
      '長女',
      'U_family_lin_002',
      '/src/assets/images/elder_avatar_lin_1797252779603.jpg',
      '第 2 型糖尿病、輕微白內障',
      '2024-06-01',
      '糖尿病控制餐、禁含糖飲料、點心改無糖豆漿或低糖水果',
      '餐前 15 分鐘需護理師核對血糖與用藥，喜愛園藝手作',
      '家屬偏好週五下午接回',
      now
    );

    insertElder.run(
      '王大明',
      '男',
      '1944-11-08',
      'DC-2024-003',
      'CMS 第 5 級',
      '王志明',
      '0933-888-899',
      '次子',
      'U_family_wang_003',
      '/src/assets/images/elder_avatar_wang_1797252781352.jpg',
      '輕度失智症、心律不整',
      '2025-01-10',
      '細碎軟食、需提醒小口慢嚥、避免堅硬食物',
      '午休後偶有定向感混淆，需要親切引導與陪伴',
      '配戴防走失手環，家屬週末會接回住處',
      now
    );
  }

  const staffCount = (db.prepare('SELECT count(*) as c FROM staff').get() as { c: number }).c;
  if (staffCount === 0) {
    const insertStaff = db.prepare(`
      INSERT INTO staff (name, role, role_title, username, avatar, phone, authorized_elder_ids, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertStaff.run('黃秀惠', 'director', '日照中心主任', 'director', '黃', '02-2700-1001', null);
    insertStaff.run('林佳穎', 'nurse', '專職護理師', 'nurse', '林', '02-2700-1002', JSON.stringify([1, 2, 3]));
    insertStaff.run('陳雅婷', 'caregiver', '資深照服員', 'caregiver', '陳', '02-2700-1003', JSON.stringify([1, 2, 3]));
  } else {
    // Ensure existing staff rows have usernames & authorized_elder_ids populated
    const allStaff = db.prepare('SELECT id, role, username, authorized_elder_ids FROM staff').all() as Array<{
      id: number;
      role: string;
      username: string | null;
      authorized_elder_ids: string | null;
    }>;
    for (const s of allStaff) {
      if (!s.username) {
        const defaultUser = s.role === 'director' ? 'director' : s.role === 'nurse' ? 'nurse' : `caregiver${s.id}`;
        db.prepare('UPDATE staff SET username = ? WHERE id = ?').run(defaultUser, s.id);
      }
      if (s.role !== 'director' && !s.authorized_elder_ids) {
        db.prepare('UPDATE staff SET authorized_elder_ids = ? WHERE id = ?').run(JSON.stringify([1, 2, 3]), s.id);
      }
    }
  }

  const logCount = (db.prepare('SELECT count(*) as c FROM care_logs').get() as { c: number }).c;
  if (logCount === 0) {
    const insertLog = db.prepare(`
      INSERT INTO care_logs (
        elder_id, date, attendance_status, arrival_time, departure_time,
        temperature, systolic, diastolic, pulse, blood_sugar,
        meal_breakfast, meal_lunch, meal_snack, water_intake, toilet_record,
        nap_status, medication_status, activity_name,
        mood_status, mental_status, physical_observation,
        activity_photos, caregiver_note, caregiver_note_raw, ai_organized_note, ai_confirmed,
        nurse_note, recorded_by, review_status, reviewed_by, reviewed_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();

    // Today - Elder 1 (approved)
    insertLog.run(
      1, today, '出席', '08:40', '16:30',
      36.5, 128, 78, 74, 108,
      '在家已用完', '全部吃完（軟質香菇肉燥飯、清燙青菜）', '紅豆紫米粥半碗', 1350, '小便 4 次正常，午後順暢排便 1 次',
      '午休熟睡約 50 分鐘', '早中藥已由護理師核對服用完成', '懷舊金曲歡唱與節奏拍手操',
      '愉快開朗', '精神飽滿、專注力佳', '今日血壓平穩，步態穩健，膝關節無不適主訴',
      '[]',
      '陳阿公今日非常投入懷舊金曲歡唱活動，還主動帶唱《望春風》，午休安穩，飲水達標。',
      '阿公今天唱歌很開心還帶唱望春風，飯都有吃完，水喝夠，午覺睡得好。',
      '陳阿公今日非常投入懷舊金曲歡唱活動，還主動帶唱《望春風》，午休安穩，飲水達標。',
      1,
      '上午血壓 128/78 mmHg 穩定，餐後服藥無異常。',
      '陳雅婷 (資深照服員)', 'approved', '黃秀惠 (日照中心主任)', now, now
    );

    // Today - Elder 2 (submitted, waiting review)
    insertLog.run(
      2, today, '出席', '08:55', '16:30',
      36.6, 134, 82, 78, 126,
      '無糖豆漿與全麥吐司', '吃 8 成（五穀飯、清蒸鱸魚、花椰菜）', '無糖綠茶與芭樂 3 片', 1200, '小便 3 次正常',
      '午休安靜閉目養神 40 分鐘', '餐前血糖正常，降血糖藥物已核對服用', '園藝輔療：多肉植物組盆',
      '溫和專注', '精神穩定、互動良好', '飯前血糖 126 mg/dL 屬控制範圍，雙手精細動作協調佳',
      '[]',
      '林阿嬤今日很仔細修剪多肉植物並幫小盆栽取名字，與鄰座阿嬤分享技巧，食慾良好。',
      '阿嬤今天種多肉很認真還取名字，跟旁邊阿嬤聊得很開心，吃飯八成。',
      '林阿嬤今日很仔細修剪多肉植物並幫小盆栽取名字，與鄰座阿嬤分享技巧，食慾良好。',
      1,
      '血糖維持穩定，提醒回家後晚餐配合低醣飲食。',
      '陳雅婷 (資深照服員)', 'submitted', null, null, now
    );

    // Yesterday & 2 days ago history for Elder 1, 2, 3
    insertLog.run(
      1, yesterdayDate, '出席', '08:45', '16:30',
      36.4, 132, 80, 72, 112,
      '在家已用完', '吃 9 成（南瓜雞肉炊飯、炒時蔬）', '蘋果泥一份', 1250, '小便 4 次正常',
      '午休 45 分鐘', '按時服藥完成', '園藝輔療：香草植物認識與觸覺體驗',
      '心情平穩', '精神佳', '活動參與度高，主動聞迷迭香並回憶早期務農經驗',
      '[]',
      '陳阿公昨日參與園藝活動十分投入，下午主動多喝一杯溫開水。',
      '阿公昨天種花草很專心，下午多喝了一杯水。',
      '陳阿公昨日參與園藝活動十分投入，下午主動多喝一杯溫開水。',
      1,
      '生命徵象平穩。',
      '陳雅婷 (資深照服員)', 'approved', '林佳穎 (專職護理師)', now, now
    );

    insertLog.run(
      1, twoDaysAgoDate, '出席', '08:50', '16:30',
      36.5, 130, 79, 75, 105,
      '在家已用完', '全部吃完', '芋頭西米露少糖', 1300, '小便 3 次、排便 1 次',
      '午休 60 分鐘', '按時服藥完成', '手部肌力彈力帶運動',
      '神情愉悅', '精神良好', '上肢伸展配合度佳，無喘促情形',
      '[]',
      '彈性帶伸展操動作標準，與同桌長輩有說有笑。',
      '做彈力帶運動動作很標準，跟大家聊得很開心。',
      '彈性帶伸展操動作標準，與同桌長輩有說有笑。',
      1,
      '運動前後心跳正常。',
      '陳雅婷 (資深照服員)', 'approved', '林佳穎 (專職護理師)', now, now
    );

    insertLog.run(
      2, yesterdayDate, '出席', '08:50', '16:30',
      36.5, 136, 84, 76, 131,
      '在家已用完', '全部吃完', '無糖優格', 1150, '小便 4 次',
      '午休 40 分鐘', '餐前用藥完成', '懷舊音樂律動',
      '開心放鬆', '精神佳', '雙腳踏步節奏穩定',
      '[]',
      '阿嬤昨日音樂律動全程笑臉盈盈，體力良好。',
      '阿嬤昨天跟著音樂擺動很開心。',
      '阿嬤昨日音樂律動全程笑臉盈盈，體力良好。',
      1,
      '血壓略高於平常少許，下午復測已回穩至 128/78。',
      '陳雅婷 (資深照服員)', 'approved', '林佳穎 (專職護理師)', now, now
    );

    insertLog.run(
      3, yesterdayDate, '出席', '09:05', '16:20',
      36.3, 124, 76, 68, 102,
      '稀飯與肉鬆', '吃 7 成（細碎絞肉飯、蒸蛋）', '香蕉泥半份', 950, '小便 3 次正常',
      '午休 55 分鐘', '早中藥已核對服用', '色彩配對認知桌遊',
      '安穩溫順', '午後略顯疲倦，經陪伴後回穩', '進食吞嚥順暢，無嗆咳情形',
      '[]',
      '王阿公在引導下完成色彩配對卡，午後午睡後精神恢復良好。',
      '王阿公配對卡有完成，中午睡醒精神好多了。',
      '王阿公在引導下完成色彩配對卡，午後午睡後精神恢復良好。',
      1,
      '心律規則 68 次/分，持續留意飲水量。',
      '陳雅婷 (資深照服員)', 'approved', '林佳穎 (專職護理師)', now, now
    );
  }

  // Seed private photos (stored outside public/ in data/uploads/photos/)
  const photoCount = (db.prepare('SELECT count(*) as c FROM photos').get() as { c: number }).c;
  if (photoCount === 0) {
    const f1 = ensurePrivateSeedPhoto(
      'src/assets/images/activity_singing_1797252782385.jpg',
      'seed_activity_singing.jpg'
    );
    const f2 = ensurePrivateSeedPhoto(
      'src/assets/images/activity_gardening_1797252781804.jpg',
      'seed_activity_gardening.jpg'
    );
    const now = new Date().toISOString();
    const insertPhoto = db.prepare(`
      INSERT INTO photos (elder_id, date, file_name, mime_type, caption, activity_type, uploaded_by_staff_id, uploaded_by_name, created_at)
      VALUES (?, ?, ?, 'image/jpeg', ?, ?, 3, '陳雅婷 (資深照服員)', ?)
    `);
    insertPhoto.run(1, today, f1, '上午懷舊金曲歡唱，陳阿公開心拍手合唱', '音樂輔療', now);
    insertPhoto.run(1, yesterdayDate, f2, '園藝輔療課程，觀察香草植物並協助澆水', '園藝輔療', now);
    insertPhoto.run(2, today, f2, '林阿嬤細心照料多肉植物組盆', '園藝輔療', now);
    insertPhoto.run(2, yesterdayDate, f1, '音樂律動活動中與大家一同打節拍', '音樂輔療', now);
  }

  // Seed consultations
  const consultCount = (db.prepare('SELECT count(*) as c FROM consultations').get() as { c: number }).c;
  if (consultCount === 0) {
    const now = new Date().toISOString();
    const earlier = new Date(Date.now() - 3600000 * 3).toISOString();

    const t1 = db.prepare(`
      INSERT INTO consultations (
        elder_id, target_role, category, title, status, created_by_name, contact_phone, created_at, assigned_staff_id
      ) VALUES (?, ?, ?, ?, 'waiting', ?, ?, ?, ?)
    `).run(1, 'nurse', '健康身體與用藥', '阿公昨晚睡前左膝略感痠痛，想確認今日步態狀況', '陳子豪 (長子)', '0912-345-678', earlier, 2);

    db.prepare(`
      INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
      VALUES (?, 'family', '陳子豪 (長子)', '護理師您好，爸爸昨晚反映左膝蓋有一點痠緊，我們有先幫他貼藥布。今天在中心走路或做伸展操時還好嗎？謝謝您！', ?, 0)
    `).run(Number(t1.lastInsertRowid), earlier);

    const t2 = db.prepare(`
      INSERT INTO consultations (
        elder_id, target_role, category, title, status, created_by_name, contact_phone, created_at, assigned_staff_id
      ) VALUES (?, ?, ?, ?, 'waiting', ?, ?, ?, ?)
    `).run(2, 'director', '行政/請假/交通', '本週五下午家屬將提前接回，協助取消去程以外交通車', '林淑芬 (長女)', '0928-765-432', earlier, 1);

    db.prepare(`
      INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
      VALUES (?, 'family', '林淑芬 (長女)', '黃主任您好，這週五 15:30 我剛好在附近辦事，想直接到中心接媽媽回家，當天下午回程的交通車可以先取消，再麻煩登記！', ?, 0)
    `).run(Number(t2.lastInsertRowid), earlier);

    const t3 = db.prepare(`
      INSERT INTO consultations (
        elder_id, target_role, category, title, status, created_by_name, contact_phone, created_at, last_reply_at, assigned_staff_id
      ) VALUES (?, ?, ?, ?, 'resolved', ?, ?, ?, ?, ?)
    `).run(1, 'nurse', '健康身體與用藥', '請問最近降血壓藥服用時間是否有調整？', '陳子豪 (長子)', '0912-345-678', yesterdayDate + 'T09:30:00.000Z', yesterdayDate + 'T11:15:00.000Z', 2);

    const t3Id = Number(t3.lastInsertRowid);
    db.prepare(`
      INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
      VALUES (?, 'family', '陳子豪 (長子)', '請問護理師，爸爸上午的降壓藥還是維持飯後服用嗎？', ?, 1)
    `).run(t3Id, yesterdayDate + 'T09:30:00.000Z');
    db.prepare(`
      INSERT INTO consultation_messages (consultation_id, sender_type, sender_name, message, created_at, is_read)
      VALUES (?, 'nurse', '林佳穎 (專職護理師)', '子豪先生您好，目前依醫囑仍維持早餐飯後與午餐後各一次，今日量測血壓 128/78 mmHg 非常穩定，請放心！', ?, 1)
    `).run(t3Id, yesterdayDate + 'T11:15:00.000Z');
  }

  // Seed announcements
  const annCount = (db.prepare('SELECT count(*) as c FROM announcements').get() as { c: number }).c;
  if (annCount === 0) {
    const insertAnn = db.prepare(`
      INSERT INTO announcements (title, category, content, is_pinned, published_at, author_name, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    insertAnn.run(
      '本月長者季節性流感疫苗接種意願調查與注意事項',
      '健康衛教',
      '本中心將於下週三上午邀請合作醫療團隊入所協助流感疫苗接種，請家屬確認長輩近期健康狀況並於週一前透過線上諮詢回覆同意意願。',
      1,
      today,
      '黃秀惠 (日照中心主任)',
      now
    );
    insertAnn.run(
      '春季親子園藝手作茶會活動邀請',
      '活動通知',
      '誠摯邀請各位家屬下週六上午 09:30 至 11:30 蒞臨中心，與長輩共同體驗多肉植物組盆與暖心茶點交流時光。',
      0,
      yesterdayDate,
      '黃秀惠 (日照中心主任)',
      now
    );
    insertAnn.run(
      '日照中心交通車接送時間冬季微調說明',
      '機構重要訊息',
      '因早晚氣溫較低，各路線交通車將提前約 5 分鐘聯繫家屬準備，請協助長輩備妥保暖外套與防滑鞋款。',
      0,
      twoDaysAgoDate,
      '黃秀惠 (日照中心主任)',
      now
    );
  }
}

export function getPrivatePhotoFilePath(fileName: string): string | null {
  const safeBase = path.basename(fileName);
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function getRandomHexId(): string {
  return crypto.randomBytes(12).toString('hex');
}

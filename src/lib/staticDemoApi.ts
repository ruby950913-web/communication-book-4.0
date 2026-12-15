import type {
  Announcement,
  AuditLog,
  CareLog,
  Consultation,
  ConsultationMessage,
  DashboardStats,
  Elder,
  SecurePhoto,
  StaffMember,
} from '../shared/types';
import type { ApiResponse } from './api';

const STORAGE_KEY = 'daycare_static_demo_db_v2';

interface StaticDemoPhoto extends SecurePhoto {
  data_url: string;
}

interface StaticDemoStore {
  staffPasscode: string | null;
  elders: Elder[];
  staff: StaffMember[];
  careLogs: CareLog[];
  consultations: Consultation[];
  messages: ConsultationMessage[];
  announcements: Announcement[];
  photos: StaticDemoPhoto[];
  auditLogs: AuditLog[];
  nextIds: {
    elder: number;
    staff: number;
    careLog: number;
    consultation: number;
    message: number;
    announcement: number;
    photo: number;
    audit: number;
  };
}

function assetPath(rel: string): string {
  return `./src/assets/images/${rel}`;
}

function createInitialStore(): StaticDemoStore {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0];
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 3600000 * 3).toISOString();

  return {
    staffPasscode: null,
    elders: [
      {
        id: 1,
        name: '陳建國',
        gender: '男',
        birth_date: '1947-05-12',
        case_no: 'DC-2024-001',
        care_level: 'CMS 第 4 級',
        emergency_contact_name: '陳子豪',
        emergency_contact_phone: '0912-345-678',
        family_relationship: '長子',
        line_user_id: 'U_family_chen_001',
        avatar: assetPath('elder_avatar_chen_1797252779181.jpg'),
        chronic_diseases: '高血壓、輕度退化性關節炎',
        service_start_date: '2024-03-15',
        dietary_notes: '軟質飲食、少鹽少油、飯後溫水 150ml',
        care_notes: '上下樓梯需旁人輕扶，午後喜聽台語老歌',
        notes: '每周二固定上午 08:30 搭中心第一班交通車',
        status: 'active',
        updated_at: now,
      },
      {
        id: 2,
        name: '林秀琴',
        gender: '女',
        birth_date: '1950-09-23',
        case_no: 'DC-2024-002',
        care_level: 'CMS 第 3 級',
        emergency_contact_name: '林淑芬',
        emergency_contact_phone: '0928-765-432',
        family_relationship: '長女',
        line_user_id: 'U_family_lin_002',
        avatar: assetPath('elder_avatar_lin_1797252779603.jpg'),
        chronic_diseases: '第 2 型糖尿病、輕微白內障',
        service_start_date: '2024-06-01',
        dietary_notes: '糖尿病控制餐、禁含糖飲料、點心改無糖豆漿或低糖水果',
        care_notes: '餐前 15 分鐘需護理師核對血糖與用藥，喜愛園藝手作',
        notes: '家屬偏好週五下午接回',
        status: 'active',
        updated_at: now,
      },
      {
        id: 3,
        name: '王大明',
        gender: '男',
        birth_date: '1944-11-08',
        case_no: 'DC-2024-003',
        care_level: 'CMS 第 5 級',
        emergency_contact_name: '王志明',
        emergency_contact_phone: '0933-888-899',
        family_relationship: '次子',
        line_user_id: 'U_family_wang_003',
        avatar: assetPath('elder_avatar_wang_1797252781352.jpg'),
        chronic_diseases: '輕度失智症、心律不整',
        service_start_date: '2025-01-10',
        dietary_notes: '細碎軟食、需提醒小口慢嚥、避免堅硬食物',
        care_notes: '午休後偶有定向感混淆，需要親切引導與陪伴',
        notes: '配戴防走失手環，家屬週末會接回住處',
        status: 'active',
        updated_at: now,
      },
    ],
    staff: [
      {
        id: 1,
        name: '黃秀惠',
        role: 'director',
        role_title: '日照中心主任',
        username: 'director',
        avatar: '黃',
        phone: '02-2700-1001',
        authorized_elder_ids: null,
        is_active: 1,
      },
      {
        id: 2,
        name: '林佳穎',
        role: 'nurse',
        role_title: '專職護理師',
        username: 'nurse',
        avatar: '林',
        phone: '02-2700-1002',
        authorized_elder_ids: [1, 2, 3],
        is_active: 1,
      },
      {
        id: 3,
        name: '陳雅婷',
        role: 'caregiver',
        role_title: '資深照服員',
        username: 'caregiver',
        avatar: '陳',
        phone: '02-2700-1003',
        authorized_elder_ids: [1, 2, 3],
        is_active: 1,
      },
    ],
    careLogs: [
      {
        id: 1,
        elder_id: 1,
        date: today,
        attendance_status: '出席',
        arrival_time: '08:40',
        departure_time: '16:30',
        temperature: 36.5,
        systolic: 128,
        diastolic: 78,
        pulse: 74,
        blood_sugar: 108,
        meal_breakfast: '在家已用完',
        meal_lunch: '全部吃完（軟質香菇肉燥飯、清燙青菜）',
        meal_snack: '紅豆紫米粥半碗',
        water_intake: 1350,
        toilet_record: '小便 4 次正常，午後順暢排便 1 次',
        nap_status: '午休熟睡約 50 分鐘',
        medication_status: '早中藥已由護理師核對服用完成',
        activity_name: '懷舊金曲歡唱與節奏拍手操',
        mood_status: '愉快開朗',
        mental_status: '精神飽滿、專注力佳',
        physical_observation: '今日血壓平穩，步態穩健，膝關節無不適主訴',
        activity_photos: [],
        caregiver_note: '陳阿公今日非常投入懷舊金曲歡唱活動，還主動帶唱《望春風》，午休安穩，飲水達標。',
        caregiver_note_raw: '阿公今天唱歌很開心還帶唱望春風，飯都有吃完，水喝夠，午覺睡得好。',
        ai_organized_note: '陳阿公今日非常投入懷舊金曲歡唱活動，還主動帶唱《望春風》，午休安穩，飲水達標。',
        ai_confirmed: 1,
        nurse_note: '上午血壓 128/78 mmHg 穩定，餐後服藥無異常。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'approved',
        reviewed_by: '黃秀惠 (日照中心主任)',
        reviewed_at: now,
        updated_at: now,
      },
      {
        id: 2,
        elder_id: 2,
        date: today,
        attendance_status: '出席',
        arrival_time: '08:55',
        departure_time: '16:30',
        temperature: 36.6,
        systolic: 134,
        diastolic: 82,
        pulse: 78,
        blood_sugar: 126,
        meal_breakfast: '無糖豆漿與全麥吐司',
        meal_lunch: '吃 8 成（五穀飯、清蒸鱸魚、花椰菜）',
        meal_snack: '無糖綠茶與芭樂 3 片',
        water_intake: 1200,
        toilet_record: '小便 3 次正常',
        nap_status: '午休安靜閉目養神 40 分鐘',
        medication_status: '餐前血糖正常，降血糖藥物已核對服用',
        activity_name: '園藝輔療：多肉植物組盆',
        mood_status: '溫和專注',
        mental_status: '精神穩定、互動良好',
        physical_observation: '飯前血糖 126 mg/dL 屬控制範圍，雙手精細動作協調佳',
        activity_photos: [],
        caregiver_note: '林阿嬤今日很仔細修剪多肉植物並幫小盆栽取名字，與鄰座阿嬤分享技巧，食慾良好。',
        caregiver_note_raw: '阿嬤今天種多肉很認真還取名字，跟旁邊阿嬤聊得很開心，吃飯八成。',
        ai_organized_note: '林阿嬤今日很仔細修剪多肉植物並幫小盆栽取名字，與鄰座阿嬤分享技巧，食慾良好。',
        ai_confirmed: 1,
        nurse_note: '血糖維持穩定，提醒回家後晚餐配合低醣飲食。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'submitted',
        reviewed_by: null,
        reviewed_at: null,
        updated_at: now,
      },
      {
        id: 3,
        elder_id: 1,
        date: yesterday,
        attendance_status: '出席',
        arrival_time: '08:45',
        departure_time: '16:30',
        temperature: 36.4,
        systolic: 132,
        diastolic: 80,
        pulse: 72,
        blood_sugar: 112,
        meal_breakfast: '在家已用完',
        meal_lunch: '吃 9 成（南瓜雞肉炊飯、炒時蔬）',
        meal_snack: '蘋果泥一份',
        water_intake: 1250,
        toilet_record: '小便 4 次正常',
        nap_status: '午休 45 分鐘',
        medication_status: '按時服藥完成',
        activity_name: '園藝輔療：香草植物認識與觸覺體驗',
        mood_status: '心情平穩',
        mental_status: '精神佳',
        physical_observation: '活動參與度高，主動聞迷迭香並回憶早期務農經驗',
        activity_photos: [],
        caregiver_note: '陳阿公昨日參與園藝活動十分投入，下午主動多喝一杯溫開水。',
        caregiver_note_raw: '阿公昨天種花草很專心，下午多喝了一杯水。',
        ai_organized_note: '陳阿公昨日參與園藝活動十分投入，下午主動多喝一杯溫開水。',
        ai_confirmed: 1,
        nurse_note: '生命徵象平穩。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'approved',
        reviewed_by: '林佳穎 (專職護理師)',
        reviewed_at: now,
        updated_at: now,
      },
      {
        id: 4,
        elder_id: 1,
        date: twoDaysAgo,
        attendance_status: '出席',
        arrival_time: '08:50',
        departure_time: '16:30',
        temperature: 36.5,
        systolic: 130,
        diastolic: 79,
        pulse: 75,
        blood_sugar: 105,
        meal_breakfast: '在家已用完',
        meal_lunch: '全部吃完',
        meal_snack: '芋頭西米露少糖',
        water_intake: 1300,
        toilet_record: '小便 3 次、排便 1 次',
        nap_status: '午休 60 分鐘',
        medication_status: '按時服藥完成',
        activity_name: '手部肌力彈力帶運動',
        mood_status: '神情愉悅',
        mental_status: '精神良好',
        physical_observation: '上肢伸展配合度佳，無喘促情形',
        activity_photos: [],
        caregiver_note: '彈性帶伸展操動作標準，與同桌長輩有說有笑。',
        caregiver_note_raw: '做彈力帶運動動作很標準，跟大家聊得很開心。',
        ai_organized_note: '彈性帶伸展操動作標準，與同桌長輩有說有笑。',
        ai_confirmed: 1,
        nurse_note: '運動前後心跳正常。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'approved',
        reviewed_by: '林佳穎 (專職護理師)',
        reviewed_at: now,
        updated_at: now,
      },
      {
        id: 5,
        elder_id: 2,
        date: yesterday,
        attendance_status: '出席',
        arrival_time: '08:50',
        departure_time: '16:30',
        temperature: 36.5,
        systolic: 136,
        diastolic: 84,
        pulse: 76,
        blood_sugar: 131,
        meal_breakfast: '在家已用完',
        meal_lunch: '全部吃完',
        meal_snack: '無糖優格',
        water_intake: 1150,
        toilet_record: '小便 4 次',
        nap_status: '午休 40 分鐘',
        medication_status: '餐前用藥完成',
        activity_name: '懷舊音樂律動',
        mood_status: '開心放鬆',
        mental_status: '精神佳',
        physical_observation: '雙腳踏步節奏穩定',
        activity_photos: [],
        caregiver_note: '阿嬤昨日音樂律動全程笑臉盈盈，體力良好。',
        caregiver_note_raw: '阿嬤昨天跟著音樂擺動很開心。',
        ai_organized_note: '阿嬤昨日音樂律動全程笑臉盈盈，體力良好。',
        ai_confirmed: 1,
        nurse_note: '血壓略高於平常少許，下午復測已回穩至 128/78。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'approved',
        reviewed_by: '林佳穎 (專職護理師)',
        reviewed_at: now,
        updated_at: now,
      },
      {
        id: 6,
        elder_id: 3,
        date: yesterday,
        attendance_status: '出席',
        arrival_time: '09:05',
        departure_time: '16:20',
        temperature: 36.3,
        systolic: 124,
        diastolic: 76,
        pulse: 68,
        blood_sugar: 102,
        meal_breakfast: '稀飯與肉鬆',
        meal_lunch: '吃 7 成（細碎絞肉飯、蒸蛋）',
        meal_snack: '香蕉泥半份',
        water_intake: 950,
        toilet_record: '小便 3 次正常',
        nap_status: '午休 55 分鐘',
        medication_status: '早中藥已核對服用',
        activity_name: '色彩配對認知桌遊',
        mood_status: '安穩溫順',
        mental_status: '午後略顯疲倦，經陪伴後回穩',
        physical_observation: '進食吞嚥順暢，無嗆咳情形',
        activity_photos: [],
        caregiver_note: '王阿公在引導下完成色彩配對卡，午後午睡後精神恢復良好。',
        caregiver_note_raw: '王阿公配對卡有完成，中午睡醒精神好多了。',
        ai_organized_note: '王阿公在引導下完成色彩配對卡，午後午睡後精神恢復良好。',
        ai_confirmed: 1,
        nurse_note: '心律規則 68 次/分，持續留意飲水量。',
        recorded_by: '陳雅婷 (資深照服員)',
        review_status: 'approved',
        reviewed_by: '林佳穎 (專職護理師)',
        reviewed_at: now,
        updated_at: now,
      },
    ],
    consultations: [
      {
        id: 1,
        elder_id: 1,
        target_role: 'nurse',
        category: '健康身體與用藥',
        title: '阿公昨晚睡前左膝略感痠痛，想確認今日步態狀況',
        status: 'waiting',
        created_by_name: '陳子豪 (長子)',
        contact_phone: '0912-345-678',
        created_at: earlier,
        assigned_staff_id: 2,
      },
      {
        id: 2,
        elder_id: 2,
        target_role: 'director',
        category: '行政/請假/交通',
        title: '本週五下午家屬將提前接回，協助取消去程以外交通車',
        status: 'waiting',
        created_by_name: '林淑芬 (長女)',
        contact_phone: '0928-765-432',
        created_at: earlier,
        assigned_staff_id: 1,
      },
      {
        id: 3,
        elder_id: 1,
        target_role: 'nurse',
        category: '健康身體與用藥',
        title: '請問最近降血壓藥服用時間是否有調整？',
        status: 'resolved',
        created_by_name: '陳子豪 (長子)',
        contact_phone: '0912-345-678',
        created_at: `${yesterday}T09:30:00.000Z`,
        last_reply_at: `${yesterday}T11:15:00.000Z`,
        assigned_staff_id: 2,
      },
    ],
    messages: [
      {
        id: 1,
        consultation_id: 1,
        sender_type: 'family',
        sender_name: '陳子豪 (長子)',
        message: '護理師您好，爸爸昨晚反映左膝蓋有一點痠緊，我們有先幫他貼藥布。今天在中心走路或做伸展操時還好嗎？謝謝您！',
        created_at: earlier,
        is_read: 0,
      },
      {
        id: 2,
        consultation_id: 2,
        sender_type: 'family',
        sender_name: '林淑芬 (長女)',
        message: '黃主任您好，這週五 15:30 我剛好在附近辦事，想直接到中心接媽媽回家，當天下午回程的交通車可以先取消，再麻煩登記！',
        created_at: earlier,
        is_read: 0,
      },
      {
        id: 3,
        consultation_id: 3,
        sender_type: 'family',
        sender_name: '陳子豪 (長子)',
        message: '請問護理師，爸爸上午的降壓藥還是維持飯後服用嗎？',
        created_at: `${yesterday}T09:30:00.000Z`,
        is_read: 1,
      },
      {
        id: 4,
        consultation_id: 3,
        sender_type: 'nurse',
        sender_name: '林佳穎 (專職護理師)',
        message: '子豪先生您好，目前依醫囑仍維持早餐飯後與午餐後各一次，今日量測血壓 128/78 mmHg 非常穩定，請放心！',
        created_at: `${yesterday}T11:15:00.000Z`,
        is_read: 1,
      },
    ],
    announcements: [
      {
        id: 1,
        title: '本月長者季節性流感疫苗接種意願調查與注意事項',
        category: '健康衛教',
        content: '本中心將於下週三上午邀請合作醫療團隊入所協助流感疫苗接種，請家屬確認長輩近期健康狀況並於週一前透過線上諮詢回覆同意意願。',
        is_pinned: 1,
        published_at: today,
        author_name: '黃秀惠 (日照中心主任)',
      },
      {
        id: 2,
        title: '春季親子園藝手作茶會活動邀請',
        category: '活動通知',
        content: '誠摯邀請各位家屬下週六上午 09:30 至 11:30 蒞臨中心，與長輩共同體驗多肉植物組盆與暖心茶點交流時光。',
        is_pinned: 0,
        published_at: yesterday,
        author_name: '黃秀惠 (日照中心主任)',
      },
      {
        id: 3,
        title: '日照中心交通車接送時間冬季微調說明',
        category: '機構重要訊息',
        content: '因早晚氣溫較低，各路線交通車將提前約 5 分鐘聯繫家屬準備，請協助長輩備妥保暖外套與防滑鞋款。',
        is_pinned: 0,
        published_at: twoDaysAgo,
        author_name: '黃秀惠 (日照中心主任)',
      },
    ],
    photos: [
      {
        id: 1,
        elder_id: 1,
        elder_name: '陳建國',
        date: today,
        caption: '上午懷舊金曲歡唱，陳阿公開心拍手合唱',
        activity_type: '音樂輔療',
        uploaded_by_name: '陳雅婷 (資深照服員)',
        created_at: now,
        data_url: assetPath('activity_singing_1797252782385.jpg'),
        signed_url: assetPath('activity_singing_1797252782385.jpg'),
      },
      {
        id: 2,
        elder_id: 1,
        elder_name: '陳建國',
        date: yesterday,
        caption: '園藝輔療課程，觀察香草植物並協助澆水',
        activity_type: '園藝輔療',
        uploaded_by_name: '陳雅婷 (資深照服員)',
        created_at: now,
        data_url: assetPath('activity_gardening_1797252781804.jpg'),
        signed_url: assetPath('activity_gardening_1797252781804.jpg'),
      },
      {
        id: 3,
        elder_id: 2,
        elder_name: '林秀琴',
        date: today,
        caption: '林阿嬤細心照料多肉植物組盆',
        activity_type: '園藝輔療',
        uploaded_by_name: '陳雅婷 (資深照服員)',
        created_at: now,
        data_url: assetPath('activity_gardening_1797252781804.jpg'),
        signed_url: assetPath('activity_gardening_1797252781804.jpg'),
      },
      {
        id: 4,
        elder_id: 2,
        elder_name: '林秀琴',
        date: yesterday,
        caption: '音樂律動活動中與大家一同打節拍',
        activity_type: '音樂輔療',
        uploaded_by_name: '陳雅婷 (資深照服員)',
        created_at: now,
        data_url: assetPath('activity_singing_1797252782385.jpg'),
        signed_url: assetPath('activity_singing_1797252782385.jpg'),
      },
    ],
    auditLogs: [
      {
        id: 1,
        actor_type: 'staff',
        actor_id: 1,
        actor_name: '黃秀惠',
        actor_role: 'director',
        action: 'STATIC_DEMO_INIT',
        target_type: 'system',
        target_id: 'github-pages',
        detail: '已載入前端離線示範資料庫',
        created_at: now,
      },
    ],
    nextIds: {
      elder: 4,
      staff: 4,
      careLog: 7,
      consultation: 4,
      message: 5,
      announcement: 4,
      photo: 5,
      audit: 2,
    },
  };
}

let memoryFallbackStore: StaticDemoStore | null = null;

function loadStore(): StaticDemoStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StaticDemoStore;
      memoryFallbackStore = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read failure on file://
  }
  if (memoryFallbackStore) {
    return memoryFallbackStore;
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: StaticDemoStore): void {
  memoryFallbackStore = store;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota or file:// SecurityError
  }
}

interface ParsedStaticSession {
  actorType: 'staff' | 'family';
  staffId?: number;
  lineUserId?: string;
}

function parseToken(token: string | null): ParsedStaticSession | null {
  if (!token || !token.startsWith('static:')) return null;
  try {
    return JSON.parse(token.slice('static:'.length)) as ParsedStaticSession;
  } catch {
    return null;
  }
}

function makeToken(session: ParsedStaticSession): string {
  return `static:${JSON.stringify(session)}`;
}

function getAllowedElderIds(store: StaticDemoStore, session: ParsedStaticSession | null): number[] | 'all' {
  if (!session) return [];
  if (session.actorType === 'family') {
    return store.elders.filter((e) => e.line_user_id === session.lineUserId).map((e) => e.id);
  }
  const staff = store.staff.find((s) => s.id === session.staffId);
  if (!staff) return [];
  if (staff.role === 'director' || staff.authorized_elder_ids === null) return 'all';
  return staff.authorized_elder_ids;
}

function canAccess(store: StaticDemoStore, session: ParsedStaticSession | null, elderId: number): boolean {
  const scope = getAllowedElderIds(store, session);
  return scope === 'all' || scope.includes(elderId);
}

function enrichCareLog(store: StaticDemoStore, log: CareLog): CareLog {
  const elder = store.elders.find((e) => e.id === log.elder_id);
  return {
    ...log,
    elder_name: elder?.name || log.elder_name,
    case_no: elder?.case_no || log.case_no,
    elder_avatar: elder?.avatar || log.elder_avatar,
    care_level: elder?.care_level || log.care_level,
  };
}

function enrichConsultation(store: StaticDemoStore, c: Consultation): Consultation {
  const elder = store.elders.find((e) => e.id === c.elder_id);
  const msgs = store.messages.filter((m) => m.consultation_id === c.id);
  const latest = msgs[msgs.length - 1];
  const unread = msgs.filter((m) => m.sender_type === 'family' && m.is_read === 0).length;
  return {
    ...c,
    elder_name: elder?.name,
    case_no: elder?.case_no,
    care_level: elder?.care_level,
    elder_avatar: elder?.avatar,
    chronic_diseases: elder?.chronic_diseases,
    latest_message: latest?.message || null,
    message_count: msgs.length,
    unread_by_staff_count: unread,
  };
}

export async function handleStaticApiRequest<T>(
  rawPath: string,
  options: RequestInit = {},
  token: string | null = null
): Promise<ApiResponse<T>> {
  const url = new URL(rawPath, 'https://static.local');
  const pathname = url.pathname;
  const method = (options.method || 'GET').toUpperCase();
  const body =
    typeof options.body === 'string' && options.body.trim().length > 0
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {};

  const store = loadStore();
  const session = parseToken(token);
  const currentStaff =
    session?.actorType === 'staff' ? store.staff.find((s) => s.id === session.staffId) : undefined;
  const today = new Date().toISOString().split('T')[0];

  if (pathname === '/api/health') {
    return { success: true, data: { status: 'static-demo' } as T };
  }

  if (pathname === '/api/auth/bootstrap-status') {
    return {
      success: true,
      data: {
        needs_bootstrap: !store.staffPasscode,
        env_passcode_configured: false,
      } as T,
    };
  }

  if (pathname === '/api/auth/bootstrap' && method === 'POST') {
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6) {
      return { success: false, error: '請設定至少 6 個字元的工作人員初始登入密碼。' };
    }
    store.staffPasscode = passcode;
    saveStore(store);
    return { success: true, message: '初始密碼設定完成，請選擇角色帳號並登入。' };
  }

  if (pathname === '/api/auth/staff/login' && method === 'POST') {
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    const member = store.staff.find((s) => s.username === username && s.is_active === 1);
    if (!member) {
      return { success: false, error: '找不到此工作人員帳號或帳號已停用' };
    }
    if (store.staffPasscode && password !== store.staffPasscode) {
      return { success: false, error: '登入密碼不正確，請重新確認' };
    }
    if (!store.staffPasscode && password.length < 1) {
      return { success: false, error: '請輸入登入密碼' };
    }
    return {
      success: true,
      data: {
        token: makeToken({ actorType: 'staff', staffId: member.id }),
        staff: member,
      } as T,
    };
  }

  if (pathname === '/api/liff/profiles') {
    const list = store.elders
      .filter((e) => e.status === 'active' && Boolean(e.line_user_id))
      .map((e) => ({
        line_user_id: e.line_user_id,
        elder_name: e.name,
        case_no: e.case_no,
        contact_name: e.emergency_contact_name,
        family_relationship: e.family_relationship,
        phone_hint_last4: e.emergency_contact_phone.replace(/\D/g, '').slice(-4),
      }));
    return { success: true, data: list as T };
  }

  if (pathname === '/api/liff/login' && method === 'POST') {
    const lineId = typeof body.line_user_id === 'string' ? body.line_user_id.trim() : '';
    const last4 = typeof body.phone_last4 === 'string' ? body.phone_last4.trim() : '';
    const matched = store.elders.filter(
      (e) =>
        e.line_user_id === lineId &&
        e.emergency_contact_phone.replace(/\D/g, '').endsWith(last4)
    );
    if (matched.length === 0) {
      return { success: false, error: 'LINE 帳號或緊急聯絡電話末四碼驗證失敗' };
    }
    return {
      success: true,
      data: {
        token: makeToken({ actorType: 'family', lineUserId: lineId }),
        line_user_id: lineId,
        display_name: `${matched[0].emergency_contact_name} (${matched[0].family_relationship})`,
        elders: matched,
      } as T,
    };
  }

  if (pathname === '/api/liff/bind' && method === 'POST') {
    const elderName = typeof body.elder_name === 'string' ? body.elder_name.trim() : '';
    const phone = typeof body.emergency_contact_phone === 'string' ? body.emergency_contact_phone.trim() : '';
    const lineId = typeof body.line_user_id === 'string' ? body.line_user_id.trim() : '';
    const digits = phone.replace(/\D/g, '');
    const target = store.elders.find(
      (e) => e.name === elderName && e.emergency_contact_phone.replace(/\D/g, '') === digits
    );
    if (!target) {
      return { success: false, error: '查無吻合的長輩姓名與緊急聯絡電話，請洽中心確認建檔資料' };
    }
    target.line_user_id = lineId;
    saveStore(store);
    return {
      success: true,
      data: {
        token: makeToken({ actorType: 'family', lineUserId: lineId }),
        line_user_id: lineId,
        display_name: `${target.emergency_contact_name} (${target.family_relationship})`,
        elders: store.elders.filter((e) => e.line_user_id === lineId),
      } as T,
    };
  }

  if (pathname === '/api/announcements' && method === 'GET') {
    const list = [...store.announcements].sort((a, b) =>
      b.is_pinned !== a.is_pinned ? b.is_pinned - a.is_pinned : b.published_at.localeCompare(a.published_at)
    );
    return { success: true, data: list as T };
  }

  if (!session) {
    return { success: false, error: '請先完成身分驗證登入' };
  }

  if (pathname === '/api/elders' && method === 'GET') {
    const scope = getAllowedElderIds(store, session);
    const list = store.elders.filter((e) => scope === 'all' || scope.includes(e.id));
    return { success: true, data: list as T };
  }

  const elderIdMatch = pathname.match(/^\/api\/elders\/(\d+)$/);
  if (elderIdMatch && method === 'GET') {
    const id = Number(elderIdMatch[1]);
    const elder = store.elders.find((e) => e.id === id);
    if (!elder || !canAccess(store, session, id)) {
      return { success: false, error: '找不到長輩資料或權限不足' };
    }
    const rawLog = store.careLogs.find((l) => l.elder_id === id && l.date === today) || null;
    return {
      success: true,
      data: {
        ...elder,
        today_log: rawLog ? enrichCareLog(store, rawLog) : null,
      } as T,
    };
  }

  if (pathname === '/api/elders' && method === 'POST') {
    if (currentStaff?.role !== 'director') return { success: false, error: '僅主任可新增長輩資料' };
    const created: Elder = {
      id: store.nextIds.elder++,
      name: String(body.name || ''),
      gender: String(body.gender || '男'),
      birth_date: String(body.birth_date || ''),
      case_no: String(body.case_no || `DC-${Date.now()}`),
      care_level: String(body.care_level || 'CMS 第 3 級'),
      emergency_contact_name: String(body.emergency_contact_name || ''),
      emergency_contact_phone: String(body.emergency_contact_phone || ''),
      family_relationship: String(body.family_relationship || '家屬'),
      line_user_id: body.line_user_id ? String(body.line_user_id) : null,
      avatar: String(body.avatar || assetPath('elder_avatar_chen_1797252779181.jpg')),
      chronic_diseases: String(body.chronic_diseases || ''),
      service_start_date: String(body.service_start_date || today),
      dietary_notes: String(body.dietary_notes || ''),
      care_notes: String(body.care_notes || ''),
      notes: String(body.notes || ''),
      status: (body.status as 'active' | 'inactive') || 'active',
      updated_at: new Date().toISOString(),
    };
    store.elders.push(created);
    saveStore(store);
    return { success: true, data: created as T, message: '長輩資料新增成功' };
  }

  if (elderIdMatch && method === 'PUT') {
    if (currentStaff?.role !== 'director') return { success: false, error: '僅主任可修改長輩資料' };
    const id = Number(elderIdMatch[1]);
    const idx = store.elders.findIndex((e) => e.id === id);
    if (idx === -1) return { success: false, error: '找不到長輩資料' };
    store.elders[idx] = { ...store.elders[idx], ...body, id, updated_at: new Date().toISOString() } as Elder;
    saveStore(store);
    return { success: true, data: store.elders[idx] as T, message: '長輩資料更新成功' };
  }

  if (pathname === '/api/staff' && method === 'GET') {
    return { success: true, data: store.staff as T };
  }

  if (pathname === '/api/staff' && method === 'POST') {
    if (currentStaff?.role !== 'director') return { success: false, error: '僅主任可新增工作人員' };
    const created: StaffMember = {
      id: store.nextIds.staff++,
      name: String(body.name || ''),
      role: (body.role as StaffMember['role']) || 'caregiver',
      role_title: String(body.role_title || '照服員'),
      username: String(body.username || `staff${store.nextIds.staff}`),
      avatar: String(body.name || '員').slice(0, 1),
      phone: String(body.phone || ''),
      authorized_elder_ids: Array.isArray(body.authorized_elder_ids)
        ? (body.authorized_elder_ids as number[])
        : null,
      is_active: 1,
    };
    store.staff.push(created);
    saveStore(store);
    return { success: true, data: created as T, message: '工作人員新增成功' };
  }

  const staffIdMatch = pathname.match(/^\/api\/staff\/(\d+)$/);
  if (staffIdMatch && method === 'PUT') {
    if (currentStaff?.role !== 'director') return { success: false, error: '僅主任可修改工作人員資料' };
    const id = Number(staffIdMatch[1]);
    const idx = store.staff.findIndex((s) => s.id === id);
    if (idx === -1) return { success: false, error: '找不到工作人員' };
    store.staff[idx] = { ...store.staff[idx], ...body, id } as StaffMember;
    saveStore(store);
    return { success: true, data: store.staff[idx] as T, message: '工作人員資料更新成功' };
  }

  if (pathname === '/api/care-logs' && method === 'GET') {
    const scope = getAllowedElderIds(store, session);
    const elderId = url.searchParams.get('elder_id') ? Number(url.searchParams.get('elder_id')) : null;
    const date = url.searchParams.get('date');
    const month = url.searchParams.get('month');
    const list = store.careLogs
      .filter((l) => (scope === 'all' || scope.includes(l.elder_id)))
      .filter((l) => (!elderId || l.elder_id === elderId))
      .filter((l) => (!date || l.date === date))
      .filter((l) => (!month || l.date.startsWith(month)))
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((l) => enrichCareLog(store, l));
    return { success: true, data: list as T };
  }

  if (pathname === '/api/care-logs' && method === 'POST') {
    const elderId = Number(body.elder_id);
    const date = String(body.date || today);
    const now = new Date().toISOString();
    const existingIdx = store.careLogs.findIndex((l) => l.elder_id === elderId && l.date === date);
    if (existingIdx !== -1) {
      store.careLogs[existingIdx] = {
        ...store.careLogs[existingIdx],
        ...body,
        elder_id: elderId,
        date,
        recorded_by: `${currentStaff?.name || '照服員'} (${currentStaff?.role_title || ''})`,
        updated_at: now,
      } as CareLog;
      saveStore(store);
      return {
        success: true,
        data: enrichCareLog(store, store.careLogs[existingIdx]) as T,
        message: '已更新該日家庭聯絡簿紀錄',
      };
    }
    const created: CareLog = {
      id: store.nextIds.careLog++,
      elder_id: elderId,
      date,
      attendance_status: String(body.attendance_status || '出席'),
      arrival_time: String(body.arrival_time || '08:45'),
      departure_time: String(body.departure_time || '16:30'),
      temperature: body.temperature ? Number(body.temperature) : null,
      systolic: body.systolic ? Number(body.systolic) : null,
      diastolic: body.diastolic ? Number(body.diastolic) : null,
      pulse: body.pulse ? Number(body.pulse) : null,
      blood_sugar: body.blood_sugar ? Number(body.blood_sugar) : null,
      meal_breakfast: String(body.meal_breakfast || ''),
      meal_lunch: String(body.meal_lunch || ''),
      meal_snack: String(body.meal_snack || ''),
      water_intake: Number(body.water_intake || 0),
      toilet_record: String(body.toilet_record || ''),
      nap_status: String(body.nap_status || ''),
      medication_status: String(body.medication_status || ''),
      activity_name: String(body.activity_name || ''),
      mood_status: String(body.mood_status || ''),
      mental_status: String(body.mental_status || ''),
      physical_observation: String(body.physical_observation || ''),
      activity_photos: [],
      caregiver_note: String(body.caregiver_note || ''),
      caregiver_note_raw: String(body.caregiver_note_raw || ''),
      ai_organized_note: String(body.ai_organized_note || ''),
      ai_confirmed: Number(body.ai_confirmed || 0),
      nurse_note: String(body.nurse_note || ''),
      recorded_by: `${currentStaff?.name || '照服員'} (${currentStaff?.role_title || ''})`,
      review_status: (body.review_status as CareLog['review_status']) || 'submitted',
      reviewed_by: null,
      reviewed_at: null,
      updated_at: now,
    };
    store.careLogs.push(created);
    saveStore(store);
    return {
      success: true,
      data: enrichCareLog(store, created) as T,
      message: '每日家庭聯絡簿儲存成功',
    };
  }

  const reviewMatch = pathname.match(/^\/api\/care-logs\/(\d+)\/review$/);
  if (reviewMatch && method === 'PATCH') {
    const id = Number(reviewMatch[1]);
    const log = store.careLogs.find((l) => l.id === id);
    if (!log) return { success: false, error: '找不到聯絡簿紀錄' };
    const status = body.review_status === 'submitted' ? 'submitted' : 'approved';
    log.review_status = status;
    log.reviewed_by = status === 'approved' ? currentStaff?.name || '審核人員' : null;
    log.reviewed_at = status === 'approved' ? new Date().toISOString() : null;
    saveStore(store);
    return { success: true, message: status === 'approved' ? '聯絡簿已完成審核' : '已退回待審核狀態' };
  }

  if (pathname === '/api/consultations' && method === 'GET') {
    const scope = getAllowedElderIds(store, session);
    const elderId = url.searchParams.get('elder_id') ? Number(url.searchParams.get('elder_id')) : null;
    const targetRole = url.searchParams.get('target_role');
    const status = url.searchParams.get('status');
    const list = store.consultations
      .filter((c) => scope === 'all' || scope.includes(c.elder_id))
      .filter((c) => (!elderId || c.elder_id === elderId))
      .filter((c) => (!targetRole || c.target_role === targetRole))
      .filter((c) => (!status || c.status === status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((c) => enrichConsultation(store, c));
    return { success: true, data: list as T };
  }

  const consultIdMatch = pathname.match(/^\/api\/consultations\/(\d+)$/);
  if (consultIdMatch && method === 'GET') {
    const id = Number(consultIdMatch[1]);
    const item = store.consultations.find((c) => c.id === id);
    if (!item || !canAccess(store, session, item.elder_id)) {
      return { success: false, error: '找不到諮詢紀錄' };
    }
    if (session.actorType === 'staff') {
      store.messages.forEach((m) => {
        if (m.consultation_id === id && m.sender_type === 'family') m.is_read = 1;
      });
      saveStore(store);
    }
    const msgs = store.messages.filter((m) => m.consultation_id === id);
    return {
      success: true,
      data: {
        ...enrichConsultation(store, item),
        messages: msgs,
      } as T,
    };
  }

  if (pathname === '/api/consultations' && method === 'POST') {
    const elderId = Number(body.elder_id);
    const elder = store.elders.find((e) => e.id === elderId);
    const now = new Date().toISOString();
    const targetRole = body.target_role === 'director' ? 'director' : 'nurse';
    const created: Consultation = {
      id: store.nextIds.consultation++,
      elder_id: elderId,
      target_role: targetRole,
      category: String(body.category || (targetRole === 'director' ? '行政/請假/交通' : '健康身體與用藥')),
      title: String(body.title || '家屬線上提問'),
      status: 'waiting',
      created_by_name: String(body.created_by_name || elder?.emergency_contact_name || '家屬'),
      contact_phone: String(body.contact_phone || elder?.emergency_contact_phone || ''),
      created_at: now,
      assigned_staff_id: targetRole === 'director' ? 1 : 2,
    };
    store.consultations.push(created);
    store.messages.push({
      id: store.nextIds.message++,
      consultation_id: created.id,
      sender_type: 'family',
      sender_name: created.created_by_name,
      message: String(body.message || created.title),
      created_at: now,
      is_read: 0,
    });
    saveStore(store);
    return {
      success: true,
      data: enrichConsultation(store, created) as T,
      message: `提問已自動分派至${targetRole === 'director' ? '主任' : '護理師'}專區`,
    };
  }

  const consultReplyMatch = pathname.match(/^\/api\/consultations\/(\d+)\/reply$/);
  if (consultReplyMatch && method === 'POST') {
    const id = Number(consultReplyMatch[1]);
    const item = store.consultations.find((c) => c.id === id);
    if (!item) return { success: false, error: '找不到諮詢案件' };
    const now = new Date().toISOString();
    const senderType =
      session.actorType === 'family' ? 'family' : (currentStaff?.role || 'nurse');
    const senderName =
      session.actorType === 'family'
        ? String(body.sender_name || item.created_by_name)
        : `${currentStaff?.name || '工作人員'} (${currentStaff?.role_title || ''})`;
    const msg: ConsultationMessage = {
      id: store.nextIds.message++,
      consultation_id: id,
      sender_type: senderType,
      sender_name: senderName,
      message: String(body.message || ''),
      created_at: now,
      is_read: senderType === 'family' ? 0 : 1,
    };
    store.messages.push(msg);
    item.last_reply_at = now;
    if (senderType === 'family') {
      item.status = 'waiting';
    } else if (body.mark_resolved !== false) {
      item.status = 'resolved';
    }
    saveStore(store);
    return {
      success: true,
      data: msg as T,
      line_push_sent:
        senderType !== 'family'
          ? {
              recipient_elder_id: item.elder_id,
              channel: 'LINE LIFF 通知模擬',
              target: item.created_by_name,
              preview: msg.message,
              timestamp: now,
            }
          : undefined,
    };
  }

  const consultStatusMatch = pathname.match(/^\/api\/consultations\/(\d+)\/status$/);
  if (consultStatusMatch && method === 'PATCH') {
    const id = Number(consultStatusMatch[1]);
    const item = store.consultations.find((c) => c.id === id);
    if (!item) return { success: false, error: '找不到諮詢案件' };
    item.status = (body.status as Consultation['status']) || 'resolved';
    saveStore(store);
    return { success: true, message: '狀態更新成功' };
  }

  if (pathname === '/api/announcements' && method === 'POST') {
    if (currentStaff?.role !== 'director') return { success: false, error: '僅主任可發布公告' };
    const created: Announcement = {
      id: store.nextIds.announcement++,
      title: String(body.title || ''),
      category: String(body.category || '活動通知'),
      content: String(body.content || ''),
      is_pinned: body.is_pinned ? 1 : 0,
      published_at: today,
      author_name: `${currentStaff.name} (${currentStaff.role_title})`,
    };
    store.announcements.unshift(created);
    saveStore(store);
    return { success: true, data: created as T, message: '中心公告發布成功' };
  }

  const annDeleteMatch = pathname.match(/^\/api\/announcements\/(\d+)$/);
  if (annDeleteMatch && method === 'DELETE') {
    const id = Number(annDeleteMatch[1]);
    store.announcements = store.announcements.filter((a) => a.id !== id);
    saveStore(store);
    return { success: true, message: '公告已刪除' };
  }

  if (pathname === '/api/photos' && method === 'GET') {
    const scope = getAllowedElderIds(store, session);
    const elderId = url.searchParams.get('elder_id') ? Number(url.searchParams.get('elder_id')) : null;
    const date = url.searchParams.get('date');
    const list = store.photos
      .filter((p) => scope === 'all' || scope.includes(p.elder_id))
      .filter((p) => !elderId || p.elder_id === elderId)
      .filter((p) => !date || p.date === date)
      .map(({ data_url, ...rest }) => ({ ...rest, signed_url: rest.signed_url || data_url }));
    return { success: true, data: list as T };
  }

  if (pathname === '/api/photos' && method === 'POST') {
    const elderId = Number(body.elder_id);
    const elder = store.elders.find((e) => e.id === elderId);
    const dataUrl = String(body.image_data_url || assetPath('activity_singing_1797252782385.jpg'));
    const created: StaticDemoPhoto = {
      id: store.nextIds.photo++,
      elder_id: elderId,
      elder_name: elder?.name,
      date: String(body.date || today),
      caption: String(body.caption || ''),
      activity_type: String(body.activity_type || '日常活動'),
      uploaded_by_name: `${currentStaff?.name || '照服員'} (${currentStaff?.role_title || ''})`,
      created_at: new Date().toISOString(),
      data_url: dataUrl,
      signed_url: dataUrl,
    };
    store.photos.unshift(created);
    saveStore(store);
    return { success: true, data: created as T, message: '活動照片上傳成功' };
  }

  const photoDeleteMatch = pathname.match(/^\/api\/photos\/(\d+)$/);
  if (photoDeleteMatch && method === 'DELETE') {
    const id = Number(photoDeleteMatch[1]);
    store.photos = store.photos.filter((p) => p.id !== id);
    saveStore(store);
    return { success: true, message: '照片已刪除' };
  }

  if (pathname === '/api/ai/organize-note' && method === 'POST') {
    const elderId = Number(body.elder_id);
    const elder = store.elders.find((e) => e.id === elderId);
    const rawText = String(body.raw_text || '').trim();
    const organized = `今日${elder?.name || '長輩'}在中心參與活動表現良好，${rawText.replace(/。+$/, '')}；照服員已持續關心飲水與日常起居狀況，整體精神平穩安適。`;
    return {
      success: true,
      data: {
        raw_text: rawText,
        organized_text: organized,
      } as T,
    };
  }

  if (pathname === '/api/stats' && method === 'GET') {
    const scope = getAllowedElderIds(store, session);
    const activeElders = store.elders.filter(
      (e) => e.status === 'active' && (scope === 'all' || scope.includes(e.id))
    );
    const todayLogs = store.careLogs.filter(
      (l) => l.date === today && (scope === 'all' || scope.includes(l.elder_id))
    );
    const stats: DashboardStats = {
      waiting_nurse_count: store.consultations.filter(
        (c) => c.target_role === 'nurse' && c.status === 'waiting'
      ).length,
      waiting_director_count: store.consultations.filter(
        (c) => c.target_role === 'director' && c.status === 'waiting'
      ).length,
      total_resolved_count: store.consultations.filter((c) => c.status === 'resolved').length,
      total_elders: activeElders.length,
      today_logs_completed: todayLogs.length,
      today_logs_pending: Math.max(0, activeElders.length - todayLogs.length),
      today_consultations_count: store.consultations.filter((c) => c.created_at.startsWith(today)).length,
      today_date: today,
    };
    return { success: true, data: stats as T };
  }

  if (pathname === '/api/audit-logs' && method === 'GET') {
    return { success: true, data: store.auditLogs as T };
  }

  if (pathname === '/api/reports/data' && method === 'GET') {
    const reportType = (url.searchParams.get('report_type') || 'daily') as 'daily' | 'monthly' | 'range';
    const elderId = url.searchParams.get('elder_id') ? Number(url.searchParams.get('elder_id')) : null;
    const date = url.searchParams.get('date') || today;
    const month = url.searchParams.get('month') || today.slice(0, 7);
    const from = url.searchParams.get('from') || today;
    const to = url.searchParams.get('to') || today;

    const filterPeriod = (d: string) =>
      reportType === 'daily'
        ? d === date
        : reportType === 'monthly'
          ? d.startsWith(month)
          : d >= from && d <= to;

    const logs = store.careLogs
      .filter((l) => (!elderId || l.elder_id === elderId) && filterPeriod(l.date))
      .map((l) => enrichCareLog(store, l));
    const photos = store.photos
      .filter((p) => (!elderId || p.elder_id === elderId) && filterPeriod(p.date))
      .map(({ data_url, ...rest }) => ({ ...rest, signed_url: rest.signed_url || data_url }));

    return {
      success: true,
      data: {
        report_type: reportType,
        generated_at: new Date().toISOString(),
        generated_by: currentStaff?.name || '工作人員',
        logs,
        photos,
      } as T,
    };
  }

  return { success: false, error: `離線展示模式暫不支援此操作 (${pathname})` };
}

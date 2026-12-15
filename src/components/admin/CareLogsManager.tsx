import { useEffect, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Save,
  FileCheck2,
  Printer,
  History,
  Wand2,
  HeartPulse,
  Utensils,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CareLog, Elder, StaffMember } from '../../shared/types';
import { StatusLabel } from '../ui/StatusLabel';

interface CareLogsManagerProps {
  staff: StaffMember;
  onOpenPdfForElderDate: (elderId: number, date: string) => void;
}

export function CareLogsManager({ staff, onOpenPdfForElderDate }: CareLogsManagerProps) {
  const today = new Date().toISOString().split('T')[0];
  const [elders, setElders] = useState<Elder[]>([]);
  const [selectedElderId, setSelectedElderId] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [historyLogs, setHistoryLogs] = useState<CareLog[]>([]);
  const [historyMonth, setHistoryMonth] = useState<string>(today.slice(0, 7));

  const [, setCurrentLogId] = useState<number | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'draft' | 'submitted' | 'approved'>('submitted');

  const [form, setForm] = useState({
    attendance_status: '出席',
    arrival_time: '08:45',
    departure_time: '16:30',
    temperature: '',
    systolic: '',
    diastolic: '',
    pulse: '',
    blood_sugar: '',
    meal_breakfast: '在家已用完',
    meal_lunch: '全部吃完',
    meal_snack: '當季水果一份',
    water_intake: '1200',
    toilet_record: '小便 3 次正常',
    nap_status: '午休約 45 分鐘',
    medication_status: '已由護理師核對服用',
    activity_name: '',
    mood_status: '愉快穩定',
    mental_status: '精神良好',
    physical_observation: '',
    caregiver_note_raw: '',
    ai_organized_note: '',
    ai_confirmed: false,
    caregiver_note: '',
    nurse_note: '',
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadInitial() {
    const res = await apiRequest<Elder[]>('/api/elders', {}, 'staff');
    if (res.success && res.data && res.data.length > 0) {
      setElders(res.data);
      setSelectedElderId(res.data[0].id);
    }
  }

  async function loadLogForElderDate(elderId: number, date: string) {
    if (!elderId || !date) return;
    const res = await apiRequest<CareLog[]>(
      `/api/care-logs?elder_id=${elderId}&date=${date}`,
      {},
      'staff'
    );
    const existing = res.success && res.data && res.data.length > 0 ? res.data[0] : null;
    if (existing) {
      setCurrentLogId(existing.id);
      setReviewStatus(existing.review_status || 'submitted');
      setForm({
        attendance_status: existing.attendance_status || '出席',
        arrival_time: existing.arrival_time || '08:45',
        departure_time: existing.departure_time || '16:30',
        temperature: existing.temperature != null ? String(existing.temperature) : '',
        systolic: existing.systolic != null ? String(existing.systolic) : '',
        diastolic: existing.diastolic != null ? String(existing.diastolic) : '',
        pulse: existing.pulse != null ? String(existing.pulse) : '',
        blood_sugar: existing.blood_sugar != null ? String(existing.blood_sugar) : '',
        meal_breakfast: existing.meal_breakfast || '',
        meal_lunch: existing.meal_lunch || '',
        meal_snack: existing.meal_snack || '',
        water_intake: String(existing.water_intake ?? 1200),
        toilet_record: existing.toilet_record || '',
        nap_status: existing.nap_status || '',
        medication_status: existing.medication_status || '',
        activity_name: existing.activity_name || '',
        mood_status: existing.mood_status || '',
        mental_status: existing.mental_status || '',
        physical_observation: existing.physical_observation || '',
        caregiver_note_raw: existing.caregiver_note_raw || '',
        ai_organized_note: existing.ai_organized_note || '',
        ai_confirmed: existing.ai_confirmed === 1,
        caregiver_note: existing.caregiver_note || '',
        nurse_note: existing.nurse_note || '',
      });
    } else {
      setCurrentLogId(null);
      setReviewStatus('draft');
      setForm({
        attendance_status: '出席',
        arrival_time: '08:45',
        departure_time: '16:30',
        temperature: '36.5',
        systolic: '',
        diastolic: '',
        pulse: '',
        blood_sugar: '',
        meal_breakfast: '在家已用完',
        meal_lunch: '全部吃完',
        meal_snack: '當季點心',
        water_intake: '1200',
        toilet_record: '小便 3 次正常',
        nap_status: '午休約 45 分鐘',
        medication_status: '已由護理師核對服用',
        activity_name: '',
        mood_status: '愉快穩定',
        mental_status: '精神良好',
        physical_observation: '',
        caregiver_note_raw: '',
        ai_organized_note: '',
        ai_confirmed: false,
        caregiver_note: '',
        nurse_note: '',
      });
    }
  }

  async function loadHistoryLogs() {
    const res = await apiRequest<CareLog[]>(
      `/api/care-logs?month=${historyMonth}`,
      {},
      'staff'
    );
    if (res.success && res.data) {
      setHistoryLogs(res.data);
    }
  }

  useEffect(() => {
    loadInitial();
  }, [staff.id]);

  useEffect(() => {
    if (selectedElderId && selectedDate) {
      loadLogForElderDate(selectedElderId, selectedDate);
    }
  }, [selectedElderId, selectedDate]);

  useEffect(() => {
    loadHistoryLogs();
  }, [historyMonth, staff.id]);

  async function handleAiOrganize() {
    setError('');
    setFeedback('');
    if (!form.caregiver_note_raw.trim()) {
      setError('請先在「照服員原始觀察文字」輸入紀錄內容，再點擊 AI 協助整理。');
      return;
    }
    setAiLoading(true);
    try {
      const res = await apiRequest<{ raw_text: string; organized_text: string }>(
        '/api/ai/organize-note',
        {
          method: 'POST',
          body: JSON.stringify({
            elder_id: selectedElderId,
            raw_text: form.caregiver_note_raw,
            activity_name: form.activity_name,
            mood_status: form.mood_status,
            meal_lunch: form.meal_lunch,
          }),
        },
        'staff'
      );
      if (!res.success || !res.data) {
        setError(res.error || 'AI 文字整理失敗');
        return;
      }
      setForm((prev) => ({
        ...prev,
        ai_organized_note: res.data!.organized_text,
        ai_confirmed: false,
      }));
      setFeedback('AI 已協助潤飾完成，請核對內容無誤後勾選「確認採用」，再儲存聯絡簿。');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSave(approveImmediately = false) {
    setError('');
    setFeedback('');

    if (form.ai_organized_note && form.caregiver_note === form.ai_organized_note && !form.ai_confirmed) {
      setError('採用 AI 整理文字前，請先勾選「工作人員已核對並確認內容」。');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<CareLog>(
        '/api/care-logs',
        {
          method: 'POST',
          body: JSON.stringify({
            elder_id: selectedElderId,
            date: selectedDate,
            ...form,
            water_intake: Number(form.water_intake) || 0,
            ai_confirmed: form.ai_confirmed ? 1 : 0,
            review_status: approveImmediately ? 'approved' : 'submitted',
          }),
        },
        'staff'
      );

      if (!res.success || !res.data) {
        setError(res.error || '儲存失敗');
        return;
      }

      setCurrentLogId(res.data.id);
      setReviewStatus(res.data.review_status);
      setFeedback(res.message || '聯絡簿紀錄儲存成功');
      await loadHistoryLogs();
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveExisting(logId: number) {
    const res = await apiRequest(
      `/api/care-logs/${logId}/review`,
      { method: 'PATCH', body: JSON.stringify({ review_status: 'approved' }) },
      'staff'
    );
    if (res.success) {
      setFeedback('已完成聯絡簿審核');
      await loadLogForElderDate(selectedElderId, selectedDate);
      await loadHistoryLogs();
    }
  }

  const canReview = staff.role === 'director' || staff.role === 'nurse';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">每日家庭聯絡簿管理</h1>
          <p className="text-xs text-[#5E6480] mt-1">
            同一長輩與日期自動對應唯一紀錄，支援 AI 潤飾輔助與護理師/主任審核
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedElderId}
            onChange={(e) => setSelectedElderId(Number(e.target.value))}
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-xs font-medium text-[#2A2E45]"
          >
            {elders.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}（{e.case_no}）
              </option>
            ))}
          </select>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-xs tabular-nums text-[#2A2E45]"
          />
          {selectedElderId > 0 && (
            <button
              type="button"
              onClick={() => onOpenPdfForElderDate(selectedElderId, selectedDate)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#D8DDF2] hover:bg-[#EEF0FD] text-xs font-medium text-[#2A2E45] flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4 text-[#5A6BD8]" />
              <span>列印當日聯絡簿 PDF</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
          {error}
        </div>
      )}

      {/* Main Editor Card */}
      <div className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F2FA]">
          <div className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-[#8362CE]" />
            <span>
              {elders.find((e) => e.id === selectedElderId)?.name || '長輩'} · {selectedDate} 照顧紀錄
            </span>
          </div>
          <StatusLabel
            tone={
              reviewStatus === 'approved'
                ? 'success'
                : reviewStatus === 'submitted'
                ? 'info'
                : 'neutral'
            }
            text={
              reviewStatus === 'approved'
                ? '已審核發布'
                : reviewStatus === 'submitted'
                ? '已儲存待審核'
                : '新紀錄編輯中'
            }
          />
        </div>

        {/* Attendance & Vitals */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">出席狀況</label>
            <select
              value={form.attendance_status}
              onChange={(e) => setForm({ ...form, attendance_status: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] bg-white"
            >
              <option value="出席">出席</option>
              <option value="請假">請假</option>
              <option value="半日出席">半日出席</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">耳溫 (°C)</label>
            <input
              type="number"
              step="0.1"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">收縮壓</label>
            <input
              type="number"
              value={form.systolic}
              onChange={(e) => setForm({ ...form, systolic: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">舒張壓</label>
            <input
              type="number"
              value={form.diastolic}
              onChange={(e) => setForm({ ...form, diastolic: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">心跳 (次/分)</label>
            <input
              type="number"
              value={form.pulse}
              onChange={(e) => setForm({ ...form, pulse: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">血糖 (mg/dL)</label>
            <input
              type="number"
              value={form.blood_sugar}
              onChange={(e) => setForm({ ...form, blood_sugar: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">飲水量 (ml)</label>
            <input
              type="number"
              value={form.water_intake}
              onChange={(e) => setForm({ ...form, water_intake: e.target.value })}
              className="w-full h-10 px-2.5 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
        </div>

        {/* Meals, Activity, Mood, Mental, Toilet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1 flex items-center gap-1">
              <Utensils className="w-3 h-3 text-[#5A6BD8]" />
              <span>早餐狀況</span>
            </label>
            <input
              type="text"
              value={form.meal_breakfast}
              onChange={(e) => setForm({ ...form, meal_breakfast: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">午餐狀況</label>
            <input
              type="text"
              value={form.meal_lunch}
              onChange={(e) => setForm({ ...form, meal_lunch: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">點心狀況</label>
            <input
              type="text"
              value={form.meal_snack}
              onChange={(e) => setForm({ ...form, meal_snack: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">活動參與</label>
            <input
              type="text"
              value={form.activity_name}
              onChange={(e) => setForm({ ...form, activity_name: e.target.value })}
              placeholder="例如：懷舊金曲唱歌、園藝輔療"
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">情緒表現</label>
            <input
              type="text"
              value={form.mood_status}
              onChange={(e) => setForm({ ...form, mood_status: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">精神狀態</label>
            <input
              type="text"
              value={form.mental_status}
              onChange={(e) => setForm({ ...form, mental_status: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">排泄情形</label>
            <input
              type="text"
              value={form.toilet_record}
              onChange={(e) => setForm({ ...form, toilet_record: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">午休與用藥核對</label>
            <input
              type="text"
              value={form.medication_status}
              onChange={(e) => setForm({ ...form, medication_status: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">身體狀況觀察</label>
            <input
              type="text"
              value={form.physical_observation}
              onChange={(e) => setForm({ ...form, physical_observation: e.target.value })}
              placeholder="例如：步態穩健、無跌倒或不適"
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
        </div>

        {/* AI Caregiver Note Organizer Section */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#EEF0FD]/85 to-[#F4EEFD]/85 border border-[#D5DAF7] space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#3D489E] flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-[#5A6BD8]" />
                <span>照服員文字紀錄與 AI 智慧整理</span>
              </h3>
              <p className="text-[11px] text-[#5E6480] mt-0.5">
                AI 僅潤飾您的原始觀察文字（不捏造、不推測疾病），保留原文並須經您確認後方可儲存。
              </p>
            </div>
            <button
              type="button"
              onClick={handleAiOrganize}
              disabled={aiLoading}
              className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white font-medium flex items-center gap-1.5 disabled:opacity-60 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'AI 整理中...' : 'AI 協助潤飾整理'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#4A4F6B] mb-1">
                照服員原始輸入文字（系統保留存檔）
              </label>
              <textarea
                rows={3}
                value={form.caregiver_note_raw}
                onChange={(e) => setForm({ ...form, caregiver_note_raw: e.target.value })}
                placeholder="例如：今天吃飯正常，有參加唱歌活動，心情不錯。"
                className="w-full p-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#4A4F6B] mb-1">
                AI 整理建議內容
              </label>
              <textarea
                rows={3}
                value={form.ai_organized_note}
                onChange={(e) =>
                  setForm({ ...form, ai_organized_note: e.target.value, ai_confirmed: false })
                }
                placeholder="點擊「AI 協助潤飾整理」後顯示於此，您可自由微調..."
                className="w-full p-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
              />
            </div>
          </div>

          {form.ai_organized_note && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#3D489E] font-medium">
                <input
                  type="checkbox"
                  checked={form.ai_confirmed}
                  onChange={(e) => setForm({ ...form, ai_confirmed: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#5A6BD8]"
                />
                <span>我已核對內容與事實相符，確認採用 AI 整理文字</span>
              </label>
              <button
                type="button"
                disabled={!form.ai_confirmed}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    caregiver_note: prev.ai_organized_note,
                  }))
                }
                className="min-h-[34px] px-3 rounded-lg bg-[#E8F6F0] text-[#267A56] font-medium disabled:opacity-40"
              >
                套用至家屬聯絡簿備註
              </button>
            </div>
          )}

          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">
              最終呈現給家屬的照服員備註
            </label>
            <textarea
              rows={2}
              value={form.caregiver_note}
              onChange={(e) => setForm({ ...form, caregiver_note: e.target.value })}
              placeholder="家屬端今日聯絡簿顯示之文字內容"
              className="w-full p-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
            />
          </div>
        </div>

        {/* Nurse Observation Note */}
        <div className="text-xs">
          <label className="block font-medium text-[#4A4F6B] mb-1">
            護理師專業觀察與叮嚀 {canReview ? '' : '（僅限護理師/主任填寫）'}
          </label>
          <textarea
            rows={2}
            disabled={!canReview}
            value={form.nurse_note}
            onChange={(e) => setForm({ ...form, nurse_note: e.target.value })}
            placeholder="例如：血壓穩定，請家屬晚間留意飲水與按時服藥"
            className="w-full p-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45] disabled:bg-[#F2F3FA] disabled:text-[#676D8A]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-60 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? '儲存中...' : '儲存每日聯絡簿'}</span>
          </button>

          {canReview && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="min-h-[42px] px-5 rounded-xl bg-[#267A56] hover:bg-[#1E6345] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-60"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>儲存並審核發布</span>
            </button>
          )}
        </div>
      </div>

      {/* History Lookup Table */}
      <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
            <History className="w-4 h-4 text-[#5A6BD8]" />
            <span>聯絡簿歷史紀錄查詢</span>
          </h2>
          <input
            type="month"
            value={historyMonth}
            onChange={(e) => setHistoryMonth(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#D8DDF2] text-xs tabular-nums bg-white"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E6F5] text-[#5E6480]">
                <th className="py-2.5 px-3 font-medium">日期</th>
                <th className="py-2.5 px-3 font-medium">長輩姓名</th>
                <th className="py-2.5 px-3 font-medium">出席 / 飲水</th>
                <th className="py-2.5 px-3 font-medium">血壓 / 耳溫</th>
                <th className="py-2.5 px-3 font-medium">審核狀態</th>
                <th className="py-2.5 px-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2FA]">
              {historyLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#676D8A]">
                    該月份尚無聯絡簿紀錄。
                  </td>
                </tr>
              ) : (
                historyLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9FE]">
                    <td className="py-3 px-3 tabular-nums font-medium text-[#2A2E45]">{log.date}</td>
                    <td className="py-3 px-3 text-[#2A2E45]">{log.elder_name}</td>
                    <td className="py-3 px-3 text-[#5E6480] tabular-nums">
                      {log.attendance_status} · {log.water_intake}ml
                    </td>
                    <td className="py-3 px-3 text-[#5E6480] tabular-nums">
                      {log.systolic && log.diastolic ? `${log.systolic}/${log.diastolic}` : '—'} ·{' '}
                      {log.temperature ?? '—'}°C
                    </td>
                    <td className="py-3 px-3">
                      <StatusLabel
                        tone={log.review_status === 'approved' ? 'success' : 'info'}
                        text={log.review_status === 'approved' ? '已審核' : '待審核'}
                      />
                    </td>
                    <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedElderId(log.elder_id);
                          setSelectedDate(log.date);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-[#5A6BD8] hover:underline font-medium"
                      >
                        載入編輯
                      </button>
                      {canReview && log.review_status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleApproveExisting(log.id)}
                          className="text-[#267A56] hover:underline font-medium inline-flex items-center gap-0.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>核准</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenPdfForElderDate(log.elder_id, log.date)}
                        className="text-[#5E6480] hover:text-[#2A2E45] font-medium"
                      >
                        PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

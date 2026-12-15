import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Image as ImageIcon,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  FolderHeart,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CareLog, Consultation, Elder, SecurePhoto } from '../../shared/types';
import { StatusLabel } from '../ui/StatusLabel';

interface LiffHistoryTabProps {
  elder: Elder;
}

export function LiffHistoryTab({ elder }: LiffHistoryTabProps) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [filterMode, setFilterMode] = useState<'month' | 'date'>('month');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedDate, setSelectedDate] = useState('');
  const [section, setSection] = useState<'logs' | 'photos' | 'replies'>('logs');

  const [logs, setLogs] = useState<CareLog[]>([]);
  const [photos, setPhotos] = useState<SecurePhoto[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchHistory() {
    setLoading(true);
    const query =
      filterMode === 'date' && selectedDate
        ? `elder_id=${elder.id}&date=${selectedDate}`
        : `elder_id=${elder.id}&month=${selectedMonth}`;

    const [logsRes, photosRes, consultRes] = await Promise.all([
      apiRequest<CareLog[]>(`/api/care-logs?${query}`, {}, 'family'),
      apiRequest<SecurePhoto[]>(`/api/photos?${query}`, {}, 'family'),
      apiRequest<Consultation[]>(`/api/consultations?elder_id=${elder.id}`, {}, 'family'),
    ]);

    if (logsRes.success && logsRes.data) setLogs(logsRes.data);
    if (photosRes.success && photosRes.data) setPhotos(photosRes.data);
    if (consultRes.success && consultRes.data) {
      setConsultations(consultRes.data.filter((c) => c.status === 'resolved'));
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchHistory();
  }, [elder.id, filterMode, selectedMonth, selectedDate]);

  return (
    <div className="p-4 pb-24 space-y-4">
      <div className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
            <FolderHeart className="w-4 h-4" />
          </span>
          <h2 className="text-base font-semibold text-[#2A2E45]">歷史照顧紀錄查詢</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 bg-[#F2F3FA] rounded-xl">
            <button
              type="button"
              onClick={() => setFilterMode('month')}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-medium ${
                filterMode === 'month' ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
              }`}
            >
              依月份查看
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode('date');
                if (!selectedDate) setSelectedDate(new Date().toISOString().split('T')[0]);
              }}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-medium ${
                filterMode === 'date' ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
              }`}
            >
              依日期篩選
            </button>
          </div>

          {filterMode === 'month' ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="flex-1 min-w-[140px] h-10 px-3 rounded-xl border border-[#D8DDF2] text-xs tabular-nums bg-white"
            />
          ) : (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="flex-1 min-w-[140px] h-10 px-3 rounded-xl border border-[#D8DDF2] text-xs tabular-nums bg-white"
            />
          )}
        </div>

        <div className="flex gap-1 p-1 bg-[#F2F3FA] rounded-xl">
          <button
            type="button"
            onClick={() => setSection('logs')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${
              section === 'logs' ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>聯絡簿 ({logs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('photos')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${
              section === 'photos' ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#8362CE]" />
            <span>活動照片 ({photos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('replies')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${
              section === 'replies' ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5 text-[#267A56]" />
            <span>過往回覆 ({consultations.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-36 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
      ) : section === 'logs' ? (
        <div className="space-y-3">
          {logs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center text-xs text-[#676D8A]">
              此篩選區間無歷史聯絡簿紀錄。
            </div>
          ) : (
            logs.map((log) => {
              const expanded = expandedLogId === log.id;
              return (
                <div
                  key={log.id}
                  className="bg-white rounded-2xl border border-[#E3E6F5] overflow-hidden dreamy-card-glow"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedLogId(expanded ? null : log.id)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#5E6480] tabular-nums">
                        <span className="font-semibold text-[#2A2E45] text-sm">{log.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{log.attendance_status}</span>
                        <span aria-hidden="true">·</span>
                        <span>飲水 {log.water_intake}ml</span>
                      </div>
                      <p className="text-xs text-[#4A4F6B] mt-1 truncate">
                        {log.activity_name || log.caregiver_note}
                      </p>
                    </div>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-[#676D8A] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#676D8A] shrink-0" />
                    )}
                  </button>

                  {expanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-[#F1F2FA] space-y-2.5 text-xs text-[#4A4F6B]">
                      <div className="grid grid-cols-2 gap-2 tabular-nums">
                        <div>
                          血壓：{log.systolic ?? '—'}/{log.diastolic ?? '—'} mmHg
                        </div>
                        <div>耳溫：{log.temperature ?? '—'} °C</div>
                        <div>心跳：{log.pulse ?? '—'} 次/分</div>
                        <div>血糖：{log.blood_sugar ?? '—'} mg/dL</div>
                      </div>
                      <div>午餐：{log.meal_lunch || '—'}</div>
                      <div>情緒精神：{log.mood_status || '—'} / {log.mental_status || '—'}</div>
                      <div className="p-3 rounded-xl bg-[#FAF9FE] text-[#2A2E45] leading-relaxed">
                        照服員備註：{log.caregiver_note}
                      </div>
                      {log.nurse_note && (
                        <div className="p-3 rounded-xl bg-[#E8F6F0] text-[#1F5C42]">
                          護理師備註：{log.nurse_note}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : section === 'photos' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center text-xs text-[#676D8A]">
              此篩選區間尚無活動照片。
            </div>
          ) : (
            photos.map((photo) => (
              <div
                key={photo.id}
                className="bg-white rounded-2xl border border-[#E3E6F5] overflow-hidden dreamy-card-glow"
              >
                <img
                  src={photo.signed_url}
                  alt={photo.caption || '活動照片'}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover bg-[#EEF0FD]"
                />
                <div className="p-3">
                  <div className="text-xs font-medium text-[#2A2E45]">{photo.caption}</div>
                  <div className="text-[11px] text-[#676D8A] mt-1 tabular-nums">
                    {photo.date} · {photo.activity_type}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {consultations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center text-xs text-[#676D8A]">
              尚無已回覆之歷史諮詢紀錄。
            </div>
          ) : (
            consultations.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-[#E3E6F5] p-4 space-y-2 dreamy-card-glow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#5A6BD8]">
                    {c.target_role === 'nurse' ? '護理師專區' : '主任專區'}
                  </span>
                  <StatusLabel tone="success" text="已結案回覆" />
                </div>
                <div className="text-sm font-semibold text-[#2A2E45]">{c.title}</div>
                <p className="text-xs text-[#4A4F6B] bg-[#E8F6F0]/75 p-3 rounded-xl leading-relaxed">
                  最新回覆：{c.latest_message}
                </p>
                <div className="text-[11px] text-[#676D8A] tabular-nums">
                  提問時間：{c.created_at.slice(0, 10)}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

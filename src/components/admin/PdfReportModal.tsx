import { useEffect, useState } from 'react';
import { Printer, FileText, X, Camera, HeartPulse, Calendar } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CareLog, Elder, SecurePhoto } from '../../shared/types';

interface PdfReportModalProps {
  initialElderId?: number;
  initialDate?: string;
  standalonePage?: boolean;
  onClose?: () => void;
}

interface ReportPayload {
  report_type: string;
  generated_at: string;
  generated_by: string;
  logs: Array<
    CareLog & {
      emergency_contact_name?: string;
      dietary_notes?: string;
      care_notes?: string;
    }
  >;
  photos: SecurePhoto[];
}

export function PdfReportModal({
  initialElderId,
  initialDate,
  standalonePage = false,
  onClose,
}: PdfReportModalProps) {
  const today = new Date().toISOString().split('T')[0];
  const [elders, setElders] = useState<Elder[]>([]);
  const [reportType, setReportType] = useState<'daily' | 'monthly' | 'photos' | 'range'>('daily');
  const [elderId, setElderId] = useState<string>(initialElderId ? String(initialElderId) : '');
  const [date, setDate] = useState<string>(initialDate || today);
  const [month, setMonth] = useState<string>((initialDate || today).slice(0, 7));
  const [fromDate, setFromDate] = useState<string>(`${(initialDate || today).slice(0, 7)}-01`);
  const [toDate, setToDate] = useState<string>(initialDate || today);

  const [reportData, setReportData] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadElders() {
    const res = await apiRequest<Elder[]>('/api/elders', {}, 'staff');
    if (res.success && res.data) {
      setElders(res.data);
    }
  }

  async function fetchReport() {
    setLoading(true);
    const params = new URLSearchParams({ type: reportType });
    if (elderId) params.set('elder_id', elderId);
    if (reportType === 'daily') params.set('date', date);
    if (reportType === 'monthly') params.set('month', month);
    if (reportType === 'range' || reportType === 'photos') {
      params.set('from', fromDate);
      params.set('to', toDate);
    }

    const res = await apiRequest<ReportPayload>(`/api/reports/data?${params.toString()}`, {}, 'staff');
    if (res.success && res.data) {
      setReportData(res.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadElders();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [reportType, elderId, date, month, fromDate, toDate]);

  const titleMap = {
    daily: `每日家庭聯絡簿報表（${date}）`,
    monthly: `每月長輩生活紀錄彙總（${month}）`,
    photos: `長輩活動照片紀錄冊（${fromDate} 至 ${toDate}）`,
    range: `指定區間照護紀錄報表（${fromDate} 至 ${toDate}）`,
  };

  const content = (
    <div className="space-y-5">
      {/* Control Bar (Hidden when printing) */}
      <div className="no-print bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] border border-[#E3E6F5] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#5A6BD8]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#2A2E45]">繁體中文 PDF 報表中心</h1>
              <p className="text-xs text-[#5E6480] mt-0.5">
                支援每日聯絡簿、每月生活紀錄、活動照片與指定日期區間，可直接列印或另存為 A4 PDF
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>列印 / 匯出 PDF</span>
            </button>
            {!standalonePage && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-xl border border-[#D8DDF2] flex items-center justify-center text-[#5E6480] hover:bg-[#EEF0FD]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">報表類型</label>
            <select
              value={reportType}
              onChange={(e) =>
                setReportType(e.target.value as 'daily' | 'monthly' | 'photos' | 'range')
              }
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-[#2A2E45]"
            >
              <option value="daily">每日家庭聯絡簿 PDF</option>
              <option value="monthly">每月長輩生活紀錄</option>
              <option value="photos">活動照片紀錄</option>
              <option value="range">指定日期區間報表</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">篩選長輩</label>
            <select
              value={elderId}
              onChange={(e) => setElderId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-[#2A2E45]"
            >
              <option value="">全部授權長輩</option>
              {elders.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}（{e.case_no}）
                </option>
              ))}
            </select>
          </div>

          {reportType === 'daily' && (
            <div>
              <label className="block font-medium text-[#4A4F6B] mb-1">報表日期</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] tabular-nums"
              />
            </div>
          )}

          {reportType === 'monthly' && (
            <div>
              <label className="block font-medium text-[#4A4F6B] mb-1">報表月份</label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] tabular-nums"
              />
            </div>
          )}

          {(reportType === 'range' || reportType === 'photos') && (
            <>
              <div>
                <label className="block font-medium text-[#4A4F6B] mb-1">起始日期</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-[#4A4F6B] mb-1">結束日期</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] tabular-nums"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Printable A4 Report Preview */}
      <div className="print-only-container bg-white rounded-2xl border border-[#D8DDF2] p-8 max-w-4xl mx-auto dreamy-card-glow space-y-6">
        <header className="border-b-2 border-[#2A2E45] pb-4 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs text-[#5E6480]">溫心日間照顧中心 · 評鑑暨家屬溝通存檔報表</div>
            <h2 className="text-xl font-bold text-[#1F2438] mt-1">{titleMap[reportType]}</h2>
          </div>
          <div className="text-right text-xs text-[#5E6480] tabular-nums space-y-0.5">
            <div>產製人員：{reportData?.generated_by || '工作人員'}</div>
            <div>產製時間：{new Date().toLocaleString('zh-TW')}</div>
          </div>
        </header>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#5E6480]">正在彙整繁體中文報表資料...</div>
        ) : (
          <>
            {reportType !== 'photos' && (
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-[#2A2E45] flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-[#5A6BD8]" />
                  <span>生活照顧與聯絡簿紀錄（共 {reportData?.logs.length || 0} 筆）</span>
                </h3>
                {!reportData || reportData.logs.length === 0 ? (
                  <p className="text-xs text-[#676D8A] py-4">此條件區間無聯絡簿紀錄。</p>
                ) : (
                  reportData.logs.map((log) => (
                    <div
                      key={log.id}
                      className="print-break-inside-avoid border border-[#D8DDF2] rounded-xl p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E3E6F5]">
                        <div className="font-bold text-sm text-[#1F2438]">
                          {log.elder_name}（{log.case_no} · {log.care_level}）
                        </div>
                        <div className="tabular-nums text-[#4A4F6B] flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#8362CE]" />
                          <span>
                            日期：{log.date} ｜ 狀態：{log.attendance_status}（{log.arrival_time} -{' '}
                            {log.departure_time}）
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 tabular-nums bg-[#FAF9FE] border border-[#EDEFF9] p-2.5 rounded-lg text-[#2A2E45]">
                        <div>耳溫：{log.temperature ?? '—'} °C</div>
                        <div>
                          血壓：{log.systolic ?? '—'}/{log.diastolic ?? '—'} mmHg
                        </div>
                        <div>心跳：{log.pulse ?? '—'} 次/分</div>
                        <div>血糖：{log.blood_sugar ?? '—'} mg/dL</div>
                        <div>飲水：{log.water_intake} ml</div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#2A2E45]">
                        <div>
                          <span className="font-semibold">飲食紀錄：</span>早餐（{log.meal_breakfast}）
                          ／ 午餐（{log.meal_lunch}） ／ 點心（{log.meal_snack || '無'}）
                        </div>
                        <div>
                          <span className="font-semibold">活動與情緒：</span>
                          {log.activity_name}（情緒：{log.mood_status}／精神：{log.mental_status}）
                        </div>
                        <div>
                          <span className="font-semibold">排泄與午休：</span>
                          {log.toilet_record} ／ {log.nap_status}
                        </div>
                        <div>
                          <span className="font-semibold">用藥與身體觀察：</span>
                          {log.medication_status}；{log.physical_observation || '正常'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#F4F5FC] text-[#2A2E45]">
                        <span className="font-semibold">照服員紀錄：</span>
                        {log.caregiver_note}
                      </div>

                      {log.nurse_note && (
                        <div className="p-2.5 rounded-lg bg-[#E8F6F0] text-[#1F6B4B]">
                          <span className="font-semibold">護理師觀察：</span>
                          {log.nurse_note}
                        </div>
                      )}

                      <div className="flex justify-between text-[11px] text-[#5E6480] pt-1">
                        <span>紀錄人員：{log.recorded_by}</span>
                        <span>
                          審核狀態：{log.review_status === 'approved' ? `已核准 (${log.reviewed_by})` : '待審核'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* Activity Photos Section */}
            {(reportType === 'photos' || (reportData?.photos.length ?? 0) > 0) && (
              <section className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-[#2A2E45] flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#8362CE]" />
                  <span>活動照片紀錄（共 {reportData?.photos.length || 0} 張）</span>
                </h3>
                {!reportData || reportData.photos.length === 0 ? (
                  <p className="text-xs text-[#676D8A]">此條件區間無活動照片紀錄。</p>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {reportData.photos.map((p) => (
                      <div
                        key={p.id}
                        className="print-break-inside-avoid border border-[#D8DDF2] rounded-xl overflow-hidden"
                      >
                        <img
                          src={p.signed_url}
                          alt={p.caption || '活動照片'}
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover"
                        />
                        <div className="p-2.5 text-xs space-y-0.5">
                          <div className="font-semibold text-[#1F2438]">
                            {p.elder_name} · {p.activity_type}
                          </div>
                          <div className="text-[#4A4F6B]">{p.caption}</div>
                          <div className="text-[11px] text-[#5E6480] tabular-nums">{p.date}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        <footer className="border-t border-[#D8DDF2] pt-4 text-[11px] text-[#5E6480] flex justify-between">
          <span>溫心日間照顧中心 · 智慧家庭聯絡簿系統存檔</span>
          <span>主任核章：＿＿＿＿＿＿＿＿</span>
        </footer>
      </div>
    </div>
  );

  if (standalonePage) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#1F2438]/45 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-5xl mx-auto">{content}</div>
    </div>
  );
}

import { useState } from 'react';
import {
  Droplets,
  Utensils,
  Coffee,
  Cookie,
  Smile,
  Sun,
  Flower2,
  Moon,
  Pill,
  HeartPulse,
  Thermometer,
  Activity,
  Droplet,
  Feather,
  Camera,
  Calendar,
  Stethoscope,
  X,
} from 'lucide-react';
import type { CareLog, Elder, SecurePhoto } from '../../shared/types';
import { ElderAvatar } from '../ui/ElderAvatar';
import { StatusLabel } from '../ui/StatusLabel';

interface LiffTodayTabProps {
  elder: Elder;
  todayLog: CareLog | null;
  photos: SecurePhoto[];
  loading: boolean;
}

export function LiffTodayTab({ elder, todayLog, photos, loading }: LiffTodayTabProps) {
  const [previewPhoto, setPreviewPhoto] = useState<SecurePhoto | null>(null);
  const todayStr = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        <div className="h-24 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
        <div className="h-44 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
        <div className="h-36 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
      </div>
    );
  }

  const bpHigh =
    todayLog?.systolic != null && (todayLog.systolic >= 140 || (todayLog.diastolic ?? 0) >= 90);
  const waterGoal = 1500;
  const waterPct = Math.min(100, Math.round(((todayLog?.water_intake || 0) / waterGoal) * 100));

  return (
    <div className="p-4 space-y-4 pb-24">
      {/* Elder Header Summary */}
      <section className="bg-gradient-to-r from-[#EEF0FD] via-white to-[#F4EEFD] rounded-2xl border border-[#DDE1F6] p-4 dreamy-card-glow">
        <div className="flex items-center gap-3.5">
          <ElderAvatar src={elder.avatar} name={elder.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#2A2E45] truncate">{elder.name}</h2>
              {todayLog ? (
                <StatusLabel
                  tone={todayLog.review_status === 'approved' ? 'success' : 'info'}
                  text={todayLog.review_status === 'approved' ? '已審核完成' : '已紀錄待審核'}
                />
              ) : (
                <StatusLabel tone="neutral" text="今日紀錄登打中" />
              )}
            </div>
            <p className="text-xs text-[#5E6480] mt-1 tabular-nums flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#6C7CE0]" />
              <span>{todayLog?.date || todayStr}</span>
              <span aria-hidden="true">·</span>
              <span>{todayLog?.attendance_status || '今日出席中'}</span>
              {todayLog?.arrival_time && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>到所 {todayLog.arrival_time}</span>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {!todayLog ? (
        <section className="bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center space-y-2 dreamy-card-glow">
          <p className="text-sm font-medium text-[#2A2E45]">今日聯絡簿尚未發布完成</p>
          <p className="text-xs text-[#5E6480] leading-relaxed">
            照服員與護理師將於每日照顧與量測完成後更新內容，您也可以至「歷史紀錄」查閱過往日誌。
          </p>
        </section>
      ) : (
        <>
          {/* 飲食與飲水紀錄 */}
          <section className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#EEF0FD] text-[#5A6BD8] flex items-center justify-center">
                  <Utensils className="w-4 h-4" />
                </span>
                <span>今日飲食與飲水紀錄</span>
              </h3>
              <span className="text-xs text-[#5E6480] tabular-nums">
                飲水 {todayLog.water_intake || 0} / {waterGoal} ml
              </span>
            </div>

            <div className="divide-y divide-[#F1F2FA] text-sm">
              <div className="py-2 flex items-center justify-between gap-4">
                <span className="text-xs text-[#5E6480] shrink-0 flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5 text-[#8362CE]" />
                  <span>早餐</span>
                </span>
                <span className="text-xs font-medium text-[#2A2E45] text-right">
                  {todayLog.meal_breakfast || '未填寫'}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <span className="text-xs text-[#5E6480] shrink-0 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-[#5A6BD8]" />
                  <span>午餐</span>
                </span>
                <span className="text-xs font-medium text-[#2A2E45] text-right">
                  {todayLog.meal_lunch || '未填寫'}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <span className="text-xs text-[#5E6480] shrink-0 flex items-center gap-1.5">
                  <Cookie className="w-3.5 h-3.5 text-[#B84A76]" />
                  <span>點心</span>
                </span>
                <span className="text-xs font-medium text-[#2A2E45] text-right">
                  {todayLog.meal_snack || '無特別紀錄'}
                </span>
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#5E6480] flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-[#6C7CE0]" />
                  <span>飲水量達成率</span>
                </span>
                <span className="font-semibold text-[#5A6BD8] tabular-nums">{waterPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#EEF0FD] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6C7CE0] to-[#9B7EDE] transition-all duration-300"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* 活動參與 & 情緒精神 */}
          <section className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3">
            <h3 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3EEFD] text-[#8362CE] flex items-center justify-center">
                <Flower2 className="w-4 h-4" />
              </span>
              <span>活動參與、情緒及精神狀況</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF9FE] border border-[#E7E4F6] space-y-1">
                <div className="text-[#5E6480] flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#8362CE]" />
                  <span>今日活動參與</span>
                </div>
                <div className="font-medium text-[#2A2E45] leading-relaxed">
                  {todayLog.activity_name || '日常體適能與團體互動'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF9FE] border border-[#E7E4F6] space-y-1">
                <div className="text-[#5E6480] flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-[#267A56]" />
                  <span>情緒及精神狀況</span>
                </div>
                <div className="font-medium text-[#2A2E45] leading-relaxed">
                  {[todayLog.mood_status, todayLog.mental_status].filter(Boolean).join(' · ') ||
                    '整體穩定良好'}
                </div>
              </div>
            </div>
            {(todayLog.nap_status || todayLog.toilet_record) && (
              <div className="text-xs text-[#5E6480] flex flex-wrap gap-x-4 gap-y-1 pt-1">
                {todayLog.nap_status && (
                  <span className="inline-flex items-center gap-1">
                    <Moon className="w-3.5 h-3.5 text-[#6C7CE0]" />
                    <span>午休：{todayLog.nap_status}</span>
                  </span>
                )}
                {todayLog.toilet_record && <span>排泄：{todayLog.toilet_record}</span>}
              </div>
            )}
          </section>

          {/* 身體狀況觀察 */}
          <section className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#FDF0F6] text-[#B84A76] flex items-center justify-center">
                  <HeartPulse className="w-4 h-4" />
                </span>
                <span>身體狀況觀察</span>
              </h3>
              <StatusLabel
                tone={bpHigh ? 'warning' : 'success'}
                text={bpHigh ? '血壓請持續留意' : '生命徵象平穩'}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-[#FAF9FE] border border-[#E8EAF7]">
                <div className="text-[11px] text-[#5E6480] flex items-center justify-center gap-1">
                  <HeartPulse className="w-3 h-3 text-[#B84A76]" />
                  <span>血壓 mmHg</span>
                </div>
                <div
                  className={`text-sm font-semibold tabular-nums mt-0.5 ${
                    bpHigh ? 'text-[#B84A76]' : 'text-[#2A2E45]'
                  }`}
                >
                  {todayLog.systolic && todayLog.diastolic
                    ? `${todayLog.systolic}/${todayLog.diastolic}`
                    : '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF9FE] border border-[#E8EAF7]">
                <div className="text-[11px] text-[#5E6480] flex items-center justify-center gap-1">
                  <Thermometer className="w-3 h-3 text-[#6C7CE0]" />
                  <span>耳溫 °C</span>
                </div>
                <div className="text-sm font-semibold tabular-nums text-[#2A2E45] mt-0.5">
                  {todayLog.temperature ?? '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF9FE] border border-[#E8EAF7]">
                <div className="text-[11px] text-[#5E6480] flex items-center justify-center gap-1">
                  <Activity className="w-3 h-3 text-[#8362CE]" />
                  <span>心跳 次/分</span>
                </div>
                <div className="text-sm font-semibold tabular-nums text-[#2A2E45] mt-0.5">
                  {todayLog.pulse ?? '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF9FE] border border-[#E8EAF7]">
                <div className="text-[11px] text-[#5E6480] flex items-center justify-center gap-1">
                  <Droplet className="w-3 h-3 text-[#5A6BD8]" />
                  <span>血糖 mg/dL</span>
                </div>
                <div className="text-sm font-semibold tabular-nums text-[#2A2E45] mt-0.5">
                  {todayLog.blood_sugar ?? '—'}
                </div>
              </div>
            </div>

            {(todayLog.physical_observation || todayLog.medication_status || todayLog.nurse_note) && (
              <div className="space-y-1.5 text-xs text-[#4A4F6B] leading-relaxed pt-1">
                {todayLog.physical_observation && (
                  <p>
                    <span className="font-medium text-[#2A2E45]">身體觀察：</span>
                    {todayLog.physical_observation}
                  </p>
                )}
                {todayLog.medication_status && (
                  <p className="flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5 text-[#5A6BD8] shrink-0" />
                    <span>
                      <strong className="font-medium text-[#2A2E45]">用藥核對：</strong>
                      {todayLog.medication_status}
                    </span>
                  </p>
                )}
                {todayLog.nurse_note && (
                  <div className="p-2.5 rounded-xl bg-[#E8F6F0]/80 text-[#1F5C42] flex items-start gap-2">
                    <Stethoscope className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong className="font-medium">護理師叮嚀：</strong>
                      {todayLog.nurse_note}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 今日照服員備註 */}
          <section className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-2">
            <h3 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#EEF0FD] text-[#5A6BD8] flex items-center justify-center">
                <Feather className="w-4 h-4" />
              </span>
              <span>今日照服員備註</span>
            </h3>
            <p className="text-sm text-[#2A2E45] leading-relaxed bg-gradient-to-r from-[#EEF0FD]/75 to-[#F4EEFD]/75 p-3.5 rounded-xl">
              {todayLog.caregiver_note || '今日整體照顧狀況良好，無特別異常事項。'}
            </p>
            <div className="text-[11px] text-[#676D8A] flex items-center justify-between pt-1">
              <span>紀錄人員：{todayLog.recorded_by || '日照照服團隊'}</span>
              {todayLog.reviewed_by && <span>審核：{todayLog.reviewed_by}</span>}
            </div>
          </section>
        </>
      )}

      {/* 今日活動照片 */}
      <section className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#F3EEFD] text-[#8362CE] flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </span>
            <span>今日活動照片</span>
          </h3>
          <span className="text-xs text-[#5E6480] tabular-nums">{photos.length} 張</span>
        </div>

        {photos.length === 0 ? (
          <p className="text-xs text-[#676D8A] py-4 text-center bg-[#FAF9FE] rounded-xl">
            今日活動照片整理中，可至「歷史紀錄」瀏覽過往活動相簿。
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setPreviewPhoto(photo)}
                className="text-left group rounded-xl overflow-hidden border border-[#E3E6F5] bg-[#FAF9FE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C7CE0]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EEF0FD]">
                  <img
                    src={photo.signed_url}
                    alt={photo.caption || '活動照片'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-medium text-[#2A2E45] line-clamp-2">
                    {photo.caption || photo.activity_type}
                  </div>
                  <div className="text-[11px] text-[#676D8A] mt-1 tabular-nums">
                    {photo.activity_type} · {photo.date}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E3E6F5]">
              <span className="text-sm font-semibold text-[#2A2E45]">{previewPhoto.activity_type}</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5E6480] hover:bg-[#EEF0FD]"
                aria-label="關閉照片預覽"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewPhoto.signed_url}
              alt={previewPhoto.caption || '活動照片'}
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain bg-[#F7F7FC]"
            />
            <div className="p-4 text-xs text-[#4A4F6B] space-y-1">
              <p className="font-medium text-[#2A2E45] text-sm">{previewPhoto.caption}</p>
              <p className="tabular-nums text-[#676D8A]">
                日期：{previewPhoto.date} · 上傳：{previewPhoto.uploaded_by_name}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

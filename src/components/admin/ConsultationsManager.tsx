import { useEffect, useState } from 'react';
import { Send, CheckCircle2, HeartPulse, Stethoscope, Building2, MessageCircleHeart } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CareLog, Consultation, ConsultationMessage, StaffMember } from '../../shared/types';
import { ElderAvatar } from '../ui/ElderAvatar';
import { StatusLabel } from '../ui/StatusLabel';

interface ConsultationsManagerProps {
  staff: StaffMember;
}

interface ConsultationDetail extends Consultation {
  messages: ConsultationMessage[];
  today_elder_log: CareLog | null;
}

const NURSE_TEMPLATES = [
  '您好！已為長輩完成今日生理量測，目前血壓與耳溫皆在穩定範圍，我們已持續觀察並協助按時服藥，請家屬安心。',
  '您好！護理師已特別留意長輩今日步態與關節活動情形，上午復健伸展配合良好，返家後可適度熱敷放鬆。',
];

const DIRECTOR_TEMPLATES = [
  '您好！已為長輩登記請假與交通車接送調整，當日接送組同仁皆已備註同步，感謝您提早告知！',
  '您好！相關長照補助額度與行政費用明細已為您核對確認，如有需要我們可於下午時段與您進一步說明。',
];

export function ConsultationsManager({ staff }: ConsultationsManagerProps) {
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | 'nurse' | 'director'>(
    staff.role === 'nurse' ? 'nurse' : 'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'waiting' | 'resolved'>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ConsultationDetail | null>(null);

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [pushNotice, setPushNotice] = useState('');
  const [error, setError] = useState('');

  async function loadList() {
    const params = new URLSearchParams();
    if (roleFilter !== 'all') params.set('target_role', roleFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);

    const res = await apiRequest<Consultation[]>(
      `/api/consultations?${params.toString()}`,
      {},
      'staff'
    );
    if (res.success && res.data) {
      setConsultations(res.data);
      if (res.data.length > 0 && !selectedId) {
        loadDetail(res.data[0].id);
      }
    }
  }

  async function loadDetail(id: number) {
    setSelectedId(id);
    setError('');
    const res = await apiRequest<ConsultationDetail>(`/api/consultations/${id}`, {}, 'staff');
    if (res.success && res.data) {
      setDetail(res.data);
      window.dispatchEvent(new CustomEvent('daycare:consultation-updated'));
    }
  }

  useEffect(() => {
    loadList();
  }, [roleFilter, statusFilter, staff.id]);

  useEffect(() => {
    const onNewFamilyMsg = () => {
      loadList();
    };
    window.addEventListener('daycare:family-message', onNewFamilyMsg);
    return () => window.removeEventListener('daycare:family-message', onNewFamilyMsg);
  }, [roleFilter, statusFilter, staff.id]);

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    setSending(true);
    setError('');
    setPushNotice('');
    try {
      const res = await apiRequest(
        `/api/consultations/${detail.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({
            sender_type: staff.role,
            sender_name: `${staff.name} (${staff.role_title})`,
            message: replyText.trim(),
          }),
        },
        'staff'
      );
      if (!res.success) {
        setError(res.error || '回覆失敗');
        return;
      }
      setReplyText('');
      if (res.line_push_sent) {
        setPushNotice(`LINE 推播通知已送出：${res.line_push_sent.preview}`);
      }
      await loadDetail(detail.id);
      await loadList();
      window.dispatchEvent(new CustomEvent('daycare:consultation-updated'));
    } finally {
      setSending(false);
    }
  }

  const canReplyCurrent =
    detail &&
    (staff.role === 'director' || (staff.role === 'nurse' && detail.target_role === 'nurse'));

  const templates = detail?.target_role === 'nurse' ? NURSE_TEMPLATES : DIRECTOR_TEMPLATES;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">家屬問題分流與雙向回覆工作台</h1>
          <p className="text-xs text-[#5E6480] mt-1">
            依護理師專區與主任專區自動分派，回覆後同步推播至家屬 LINE LIFF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 bg-[#EDEFF9] rounded-xl">
            {[
              { id: 'all', label: '全部專區' },
              { id: 'nurse', label: '護理師專區' },
              { id: 'director', label: '主任專區' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRoleFilter(t.id as 'all' | 'nurse' | 'director')}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-medium ${
                  roleFilter === t.id ? 'bg-white text-[#2A2E45] shadow-sm' : 'text-[#5E6480]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'waiting' | 'resolved')}
            className="h-9 px-3 rounded-xl border border-[#D8DDF2] bg-white text-xs"
          >
            <option value="all">全部狀態</option>
            <option value="waiting">待回覆</option>
            <option value="resolved">已結案回覆</option>
          </select>
        </div>
      </div>

      {pushNotice && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{pushNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E3E6F5] overflow-hidden dreamy-card-glow">
          <div className="px-4 py-3 border-b border-[#F1F2FA] text-xs font-semibold text-[#5E6480] flex items-center gap-1.5">
            <MessageCircleHeart className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>問題工單列表（{consultations.length} 件）</span>
          </div>
          <div className="divide-y divide-[#F1F2FA] max-h-[620px] overflow-y-auto">
            {consultations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#676D8A]">目前無符合條件的諮詢工單</div>
            ) : (
              consultations.map((c) => {
                const active = selectedId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => loadDetail(c.id)}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      active ? 'bg-[#EEF0FD]/75' : 'hover:bg-[#FAF9FE]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#5A6BD8] flex items-center gap-1">
                        {c.target_role === 'nurse' ? (
                          <Stethoscope className="w-3.5 h-3.5" />
                        ) : (
                          <Building2 className="w-3.5 h-3.5 text-[#8362CE]" />
                        )}
                        <span>
                          {c.elder_name} · {c.target_role === 'nurse' ? '護理師' : '主任'}
                        </span>
                      </span>
                      <StatusLabel
                        tone={c.status === 'resolved' ? 'success' : 'warning'}
                        text={c.status === 'resolved' ? '已回覆' : '待回覆'}
                      />
                    </div>
                    <div className="text-sm font-semibold text-[#2A2E45] line-clamp-1">{c.title}</div>
                    <div className="text-xs text-[#5E6480] line-clamp-1">
                      {c.created_by_name}：{c.latest_message}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
          {!detail ? (
            <div className="py-16 text-center text-sm text-[#676D8A]">
              請從左側選擇一筆家屬諮詢工單檢視內容
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F2FA]">
                <div className="flex items-center gap-3">
                  <ElderAvatar src={detail.elder_avatar} name={detail.elder_name || '長輩'} size="md" />
                  <div>
                    <div className="text-sm font-bold text-[#2A2E45]">
                      {detail.elder_name}（{detail.case_no}）
                    </div>
                    <div className="text-xs text-[#5E6480]">
                      提問家屬：{detail.created_by_name} · {detail.contact_phone}
                    </div>
                  </div>
                </div>
                <StatusLabel
                  tone={detail.status === 'resolved' ? 'success' : 'warning'}
                  text={detail.status === 'resolved' ? '已結案回覆' : '待處理回覆'}
                />
              </div>

              {detail.today_elder_log && (
                <div className="p-3.5 rounded-xl bg-[#FAF9FE] border border-[#E7E4F6] text-xs space-y-1">
                  <div className="font-semibold text-[#2A2E45] flex items-center gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5 text-[#B84A76]" />
                    <span>今日生理量測參考（{detail.today_elder_log.date}）</span>
                  </div>
                  <div className="text-[#4A4F6B] tabular-nums flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      血壓：{detail.today_elder_log.systolic ?? '—'}/
                      {detail.today_elder_log.diastolic ?? '—'} mmHg
                    </span>
                    <span>耳溫：{detail.today_elder_log.temperature ?? '—'}°C</span>
                    <span>心跳：{detail.today_elder_log.pulse ?? '—'} 次/分</span>
                    <span>血糖：{detail.today_elder_log.blood_sugar ?? '—'} mg/dL</span>
                    <span>飲水：{detail.today_elder_log.water_intake} ml</span>
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-[#5A6BD8] mb-1">
                  {detail.target_role === 'nurse' ? '護理師專區' : '主任專區'} · {detail.category}
                </div>
                <h2 className="text-base font-bold text-[#2A2E45]">{detail.title}</h2>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {detail.messages.map((m) => {
                  const isFamily = m.sender_type === 'family';
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-xl text-xs leading-relaxed ${
                        isFamily
                          ? 'bg-[#FAF9FE] border border-[#E7E4F6] text-[#2A2E45] mr-8'
                          : 'bg-[#EEF0FD] text-[#2B3370] ml-8'
                      }`}
                    >
                      <div className="flex items-center justify-between opacity-75 mb-1">
                        <span className="font-semibold">{m.sender_name}</span>
                        <span className="tabular-nums">
                          {m.created_at.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="text-sm">{m.message}</p>
                    </div>
                  );
                })}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
                  {error}
                </div>
              )}

              {canReplyCurrent ? (
                <form onSubmit={handleReply} className="space-y-3 pt-2 border-t border-[#F1F2FA]">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[#5E6480]">快速回覆常用範本</div>
                    <div className="flex flex-wrap gap-2">
                      {templates.map((tpl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setReplyText(tpl)}
                          className="text-left text-[11px] px-3 py-1.5 rounded-lg bg-[#FAF9FE] border border-[#D8DDF2] hover:bg-[#EEF0FD] text-[#4A4F6B]"
                        >
                          範本 {idx + 1}：{tpl.slice(0, 22)}...
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="輸入回覆給家屬的專業說明..."
                    className="w-full p-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45]"
                    required
                  />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      <span>{sending ? '送出並推播中...' : '送出回覆並通知家屬'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-3 rounded-xl bg-[#FDF0F6] text-xs text-[#A83A65]">
                  此工單屬於「{detail.target_role === 'director' ? '主任專區' : '護理師專區'}」，您目前的角色僅供檢視。
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

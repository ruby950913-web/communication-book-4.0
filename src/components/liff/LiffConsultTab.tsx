import { useEffect, useState } from 'react';
import {
  Stethoscope,
  Building2,
  Plus,
  Send,
  ChevronLeft,
  MessageCircle,
  MessageSquareHeart,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Consultation, ConsultationMessage, Elder } from '../../shared/types';
import { StatusLabel } from '../ui/StatusLabel';

interface LiffConsultTabProps {
  elder: Elder;
  familyDisplayName: string;
}

interface ConsultationDetail extends Consultation {
  messages: ConsultationMessage[];
}

export function LiffConsultTab({ elder, familyDisplayName }: LiffConsultTabProps) {
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | 'nurse' | 'director'>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ConsultationDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [targetRole, setTargetRole] = useState<'nurse' | 'director'>('nurse');
  const [category, setCategory] = useState('健康身體與用藥');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  async function loadConsultations() {
    setLoading(true);
    const res = await apiRequest<Consultation[]>(
      `/api/consultations?elder_id=${elder.id}`,
      {},
      'family'
    );
    if (res.success && res.data) {
      setConsultations(res.data);
    }
    setLoading(false);
  }

  async function loadDetail(id: number) {
    setSelectedId(id);
    const res = await apiRequest<ConsultationDetail>(
      `/api/consultations/${id}`,
      {},
      'family'
    );
    if (res.success && res.data) {
      setDetail(res.data);
    }
  }

  useEffect(() => {
    setSelectedId(null);
    setDetail(null);
    loadConsultations();
  }, [elder.id]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    try {
      const res = await apiRequest<{ consultation_id: number }>(
        '/api/consultations',
        {
          method: 'POST',
          body: JSON.stringify({
            elder_id: elder.id,
            target_role: targetRole,
            category,
            title,
            created_by_name: familyDisplayName,
            contact_phone: elder.emergency_contact_phone,
            message,
          }),
        },
        'family'
      );

      if (res.success) {
        window.dispatchEvent(
          new CustomEvent('daycare:family-message', {
            detail: {
              id: `live-${Date.now()}`,
              elderName: elder.name,
              senderName: familyDisplayName,
              targetRole,
              title,
              message,
            },
          })
        );
        setFeedback(res.message || '問題已送出');
        setTitle('');
        setMessage('');
        setShowCreateForm(false);
        await loadConsultations();
      } else {
        setFeedback(res.error || '送出失敗');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await apiRequest(
        `/api/consultations/${detail.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({
            sender_type: 'family',
            sender_name: familyDisplayName,
            message: replyText.trim(),
          }),
        },
        'family'
      );
      if (res.success) {
        window.dispatchEvent(
          new CustomEvent('daycare:family-message', {
            detail: {
              id: `live-${Date.now()}`,
              elderName: elder.name,
              senderName: familyDisplayName,
              targetRole: detail.target_role,
              title: detail.title,
              message: replyText.trim(),
            },
          })
        );
        setReplyText('');
        await loadDetail(detail.id);
        await loadConsultations();
      }
    } finally {
      setSendingReply(false);
    }
  }

  const filtered = consultations.filter((c) =>
    roleFilter === 'all' ? true : c.target_role === roleFilter
  );

  if (selectedId && detail) {
    return (
      <div className="p-4 pb-24 space-y-4">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setDetail(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6BD8] min-h-[40px] px-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>返回線上諮詢紀錄</span>
        </button>

        <div className="bg-white rounded-2xl border border-[#E3E6F5] p-4 space-y-3 dreamy-card-glow">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5A6BD8] flex items-center gap-1">
              {detail.target_role === 'nurse' ? (
                <Stethoscope className="w-3.5 h-3.5" />
              ) : (
                <Building2 className="w-3.5 h-3.5" />
              )}
              <span>
                {detail.target_role === 'nurse' ? '專職護理師專區' : '日照主任專區'} · {detail.category}
              </span>
            </span>
            <StatusLabel
              tone={detail.status === 'resolved' ? 'success' : 'warning'}
              text={detail.status === 'resolved' ? '工作人員已回覆' : '待回覆'}
            />
          </div>
          <h3 className="text-base font-semibold text-[#2A2E45]">{detail.title}</h3>
          <div className="space-y-3 pt-2 border-t border-[#F1F2FA]">
            {detail.messages.map((m) => {
              const isFamily = m.sender_type === 'family';
              return (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                    isFamily
                      ? 'bg-[#EEF0FD] text-[#2B3370] ml-4'
                      : 'bg-[#E8F6F0] text-[#1D4E38] mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] opacity-75 mb-1">
                    <span className="font-medium">{m.sender_name}</span>
                    <span className="tabular-nums">
                      {m.created_at.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <p>{m.message}</p>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleFollowUp} className="pt-2 flex gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="繼續補充說明或追問..."
              className="flex-1 h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45] focus:outline-none focus:ring-2 focus:ring-[#6C7CE0]/30"
            />
            <button
              type="submit"
              disabled={sendingReply || !replyText.trim()}
              className="min-w-[44px] h-11 px-4 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>送出</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 space-y-4">
      <div className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#2A2E45]">線上諮詢與智慧分流</h2>
              <p className="text-xs text-[#5E6480] mt-0.5">
                健康問題由護理師回覆，請假交通由主任處理
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium flex items-center gap-1.5 shrink-0 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>我要提出問題</span>
          </button>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-[#E8F6F0] text-[#267A56] text-xs font-medium">
            {feedback}
          </div>
        )}

        <div className="flex gap-1 p-1 bg-[#F2F3FA] rounded-xl">
          {[
            { id: 'all', label: '全部提問' },
            { id: 'nurse', label: '護理師專區' },
            { id: 'director', label: '主任專區' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id as 'all' | 'nurse' | 'director')}
              className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                roleFilter === tab.id
                  ? 'bg-white text-[#2A2E45] shadow-sm'
                  : 'text-[#5E6480] hover:text-[#2A2E45]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white rounded-2xl border border-[#C7CDF5] p-4 space-y-4 dreamy-card-glow"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#2A2E45]">新增線上諮詢提問</h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-[#676D8A] hover:text-[#2A2E45] px-2 py-1"
            >
              取消
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTargetRole('nurse');
                setCategory('健康身體與用藥');
              }}
              className={`p-3 rounded-xl border text-left transition-colors min-h-[72px] ${
                targetRole === 'nurse'
                  ? 'bg-[#EEF0FD] border-[#6C7CE0] text-[#3D489E]'
                  : 'bg-[#FAF9FE] border-[#E3E6F5] text-[#4A4F6B]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Stethoscope className="w-4 h-4 text-[#5A6BD8]" />
                <span>護理師專區</span>
              </div>
              <p className="text-[11px] opacity-80 mt-1">血壓血糖、用藥、身體不適</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTargetRole('director');
                setCategory('行政/請假/交通');
              }}
              className={`p-3 rounded-xl border text-left transition-colors min-h-[72px] ${
                targetRole === 'director'
                  ? 'bg-[#F4EEFD] border-[#9B7EDE] text-[#5B3E9E]'
                  : 'bg-[#FAF9FE] border-[#E3E6F5] text-[#4A4F6B]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Building2 className="w-4 h-4 text-[#8362CE]" />
                <span>主任專區</span>
              </div>
              <p className="text-[11px] opacity-80 mt-1">請假報備、交通車、補助費</p>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A4F6B] mb-1">問題類別</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
            >
              {targetRole === 'nurse' ? (
                <>
                  <option value="健康身體與用藥">健康身體與用藥</option>
                  <option value="生理量測異常追蹤">生理量測異常追蹤</option>
                  <option value="傷口與營養照護">傷口與營養照護</option>
                </>
              ) : (
                <>
                  <option value="行政/請假/交通">行政 / 請假 / 交通車</option>
                  <option value="長照補助與費用">長照補助與費用</option>
                  <option value="中心活動與參訪">中心活動與參訪</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A4F6B] mb-1">提問主旨</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="請簡述問題主題"
              className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A4F6B] mb-1">詳細說明內容</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="請填寫想詢問或交代的事項..."
              className="w-full p-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium transition-all disabled:opacity-60"
          >
            {submitting
              ? '分派送出中...'
              : `送出給${targetRole === 'nurse' ? '專職護理師' : '日照中心主任'}`}
          </button>
        </form>
      )}

      <div className="space-y-3">
        <div className="text-xs font-medium text-[#5E6480] px-1">
          提問紀錄（共 {filtered.length} 筆）
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center text-xs text-[#676D8A]">
            目前尚無此類別提問紀錄，點擊上方「我要提出問題」即可與中心聯繫。
          </div>
        ) : (
          filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => loadDetail(c.id)}
              className="w-full text-left bg-white rounded-2xl border border-[#E3E6F5] p-4 hover:border-[#B4BDF5] transition-colors dreamy-card-glow space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5A6BD8] flex items-center gap-1">
                  {c.target_role === 'nurse' ? (
                    <Stethoscope className="w-3.5 h-3.5" />
                  ) : (
                    <Building2 className="w-3.5 h-3.5 text-[#8362CE]" />
                  )}
                  <span>
                    {c.target_role === 'nurse' ? '護理師專區' : '主任專區'} · {c.category}
                  </span>
                </span>
                <StatusLabel
                  tone={c.status === 'resolved' ? 'success' : 'warning'}
                  text={c.status === 'resolved' ? '已回覆' : '待回覆'}
                />
              </div>
              <div className="text-sm font-semibold text-[#2A2E45]">{c.title}</div>
              {c.latest_message && (
                <p className="text-xs text-[#5E6480] line-clamp-2 leading-relaxed">
                  {c.latest_message}
                </p>
              )}
              <div className="flex items-center justify-between text-[11px] text-[#676D8A] pt-1 tabular-nums">
                <span>{c.created_at.slice(0, 10)}</span>
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 text-[#8362CE]" />
                  <span>{c.message_count || 1} 則對話</span>
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

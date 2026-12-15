import { useEffect, useState } from 'react';
import {
  Users,
  ClipboardCheck,
  Clock,
  Stethoscope,
  Building2,
  MessageSquarePlus,
  Megaphone,
  ArrowUpRight,
  ClipboardEdit,
  FileText,
  MessageCircleHeart,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  Announcement,
  Consultation,
  DashboardStats,
  StaffMember,
} from '../../shared/types';
import { StatusLabel } from '../ui/StatusLabel';

interface DashboardViewProps {
  staff: StaffMember;
  onNavigate: (section: string) => void;
}

export function DashboardView({ staff, onNavigate }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest<DashboardStats>('/api/stats', {}, 'staff'),
      apiRequest<Consultation[]>('/api/consultations', {}, 'staff'),
      apiRequest<Announcement[]>('/api/announcements', {}, 'none'),
    ])
      .then(([sRes, cRes, aRes]) => {
        if (sRes.success && sRes.data) setStats(sRes.data);
        if (cRes.success && cRes.data) setConsultations(cRes.data.slice(0, 5));
        if (aRes.success && aRes.data) setAnnouncements(aRes.data.slice(0, 4));
      })
      .finally(() => setLoading(false));
  }, [staff.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: '今日服務長輩人數',
      value: stats?.total_elders ?? 0,
      unit: '位',
      icon: Users,
      tone: 'text-[#5A6BD8] bg-[#EEF0FD]',
      action: () => onNavigate('elders'),
    },
    {
      label: '今日聯絡簿完成數',
      value: stats?.today_logs_completed ?? 0,
      unit: '份',
      icon: ClipboardCheck,
      tone: 'text-[#267A56] bg-[#E8F6F0]',
      action: () => onNavigate('care-logs'),
    },
    {
      label: '今日聯絡簿尚未完成',
      value: stats?.today_logs_pending ?? 0,
      unit: '份',
      icon: Clock,
      tone: 'text-[#B84A76] bg-[#FDF0F6]',
      action: () => onNavigate('care-logs'),
    },
    {
      label: '護理師待回覆問題',
      value: stats?.waiting_nurse_count ?? 0,
      unit: '件',
      icon: Stethoscope,
      tone: 'text-[#B84A76] bg-[#FDF0F6]',
      action: () => onNavigate('consultations'),
    },
    {
      label: '主任待回覆問題',
      value: stats?.waiting_director_count ?? 0,
      unit: '件',
      icon: Building2,
      tone: 'text-[#8362CE] bg-[#F3EEFD]',
      action: () => onNavigate('consultations'),
    },
    {
      label: '今日家屬線上提問',
      value: stats?.today_consultations_count ?? 0,
      unit: '件',
      icon: MessageSquarePlus,
      tone: 'text-[#5A6BD8] bg-[#EEF0FD]',
      action: () => onNavigate('consultations'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">
            今日中心總覽 · {stats?.today_date || new Date().toISOString().split('T')[0]}
          </h1>
          <p className="text-xs text-[#5E6480] mt-1">
            登入身分：{staff.name}（{staff.role_title}）
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('care-logs')}
            className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium transition-all flex items-center gap-1.5 shadow-sm"
          >
            <ClipboardEdit className="w-3.5 h-3.5" />
            <span>登打今日聯絡簿</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D8DDF2] hover:bg-[#FAF9FE] text-[#2A2E45] text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>匯出 PDF 報表</span>
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.action}
              className="text-left bg-white rounded-2xl border border-[#E3E6F5] p-5 hover:border-[#B4BDF5] transition-colors dreamy-card-glow flex items-start justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-[#5E6480]">{card.label}</div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-[#2A2E45] tabular-nums">
                    {card.value}
                  </span>
                  <span className="text-xs text-[#5E6480]">{card.unit}</span>
                </div>
              </div>
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Two-column lower section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F2FA]">
            <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#EEF0FD] text-[#5A6BD8] flex items-center justify-center">
                <MessageCircleHeart className="w-4 h-4" />
              </span>
              <span>最新家屬留言與諮詢分流</span>
            </h2>
            {staff.role !== 'caregiver' && (
              <button
                type="button"
                onClick={() => onNavigate('consultations')}
                className="text-xs font-medium text-[#5A6BD8] hover:underline inline-flex items-center gap-1"
              >
                <span>前往處理</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[#F1F2FA] flex-1">
            {consultations.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#676D8A]">目前無授權長輩之最新留言</p>
            ) : (
              consultations.map((c) => (
                <div key={c.id} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#5A6BD8]">
                      {c.elder_name} · {c.target_role === 'nurse' ? '護理師專區' : '主任專區'}
                    </span>
                    <StatusLabel
                      tone={c.status === 'resolved' ? 'success' : 'warning'}
                      text={c.status === 'resolved' ? '已回覆' : '待回覆'}
                    />
                  </div>
                  <div className="text-sm font-medium text-[#2A2E45] truncate">{c.title}</div>
                  {c.latest_message && (
                    <p className="text-xs text-[#5E6480] line-clamp-1">{c.latest_message}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F2FA]">
            <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#F3EEFD] text-[#8362CE] flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
              </span>
              <span>中心最新公告</span>
            </h2>
            {staff.role === 'director' && (
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-medium text-[#5A6BD8] hover:underline inline-flex items-center gap-1"
              >
                <span>管理公告</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[#F1F2FA] flex-1">
            {announcements.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#676D8A]">目前尚無中心公告</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#5E6480]">
                    <span className="font-medium text-[#8362CE]">{a.category}</span>
                    <span className="tabular-nums">{a.published_at}</span>
                  </div>
                  <div className="text-sm font-medium text-[#2A2E45]">{a.title}</div>
                  <p className="text-xs text-[#5E6480] line-clamp-2">{a.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

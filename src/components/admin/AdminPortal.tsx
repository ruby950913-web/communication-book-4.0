import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardEdit,
  Camera,
  MessageSquareHeart,
  Megaphone,
  UserCog,
  FileText,
  LogOut,
  Menu,
  X,
  Sparkles,
  Info,
} from 'lucide-react';
import { apiRequest, setStaffToken } from '../../lib/api';
import type { Consultation, StaffMember } from '../../shared/types';
import { StaffLoginView } from './StaffLoginView';
import { DashboardView } from './DashboardView';
import { EldersManager } from './EldersManager';
import { CareLogsManager } from './CareLogsManager';
import { PhotosManager } from './PhotosManager';
import { ConsultationsManager } from './ConsultationsManager';
import { AnnouncementsManager } from './AnnouncementsManager';
import { StaffManager } from './StaffManager';
import { PdfReportModal } from './PdfReportModal';
import { FontSizeControl } from '../ui/FontSizeControl';
import { CareHelperWidget, type HelperReminder } from '../ui/CareHelperWidget';

type AdminSection =
  | 'dashboard'
  | 'elders'
  | 'care-logs'
  | 'photos'
  | 'consultations'
  | 'announcements'
  | 'staff'
  | 'reports';

interface AdminPortalProps {
  embedded?: boolean;
  onFamilyNotifications?: (items: HelperReminder[]) => void;
}

export function AdminPortal({ embedded = false, onFamilyNotifications }: AdminPortalProps) {
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pdfQuickModal, setPdfQuickModal] = useState<{ elderId: number; date: string } | null>(
    null
  );
  const [helperReminders, setHelperReminders] = useState<HelperReminder[]>([]);

  useEffect(() => {
    if (!staff) {
      setHelperReminders([]);
      onFamilyNotifications?.([]);
      return;
    }

    let cancelled = false;

    async function refreshFamilyNotifications() {
      const cRes = await apiRequest<Consultation[]>('/api/consultations', {}, 'staff');
      if (cancelled) return;
      const list = cRes.success && cRes.data ? cRes.data : [];
      const pending = list.filter((c) => {
        const isPendingOrUnread = c.status === 'waiting' || (c.unread_by_staff_count ?? 0) > 0;
        if (!isPendingOrUnread) return false;
        if (staff?.role === 'nurse') return c.target_role === 'nurse';
        return true;
      });

      const items: HelperReminder[] = pending.map((c) => {
        const roleLabel = c.target_role === 'nurse' ? '護理師專區' : '主任專區';
        return {
          id: `family-msg-${c.id}-${c.message_count ?? 1}-${c.unread_by_staff_count ?? 0}`,
          message: `${c.elder_name || '長輩'}的家屬（${c.created_by_name}）傳來訊息給「${roleLabel}」`,
          subtext: c.latest_message ? `「${c.latest_message}」` : c.title,
          actionLabel: staff?.role === 'caregiver' ? undefined : '查看回覆',
          onAction:
            staff?.role === 'caregiver'
              ? undefined
              : () => {
                  setSection('consultations');
                  setMobileMenuOpen(false);
                },
        };
      });

      setHelperReminders(items);
      if (embedded) {
        onFamilyNotifications?.(items);
      }
    }

    refreshFamilyNotifications();
    const timer = window.setInterval(refreshFamilyNotifications, 5000);
    window.addEventListener('daycare:family-message', refreshFamilyNotifications);
    window.addEventListener('daycare:consultation-updated', refreshFamilyNotifications);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('daycare:family-message', refreshFamilyNotifications);
      window.removeEventListener('daycare:consultation-updated', refreshFamilyNotifications);
    };
  }, [staff, section, embedded]);

  function handleLogout() {
    setStaffToken(null);
    setStaff(null);
    setSection('dashboard');
    setHelperReminders([]);
  }

  if (!staff) {
    return (
      <div className="min-h-[600px] bg-[#F7F7FC] p-4 sm:p-8">
        <StaffLoginView onSuccess={(s) => setStaff(s)} />
      </div>
    );
  }

  const allNavItems: Array<{
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    visible: boolean;
  }> = [
    { id: 'dashboard', label: '工作總覽', icon: LayoutDashboard, visible: true },
    { id: 'care-logs', label: '每日聯絡簿', icon: ClipboardEdit, visible: true },
    { id: 'photos', label: '活動照片上傳', icon: Camera, visible: true },
    { id: 'elders', label: '長輩資料管理', icon: Users, visible: true },
    {
      id: 'consultations',
      label: '家屬諮詢回覆',
      icon: MessageSquareHeart,
      visible: staff.role === 'director' || staff.role === 'nurse',
    },
    {
      id: 'announcements',
      label: '中心公告管理',
      icon: Megaphone,
      visible: staff.role === 'director' || staff.role === 'nurse',
    },
    { id: 'reports', label: 'PDF 報表匯出', icon: FileText, visible: true },
    {
      id: 'staff',
      label: '人員權限與紀錄',
      icon: UserCog,
      visible: staff.role === 'director',
    },
  ];
  const navItems = allNavItems.filter((item) => item.visible);

  const currentSectionLabel = navItems.find((item) => item.id === section)?.label || '工作總覽';

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#F7F7FC] flex flex-col lg:flex-row">
      {/* Mobile Sub-bar */}
      <div className="no-print lg:hidden flex items-center justify-between gap-2 px-4 py-3 bg-white border-b border-[#E3E6F5]">
        <div className="text-sm font-bold text-[#2A2E45] truncate">
          {staff.name}（{staff.role_title}）
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!embedded && <FontSizeControl compact />}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border border-[#D8DDF2] text-xs font-bold flex items-center gap-1.5"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>選單</span>
          </button>
        </div>
      </div>

      {/* Left Sidebar Navigation */}
      <aside
        className={`no-print ${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-[250px] bg-white/95 border-b lg:border-b-0 lg:border-r border-[#E3E6F5] shrink-0 p-4 flex flex-col justify-between`}
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] border border-[#DDE1F6]">
            <div className="text-xs text-[#5E6480] flex items-center gap-1 font-semibold">
              <Sparkles className="w-3 h-3 text-[#8362CE]" />
              <span>{staff.role_title}</span>
            </div>
            <div className="text-base font-extrabold text-[#2A2E45] mt-0.5">{staff.name}</div>
            <div className="text-[11px] text-[#5A6BD8] mt-1 font-medium">
              {staff.role === 'director'
                ? '全中心資料管理權限'
                : staff.role === 'nurse'
                ? '健康紀錄與護理諮詢權限'
                : '日常照顧紀錄與照片上傳'}
            </div>
          </div>

          <div className="text-[11px] font-bold text-[#7A81A2] px-2">管理功能</div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-bold flex items-center gap-2.5 transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] text-white shadow-sm'
                      : 'text-[#4A4F6B] hover:bg-[#FAF9FE] hover:text-[#2A2E45]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#676D8A]'}`}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-4 space-y-3 border-t border-[#F1F2FA]">
          <div className="p-3 rounded-xl bg-[#FDF0F6]/70 border border-[#F4CADB] text-[11px] text-[#8F3558] leading-relaxed flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B84A76]" />
            <span>提醒：所有聯絡簿、照片與家屬留言均安全保存於本系統資料庫中，重新整理不會遺失。</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[42px] px-3.5 rounded-xl text-xs font-bold text-[#5E6480] hover:bg-[#FDF0F6] hover:text-[#A83A65] flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>登出 / 切換同仁角色</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-5 sm:p-7 w-full space-y-5">
        {!embedded && (
          <div className="no-print hidden lg:flex items-center justify-between gap-4 pb-3 border-b border-[#E3E6F5]">
            <div className="text-xs font-bold text-[#5E6480]">
              工作後台 <span className="mx-1.5 text-[#B5BCE0]">/</span>
              <span className="text-[#2A2E45]">{currentSectionLabel}</span>
            </div>
            <FontSizeControl />
          </div>
        )}

        {section === 'dashboard' && (
          <DashboardView staff={staff} onNavigate={(s) => setSection(s as AdminSection)} />
        )}
        {section === 'elders' && <EldersManager staff={staff} />}
        {section === 'care-logs' && (
          <CareLogsManager
            staff={staff}
            onOpenPdfForElderDate={(elderId, date) => setPdfQuickModal({ elderId, date })}
          />
        )}
        {section === 'photos' && <PhotosManager staff={staff} />}
        {section === 'consultations' && <ConsultationsManager staff={staff} />}
        {section === 'announcements' && <AnnouncementsManager staff={staff} />}
        {section === 'staff' && <StaffManager staff={staff} />}
        {section === 'reports' && <PdfReportModal standalonePage />}
      </main>

      {pdfQuickModal && (
        <PdfReportModal
          initialElderId={pdfQuickModal.elderId}
          initialDate={pdfQuickModal.date}
          onClose={() => setPdfQuickModal(null)}
        />
      )}

      {!embedded && (
        <CareHelperWidget
          title="家屬訊息通知"
          emptyMessage="目前沒有待回覆的家屬訊息，有長輩家屬傳訊息時帕恰會立刻通知您！"
          reminders={helperReminders}
        />
      )}
    </div>
  );
}

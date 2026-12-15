import { useEffect, useState } from 'react';
import {
  BookOpen,
  MessageCircleHeart,
  History,
  Megaphone,
  LogOut,
  HeartHandshake,
} from 'lucide-react';
import { apiRequest, setFamilyToken } from '../../lib/api';
import type { CareLog, Consultation, Elder, SecurePhoto } from '../../shared/types';
import { LiffLoginView } from './LiffLoginView';
import { LiffTodayTab } from './LiffTodayTab';
import { LiffConsultTab } from './LiffConsultTab';
import { LiffHistoryTab } from './LiffHistoryTab';
import { LiffAnnouncementsTab } from './LiffAnnouncementsTab';

import { CareHelperWidget, type HelperReminder } from '../ui/CareHelperWidget';

type LiffTab = 'today' | 'consult' | 'history' | 'announcements';

interface LiffAppProps {
  embedded?: boolean;
}

export function LiffApp({ embedded = false }: LiffAppProps) {
  const [session, setSession] = useState<{
    line_user_id: string;
    display_name: string;
    elders: Elder[];
  } | null>(null);
  const [selectedElderId, setSelectedElderId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<LiffTab>('today');
  const [todayLog, setTodayLog] = useState<CareLog | null>(null);
  const [todayPhotos, setTodayPhotos] = useState<SecurePhoto[]>([]);
  const [loadingToday, setLoadingToday] = useState(false);

  const currentElder =
    session?.elders.find((e) => e.id === selectedElderId) || session?.elders[0] || null;

  useEffect(() => {
    if (!currentElder) return;
    const today = new Date().toISOString().split('T')[0];
    setLoadingToday(true);
    Promise.all([
      apiRequest<Elder & { today_log: CareLog | null }>(
        `/api/elders/${currentElder.id}`,
        {},
        'family'
      ),
      apiRequest<SecurePhoto[]>(
        `/api/photos?elder_id=${currentElder.id}&date=${today}`,
        {},
        'family'
      ),
    ])
      .then(([elderRes, photoRes]) => {
        if (elderRes.success && elderRes.data) {
          setTodayLog(elderRes.data.today_log);
        }
        if (photoRes.success && photoRes.data) {
          setTodayPhotos(photoRes.data);
        }
      })
      .finally(() => setLoadingToday(false));
  }, [currentElder?.id, activeTab]);

  function handleLogout() {
    setFamilyToken(null);
    setSession(null);
    setSelectedElderId(null);
  }

  const tabs: Array<{ id: LiffTab; label: string; icon: typeof BookOpen }> = [
    { id: 'today', label: '今日聯絡簿', icon: BookOpen },
    { id: 'consult', label: '線上諮詢', icon: MessageCircleHeart },
    { id: 'history', label: '歷史紀錄', icon: History },
    { id: 'announcements', label: '中心公告', icon: Megaphone },
  ];

  const [resolvedAlerts, setResolvedAlerts] = useState<HelperReminder[]>([]);

  useEffect(() => {
    if (!currentElder || embedded) {
      setResolvedAlerts([]);
      return;
    }
    apiRequest<Consultation[]>(`/api/consultations?elder_id=${currentElder.id}`, {}, 'family').then(
      (res) => {
        if (!res.success || !res.data) return;
        const replied = res.data.filter((c) => c.status === 'resolved');
        setResolvedAlerts(
          replied.slice(0, 3).map((c) => ({
            id: `staff-replied-${c.id}-${c.last_reply_at || ''}`,
            message: `${c.target_role === 'nurse' ? '護理師' : '主任'}已回覆「${c.title}」`,
            subtext: c.latest_message || undefined,
            actionLabel: '查看回覆',
            onAction: () => setActiveTab('consult'),
          }))
        );
      }
    );
  }, [currentElder?.id, activeTab, embedded]);

  return (
    <div
      className={
        embedded
          ? 'relative flex flex-col h-[740px] w-full bg-[#F7F7FC] rounded-3xl border border-[#DCE0F4] dreamy-card-glow overflow-hidden'
          : 'relative flex flex-col min-h-screen bg-[#F7F7FC]'
      }
    >
      {/* Compact Dreamy Mobile Top Header */}
      <header className="sticky top-0 z-20 h-[54px] px-4 bg-gradient-to-r from-[#EEF0FD]/95 via-white/95 to-[#F4EEFD]/95 backdrop-blur-md border-b border-[#E3E6F5] flex items-center justify-between shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#E6E9FC] text-[#5A6BD8] flex items-center justify-center shrink-0">
            <HeartHandshake className="w-4 h-4" />
          </span>
          <div className="text-sm font-bold text-[#2A2E45] truncate">
            {session && currentElder
              ? `溫心日照 · ${currentElder.name}家庭聯絡簿`
              : '溫心日照 · LINE 家庭聯絡簿'}
          </div>
        </div>
        {session && (
          <div className="flex items-center gap-2 shrink-0">
            {session.elders.length > 1 && (
              <select
                value={currentElder?.id || ''}
                onChange={(e) => setSelectedElderId(Number(e.target.value))}
                className="h-8 px-2 rounded-lg border border-[#D8DDF2] text-xs bg-white text-[#2A2E45]"
              >
                {session.elders.map((el) => (
                  <option key={el.id} value={el.id}>
                    {el.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="切換家屬帳號"
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-[#5E6480] hover:bg-[#EEF0FD] hover:text-[#3D489E] flex items-center gap-1 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>切換</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Scrollable Viewport */}
      <div className={embedded ? 'flex-1 overflow-y-auto' : 'flex-1 w-full px-2 sm:px-6'}>
        {!session || !currentElder ? (
          <LiffLoginView
            onSuccess={(data) => {
              setSession(data);
              setSelectedElderId(data.elders[0]?.id || null);
            }}
          />
        ) : activeTab === 'today' ? (
          <LiffTodayTab
            elder={currentElder}
            todayLog={todayLog}
            photos={todayPhotos}
            loading={loadingToday}
          />
        ) : activeTab === 'consult' ? (
          <LiffConsultTab elder={currentElder} familyDisplayName={session.display_name} />
        ) : activeTab === 'history' ? (
          <LiffHistoryTab elder={currentElder} />
        ) : (
          <LiffAnnouncementsTab />
        )}
      </div>

      {/* Bottom 4-Tab Navigation Bar */}
      {session && (
        <nav
          aria-label="LINE LIFF 底部導覽"
          className={`${
            embedded ? 'absolute bottom-0 left-0 right-0' : 'fixed bottom-0 left-0 right-0'
          } z-30 h-16 bg-white/95 backdrop-blur-md border-t border-[#E3E6F5] grid grid-cols-4 items-center px-1.5`}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
                  active
                    ? 'bg-[#EEF0FD] text-[#5A6BD8] font-bold'
                    : 'text-[#676D8A] hover:text-[#2A2E45]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {!embedded && session && (
        <CareHelperWidget
          title="家屬訊息通知"
          emptyMessage="若護理師或主任回覆您的線上提問，帕恰會在這裡通知您喔！"
          reminders={resolvedAlerts}
          bottomOffsetClass="bottom-20 right-4"
        />
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Sparkles,
  Smartphone,
  LayoutDashboard,
  Columns2,
  HeartHandshake,
  Download,
} from 'lucide-react';
import { LiffApp } from './components/liff/LiffApp';
import { AdminPortal } from './components/admin/AdminPortal';
import { FontSizeProvider } from './lib/fontSize';
import { FontSizeControl } from './components/ui/FontSizeControl';
import { CareHelperWidget, type HelperReminder } from './components/ui/CareHelperWidget';

type AppRoute = 'portal' | 'liff' | 'admin';

function resolveRouteFromLocation(): AppRoute {
  const hash = window.location.hash.toLowerCase();
  if (hash.startsWith('#/liff')) return 'liff';
  if (hash.startsWith('#/admin')) return 'admin';

  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (view === 'liff') return 'liff';
  if (view === 'admin') return 'admin';

  const pathname = window.location.pathname;
  if (pathname.endsWith('/liff') || pathname.endsWith('/liff/')) return 'liff';
  if (pathname.endsWith('/admin') || pathname.endsWith('/admin/')) return 'admin';
  return 'portal';
}

function isSubpathOrStaticHost(): boolean {
  const p = window.location.pathname;
  if (window.location.hostname.endsWith('github.io') || window.location.protocol === 'file:') {
    return true;
  }
  return !(p === '/' || p === '/liff' || p === '/liff/' || p === '/admin' || p === '/admin/');
}

export default function App() {
  return (
    <FontSizeProvider>
      <AppContent />
    </FontSizeProvider>
  );
}

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromLocation());
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [liveFamilyAlerts, setLiveFamilyAlerts] = useState<HelperReminder[]>([]);
  const [staffAlerts, setStaffAlerts] = useState<HelperReminder[]>([]);
  const canDownloadBundle =
    window.location.protocol !== 'file:' && !window.location.hostname.endsWith('github.io');

  useEffect(() => {
    const onFamilyMessage = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        id?: string;
        elderName?: string;
        senderName?: string;
        targetRole?: 'nurse' | 'director';
        title?: string;
        message?: string;
      }>).detail;
      if (!detail) return;
      const roleLabel = detail.targetRole === 'director' ? '主任專區' : '護理師專區';
      const alertItem: HelperReminder = {
        id: detail.id || `live-${Date.now()}`,
        message: `${detail.elderName || '長輩'}的家屬（${detail.senderName || '家屬'}）剛傳訊息給「${roleLabel}」`,
        subtext: detail.message ? `「${detail.message}」` : detail.title,
        actionLabel: '前往工作後台',
        onAction: () => navigate('admin'),
      };
      setLiveFamilyAlerts((prev) => [alertItem, ...prev.slice(0, 4)]);
    };
    const onConsultUpdated = () => {
      setLiveFamilyAlerts([]);
    };
    window.addEventListener('daycare:family-message', onFamilyMessage);
    window.addEventListener('daycare:consultation-updated', onConsultUpdated);
    return () => {
      window.removeEventListener('daycare:family-message', onFamilyMessage);
      window.removeEventListener('daycare:consultation-updated', onConsultUpdated);
    };
  }, []);

  async function handleDownloadZip() {
    if (downloadingZip) return;
    setDownloadingZip(true);
    setDownloadError('');
    try {
      const res = await fetch('/api/export/project-zip', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('回傳內容非有效 ZIP 壓縮檔');
      }
      const blob = new Blob([buf], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '溫心智慧日照家庭聯絡簿-完整專案包.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? `下載失敗（${err.message}），請重新整理後再試`
          : '下載失敗，請重新整理後再試'
      );
    } finally {
      setDownloadingZip(false);
    }
  }

  useEffect(() => {
    const onRouteSync = () => setRoute(resolveRouteFromLocation());
    window.addEventListener('popstate', onRouteSync);
    window.addEventListener('hashchange', onRouteSync);
    return () => {
      window.removeEventListener('popstate', onRouteSync);
      window.removeEventListener('hashchange', onRouteSync);
    };
  }, []);

  function navigate(next: AppRoute) {
    if (isSubpathOrStaticHost()) {
      const hashMap: Record<AppRoute, string> = {
        portal: '#/',
        liff: '#/liff',
        admin: '#/admin',
      };
      window.location.hash = hashMap[next];
      setRoute(next);
      return;
    }

    const pathMap: Record<AppRoute, string> = {
      portal: '/',
      liff: '/liff/',
      admin: '/admin/',
    };
    window.history.pushState({}, '', pathMap[next]);
    setRoute(next);
  }

  const portalReminders: HelperReminder[] =
    staffAlerts.length > 0 ? staffAlerts : liveFamilyAlerts;

  // Standalone LINE LIFF Mobile View when opened at /liff/
  if (route === 'liff') {
    return (
      <div className="min-h-screen bg-[#F7F7FC]">
        <div className="no-print bg-white/90 backdrop-blur-md border-b border-[#E3E6F5] px-4 py-2 flex items-center justify-between gap-2 text-xs text-[#5E6480]">
          <button
            type="button"
            onClick={() => navigate('portal')}
            className="hover:text-[#2A2E45] font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Columns2 className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>雙視角門戶</span>
          </button>
          <FontSizeControl compact />
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="text-[#5A6BD8] hover:underline font-bold flex items-center gap-1 whitespace-nowrap"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>工作後台</span>
          </button>
        </div>
        <LiffApp />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#2A2E45] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-[#E3E6F5]">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('portal');
            }}
            className="flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[#2A2E45] whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#6C7CE0] to-[#9B7EDE] text-white flex items-center justify-center shadow-xs shrink-0">
              <HeartHandshake className="w-4 h-4" />
            </span>
            <span>溫心智慧日照聯絡簿</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5E6480]">
            <button
              type="button"
              onClick={() => navigate('portal')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2A2E45] flex items-center gap-1.5 ${
                route === 'portal' ? 'text-[#5A6BD8] font-semibold' : ''
              }`}
            >
              <Columns2 className="w-4 h-4" />
              <span>雙視角體驗</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('liff')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#2A2E45] flex items-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" />
              <span>家屬 LINE LIFF</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2A2E45] flex items-center gap-1.5 ${
                route === 'admin' ? 'text-[#5A6BD8] font-semibold' : ''
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>機構工作台</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(route === 'admin' ? 'liff' : 'admin')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium transition-all shadow-sm whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{route === 'admin' ? '開啟家屬端' : '工作人員登入'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Route Bar */}
        <div className="md:hidden border-t border-[#F1F2FA] px-3 py-1.5 flex items-center gap-2 overflow-x-auto text-xs">
          {[
            { id: 'portal', label: '雙視角' },
            { id: 'liff', label: '家屬 LIFF' },
            { id: 'admin', label: '工作後台' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id as AppRoute)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 ${
                route === item.id
                  ? 'bg-[#EEF0FD] text-[#3D489E] font-semibold'
                  : 'text-[#5E6480]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      {route === 'admin' ? (
        <AdminPortal />
      ) : (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-5">
          <div className="dreamy-surface rounded-2xl border border-[#DCE0F5] p-5 sm:p-6 dreamy-card-glow flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#5A6BD8]">
                <Sparkles className="w-4 h-4 text-[#8362CE]" />
                <span>柔光日照溝通平台 · 陪伴每個安心日常</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-[#2A2E45]">
                智慧日照家庭聯絡簿暨家屬溝通管理系統
              </h1>
              <p className="text-xs sm:text-sm text-[#5E6480]">
                左側體驗家屬端 LINE LIFF 手機介面，右側操作機構同仁管理後台（主任 / 護理師 / 照服員）。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <FontSizeControl />
              <button
                type="button"
                onClick={() => navigate('liff')}
                className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D4D9F4] hover:bg-[#FAF9FE] text-[#2A2E45] font-bold whitespace-nowrap flex items-center gap-1.5"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#5A6BD8]" />
                <span>全螢幕開啟 LIFF</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="min-h-[40px] px-4 rounded-xl bg-[#EEF0FD] hover:bg-[#E2E6FD] text-[#3D489E] font-bold whitespace-nowrap flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#5A6BD8]" />
                <span>全螢幕開啟後台</span>
              </button>
              {canDownloadBundle && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloadingZip}
                  className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D4D9F4] hover:bg-[#F4EEFD] text-[#5A4B9E] font-bold whitespace-nowrap flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-[#8362CE]" />
                  <span>{downloadingZip ? '打包下載中...' : '下載完整壓縮檔 (.zip)'}</span>
                </button>
              )}
            </div>
            {downloadError && (
              <div className="w-full p-2.5 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
                {downloadError}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-4 space-y-2">
              <div className="flex items-center justify-between px-1 text-xs text-[#5E6480]">
                <span className="font-semibold text-[#2A2E45] flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#5A6BD8]" />
                  <span>家屬端 LINE LIFF 行動介面</span>
                </span>
                <span>手機即時互動預覽</span>
              </div>
              <LiffApp embedded />
            </div>

            <div className="xl:col-span-8 space-y-2">
              <div className="flex items-center justify-between px-1 text-xs text-[#5E6480]">
                <span className="font-semibold text-[#2A2E45] flex items-center gap-1.5">
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#8362CE]" />
                  <span>機構工作人員管理後台</span>
                </span>
                <span>主任 · 護理師 · 照服員權限分流</span>
              </div>
              <div className="rounded-3xl border border-[#DCE0F4] bg-[#F7F7FC] overflow-hidden dreamy-card-glow">
                <AdminPortal embedded onFamilyNotifications={setStaffAlerts} />
              </div>
            </div>
          </div>
          <CareHelperWidget
            title="家屬訊息通知"
            emptyMessage="目前沒有新的家屬訊息；當左側家屬端傳送提問或留言時，帕恰會立刻跳出通知喔！"
            reminders={portalReminders}
          />
        </div>
      )}
    </div>
  );
}

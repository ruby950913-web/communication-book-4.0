import { useEffect, useState } from 'react';
import { Megaphone, Pin, BellRing, Calendar } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Announcement } from '../../shared/types';

export function LiffAnnouncementsTab() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Announcement[]>('/api/announcements', {}, 'none').then((res) => {
      if (res.success && res.data) {
        setAnnouncements(res.data);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="p-4 pb-24 space-y-4">
      <div className="bg-white rounded-2xl border border-[#E3E6F5] p-4 dreamy-card-glow flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#2A2E45]">中心公告與重要訊息</h2>
          <p className="text-xs text-[#5E6480]">活動通知、防疫衛教與接送公告</p>
        </div>
      </div>

      {loading ? (
        <div className="h-36 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
      ) : announcements.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E3E6F5] p-6 text-center text-xs text-[#676D8A]">
          目前尚無公告訊息。
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <article
              key={a.id}
              className="bg-white rounded-2xl border border-[#E3E6F5] p-4 space-y-2 dreamy-card-glow"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#5E6480]">
                <span className="font-medium text-[#5A6BD8] flex items-center gap-1.5">
                  {a.is_pinned === 1 ? (
                    <Pin className="w-3.5 h-3.5 text-[#B84A76]" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5 text-[#8362CE]" />
                  )}
                  <span>{a.category || '中心公告'}</span>
                </span>
                <span className="tabular-nums flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{a.published_at}</span>
                </span>
              </div>
              <h3 className="text-sm font-semibold text-[#2A2E45] leading-snug">{a.title}</h3>
              <p className="text-xs text-[#4A4F6B] leading-relaxed">{a.content}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

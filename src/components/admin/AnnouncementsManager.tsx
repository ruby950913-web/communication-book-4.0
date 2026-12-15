import { useEffect, useState } from 'react';
import { Megaphone, Pin, Trash2, Plus, Sparkles, BellRing, Calendar } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Announcement, StaffMember } from '../../shared/types';

interface AnnouncementsManagerProps {
  staff: StaffMember;
}

export function AnnouncementsManager({ staff }: AnnouncementsManagerProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('活動通知');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const canManage = staff.role === 'director';

  async function loadAnnouncements() {
    const res = await apiRequest<Announcement[]>('/api/announcements', {}, 'none');
    if (res.success && res.data) {
      setAnnouncements(res.data);
    }
  }

  useEffect(() => {
    loadAnnouncements();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    try {
      const res = await apiRequest(
        '/api/announcements',
        {
          method: 'POST',
          body: JSON.stringify({ title, category, content, is_pinned: isPinned }),
        },
        'staff'
      );
      if (res.success) {
        setTitle('');
        setContent('');
        setIsPinned(false);
        setFeedback('中心公告已發布並同步至家屬 LINE LIFF');
        await loadAnnouncements();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    const res = await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' }, 'staff');
    if (res.success) {
      await loadAnnouncements();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] border border-[#E3E6F5] flex items-center justify-center shrink-0">
          <BellRing className="w-5 h-5 text-[#5A6BD8]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">中心公告與通知管理</h1>
          <p className="text-xs text-[#5E6480] mt-1">
            發布防疫、活動邀請與交通車調整訊息，即時同步顯示於家屬端 LINE LIFF 中心公告頁
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handlePublish}
          className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4 text-xs"
        >
          <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#EEF0FD] flex items-center justify-center">
              <Plus className="w-3.5 h-3.5 text-[#5A6BD8]" />
            </span>
            <span>發布新公告</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#4A4F6B] mb-1">公告標題</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：清明連假中心休館與交通車服務通知"
                className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-[#4A4F6B] mb-1">公告分類</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-[#2A2E45]"
              >
                <option value="活動通知">活動通知</option>
                <option value="健康衛教">健康衛教</option>
                <option value="機構重要訊息">機構重要訊息</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">公告內容</label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="輸入要公告給所有家屬的重要事項..."
              className="w-full p-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#2A2E45]">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-4 h-4 rounded accent-[#6C7CE0]"
              />
              <span>置頂顯示於家屬公告頂端</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white font-medium shadow-sm disabled:opacity-60 flex items-center gap-1.5"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{submitting ? '發布中...' : '立即發布公告'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {announcements.map((a) => (
          <div
            key={a.id}
            className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[#5E6480]">
              <span className="font-medium text-[#5A6BD8] flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-lg bg-[#EEF0FD] flex items-center justify-center">
                  <Megaphone className="w-3.5 h-3.5 text-[#5A6BD8]" />
                </span>
                <span>{a.category}</span>
                {a.is_pinned === 1 && (
                  <span className="inline-flex items-center gap-0.5 text-[#B84A76] ml-1">
                    <Pin className="w-3 h-3" /> 置頂
                  </span>
                )}
              </span>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#676D8A]">
                  <Calendar className="w-3.5 h-3.5 text-[#8362CE]" />
                  {a.published_at}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="text-[#B84A76] hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>刪除</span>
                  </button>
                )}
              </div>
            </div>
            <h3 className="text-sm font-bold text-[#2A2E45]">{a.title}</h3>
            <p className="text-xs text-[#4A4F6B] leading-relaxed">{a.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

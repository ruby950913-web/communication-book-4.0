import { useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Link2,
  CheckCircle2,
  AlertCircle,
  X,
  Phone,
  Utensils,
  HeartHandshake,
  FileHeart,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Elder, StaffMember } from '../../shared/types';
import { ElderAvatar } from '../ui/ElderAvatar';

interface EldersManagerProps {
  staff: StaffMember;
}

const DEFAULT_AVATARS = [
  { label: '陳阿公人像', url: '/src/assets/images/elder_avatar_chen_1797252779181.jpg' },
  { label: '林阿嬤人像', url: '/src/assets/images/elder_avatar_lin_1797252779603.jpg' },
  { label: '王阿公人像', url: '/src/assets/images/elder_avatar_wang_1797252781352.jpg' },
];

export function EldersManager({ staff }: EldersManagerProps) {
  const [elders, setElders] = useState<Elder[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Elder | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    gender: '男',
    birth_date: '1948-01-01',
    case_no: '',
    care_level: 'CMS 第 3 級',
    service_start_date: new Date().toISOString().split('T')[0],
    emergency_contact_name: '',
    emergency_contact_phone: '',
    family_relationship: '長子',
    line_user_id: '',
    avatar: DEFAULT_AVATARS[0].url,
    chronic_diseases: '',
    dietary_notes: '',
    care_notes: '',
    notes: '',
  });

  const canEdit = staff.role === 'director';

  async function loadElders() {
    setLoading(true);
    const res = await apiRequest<Elder[]>('/api/elders', {}, 'staff');
    if (res.success && res.data) {
      setElders(res.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadElders();
  }, [staff.id]);

  function openCreate() {
    setEditing(null);
    setError('');
    setForm({
      name: '',
      gender: '男',
      birth_date: '1948-01-01',
      case_no: `DC-2026-00${elders.length + 1}`,
      care_level: 'CMS 第 3 級',
      service_start_date: new Date().toISOString().split('T')[0],
      emergency_contact_name: '',
      emergency_contact_phone: '',
      family_relationship: '子女',
      line_user_id: '',
      avatar: DEFAULT_AVATARS[0].url,
      chronic_diseases: '',
      dietary_notes: '',
      care_notes: '',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEdit(elder: Elder) {
    setEditing(elder);
    setError('');
    setForm({
      name: elder.name,
      gender: elder.gender || '男',
      birth_date: elder.birth_date || '',
      case_no: elder.case_no,
      care_level: elder.care_level || 'CMS 第 3 級',
      service_start_date: elder.service_start_date || '',
      emergency_contact_name: elder.emergency_contact_name || '',
      emergency_contact_phone: elder.emergency_contact_phone || '',
      family_relationship: elder.family_relationship || '',
      line_user_id: elder.line_user_id || '',
      avatar: elder.avatar || DEFAULT_AVATARS[0].url,
      chronic_diseases: elder.chronic_diseases || '',
      dietary_notes: elder.dietary_notes || '',
      care_notes: elder.care_notes || '',
      notes: elder.notes || '',
    });
    setModalOpen(true);
  }

  function handleAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatar: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      line_user_id: form.line_user_id.trim() || null,
    };

    const res = editing
      ? await apiRequest<Elder>(
          `/api/elders/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          'staff'
        )
      : await apiRequest<Elder>(
          '/api/elders',
          { method: 'POST', body: JSON.stringify(payload) },
          'staff'
        );

    if (!res.success) {
      setError(res.error || '儲存失敗');
      return;
    }

    setFeedback(res.message || '長輩資料已儲存');
    setModalOpen(false);
    await loadElders();
  }

  const filtered = elders.filter(
    (e) =>
      e.name.includes(search.trim()) ||
      e.case_no.toLowerCase().includes(search.trim().toLowerCase()) ||
      (e.emergency_contact_name || '').includes(search.trim())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">長輩資料與照護檔案管理</h1>
          <p className="text-xs text-[#5E6480] mt-1">
            {canEdit
              ? '管理中心長輩基本資料、飲食照護叮嚀與家屬 LINE 綁定狀態'
              : '檢視您獲授權服務的長輩照護注意事項與緊急聯絡資訊'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#676D8A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋姓名、案號或聯絡人"
              className="h-10 pl-9 pr-3 rounded-xl border border-[#D8DDF2] bg-white text-xs text-[#2A2E45] w-56 focus:outline-none focus:ring-2 focus:ring-[#6C7CE0]/30"
            />
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-xs font-medium flex items-center gap-1.5 shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>新增長輩資料</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white border border-[#E3E6F5] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E3E6F5] p-8 text-center text-sm text-[#5E6480]">
          查無符合條件的長輩資料。
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((elder) => (
            <article
              key={elder.id}
              className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <ElderAvatar src={elder.avatar} name={elder.name} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#2A2E45]">{elder.name}</h2>
                      <span className="text-xs text-[#5E6480] tabular-nums">
                        {elder.gender} · {elder.care_level}
                      </span>
                    </div>
                    <div className="text-xs text-[#5E6480] tabular-nums mt-0.5">
                      案號 {elder.case_no} · 服務起日 {elder.service_start_date || '—'}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      {elder.line_user_id ? (
                        <span className="inline-flex items-center gap-1 text-[#267A56] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>LINE 已綁定（{elder.line_user_id}）</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B84A76] font-medium">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>家屬 LINE 尚未綁定</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEdit(elder)}
                    className="min-h-[36px] px-3 rounded-xl border border-[#D8DDF2] hover:bg-[#EEF0FD] text-xs font-medium text-[#2A2E45] flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#5A6BD8]" />
                    <span>編輯</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-3 border-t border-[#F1F2FA]">
                <div>
                  <span className="text-[#5E6480] inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#5A6BD8]" />
                    <span>緊急聯絡人：</span>
                  </span>
                  <span className="font-medium text-[#2A2E45]">
                    {elder.emergency_contact_name}（{elder.family_relationship}）
                  </span>
                  <div className="text-[#5E6480] tabular-nums mt-0.5">
                    {elder.emergency_contact_phone}
                  </div>
                </div>
                <div>
                  <span className="text-[#5E6480] inline-flex items-center gap-1">
                    <FileHeart className="w-3 h-3 text-[#B84A76]" />
                    <span>慢性病與健康背景：</span>
                  </span>
                  <div className="font-medium text-[#2A2E45] mt-0.5">
                    {elder.chronic_diseases || '無特殊紀錄'}
                  </div>
                </div>
                <div>
                  <span className="text-[#5E6480] inline-flex items-center gap-1">
                    <Utensils className="w-3 h-3 text-[#8362CE]" />
                    <span>飲食注意事項：</span>
                  </span>
                  <div className="text-[#2A2E45] mt-0.5 leading-relaxed">
                    {elder.dietary_notes || '一般飲食'}
                  </div>
                </div>
                <div>
                  <span className="text-[#5E6480] inline-flex items-center gap-1">
                    <HeartHandshake className="w-3 h-3 text-[#267A56]" />
                    <span>照護注意事項：</span>
                  </span>
                  <div className="text-[#2A2E45] mt-0.5 leading-relaxed">
                    {elder.care_notes || '依一般日照常規照顧'}
                  </div>
                </div>
              </div>

              {elder.notes && (
                <div className="text-xs text-[#4A4F6B] bg-[#FAF9FE] p-3 rounded-xl">
                  備註：{elder.notes}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E6F5]">
              <h2 className="text-base font-bold text-[#2A2E45]">
                {editing ? `編輯長輩檔案：${editing.name}` : '新增長輩檔案'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5E6480] hover:bg-[#EEF0FD]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-[#FAF9FE]">
                <ElderAvatar src={form.avatar} name={form.name || '長輩'} size="xl" />
                <div className="space-y-2 flex-1">
                  <div className="font-medium text-[#2A2E45]">長輩照片設定</div>
                  <div className="flex flex-wrap gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-white border border-[#D8DDF2] cursor-pointer hover:bg-[#EEF0FD]">
                      上傳大頭照
                      <input type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                    </label>
                    {DEFAULT_AVATARS.map((av) => (
                      <button
                        key={av.label}
                        type="button"
                        onClick={() => setForm({ ...form, avatar: av.url })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D8DDF2] hover:bg-[#EEF0FD]"
                      >
                        {av.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">姓名 *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">性別</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white"
                  >
                    <option value="男">男</option>
                    <option value="女">女</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">出生日期</label>
                  <input
                    type="date"
                    value={form.birth_date}
                    onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">案號 *</label>
                  <input
                    type="text"
                    value={form.case_no}
                    onChange={(e) => setForm({ ...form, case_no: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">長照等級</label>
                  <input
                    type="text"
                    value={form.care_level}
                    onChange={(e) => setForm({ ...form, care_level: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">服務起日</label>
                  <input
                    type="date"
                    value={form.service_start_date}
                    onChange={(e) => setForm({ ...form, service_start_date: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">緊急聯絡人</label>
                  <input
                    type="text"
                    value={form.emergency_contact_name}
                    onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">聯絡電話</label>
                  <input
                    type="text"
                    value={form.emergency_contact_phone}
                    onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">家屬關係</label>
                  <input
                    type="text"
                    value={form.family_relationship}
                    onChange={(e) => setForm({ ...form, family_relationship: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#4A4F6B] mb-1 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5 text-[#5A6BD8]" />
                  <span>家屬 LINE User ID 綁定（留空代表未綁定）</span>
                </label>
                <input
                  type="text"
                  value={form.line_user_id}
                  onChange={(e) => setForm({ ...form, line_user_id: e.target.value })}
                  placeholder="例如：U_family_chen_001"
                  className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">慢性病史</label>
                  <textarea
                    rows={2}
                    value={form.chronic_diseases}
                    onChange={(e) => setForm({ ...form, chronic_diseases: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">飲食注意事項</label>
                  <textarea
                    rows={2}
                    value={form.dietary_notes}
                    onChange={(e) => setForm({ ...form, dietary_notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">照護注意事項</label>
                  <textarea
                    rows={2}
                    value={form.care_notes}
                    onChange={(e) => setForm({ ...form, care_notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4A4F6B] mb-1">其他備註</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#D8DDF2]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-[#D8DDF2] text-[#4A4F6B]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white font-medium"
                >
                  儲存長輩資料
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

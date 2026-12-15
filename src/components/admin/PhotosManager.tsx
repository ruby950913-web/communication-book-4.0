import { useEffect, useState } from 'react';
import { Upload, Trash2, Image as ImageIcon, ShieldCheck, X, Camera } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { Elder, SecurePhoto, StaffMember } from '../../shared/types';

interface PhotosManagerProps {
  staff: StaffMember;
}

interface PendingFile {
  filename: string;
  mimeType: string;
  dataBase64: string;
  caption: string;
}

export function PhotosManager({ staff }: PhotosManagerProps) {
  const today = new Date().toISOString().split('T')[0];
  const [elders, setElders] = useState<Elder[]>([]);
  const [photos, setPhotos] = useState<SecurePhoto[]>([]);

  const [elderId, setElderId] = useState<number>(0);
  const [date, setDate] = useState<string>(today);
  const [activityType, setActivityType] = useState('園藝輔療');
  const [defaultCaption, setDefaultCaption] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);

  const [filterElderId, setFilterElderId] = useState<string>('');
  const [filterMonth, setFilterMonth] = useState<string>(today.slice(0, 7));

  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadElders() {
    const res = await apiRequest<Elder[]>('/api/elders', {}, 'staff');
    if (res.success && res.data && res.data.length > 0) {
      setElders(res.data);
      setElderId(res.data[0].id);
    }
  }

  async function loadPhotos() {
    const params = new URLSearchParams();
    if (filterElderId) params.set('elder_id', filterElderId);
    if (filterMonth) params.set('month', filterMonth);
    const res = await apiRequest<SecurePhoto[]>(`/api/photos?${params.toString()}`, {}, 'staff');
    if (res.success && res.data) {
      setPhotos(res.data);
    }
  }

  useEffect(() => {
    loadElders();
  }, [staff.id]);

  useEffect(() => {
    loadPhotos();
  }, [filterElderId, filterMonth, staff.id]);

  function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.slice(0, 8).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingFiles((prev) => [
            ...prev,
            {
              filename: file.name,
              mimeType: file.type || 'image/jpeg',
              dataBase64: reader.result as string,
              caption: defaultCaption,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!elderId || pendingFiles.length === 0) {
      setError('請選擇長輩並加入至少一張照片');
      return;
    }

    setUploading(true);
    try {
      const res = await apiRequest(
        '/api/photos',
        {
          method: 'POST',
          body: JSON.stringify({
            elder_id: elderId,
            date,
            activity_type: activityType,
            caption: defaultCaption,
            files: pendingFiles,
          }),
        },
        'staff'
      );

      if (!res.success) {
        setError(res.error || '上傳失敗');
        return;
      }

      setFeedback(res.message || '照片上傳成功');
      setPendingFiles([]);
      setDefaultCaption('');
      await loadPhotos();
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photoId: number) {
    const res = await apiRequest(`/api/photos/${photoId}`, { method: 'DELETE' }, 'staff');
    if (res.success) {
      setFeedback('已刪除照片');
      await loadPhotos();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">活動照片安全上傳與相簿管理</h1>
          <p className="text-xs text-[#5E6480] mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#267A56]" />
            <span>所有照片儲存於受保護私有目錄，僅限授權工作人員與已綁定之家屬依時效憑證檢視</span>
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4 text-xs"
      >
        <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
          <Camera className="w-4 h-4 text-[#5A6BD8]" />
          <span>批次上傳長輩活動照片</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">對應長輩</label>
            <select
              value={elderId}
              onChange={(e) => setElderId(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white"
            >
              {elders.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}（{e.case_no}）
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">活動日期</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">活動分類</label>
            <select
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white"
            >
              <option value="音樂輔療">音樂輔療</option>
              <option value="園藝輔療">園藝輔療</option>
              <option value="肌力體適能">肌力體適能</option>
              <option value="認知桌遊">認知桌遊</option>
              <option value="節慶活動">節慶活動</option>
              <option value="日常照護">日常照護</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[#4A4F6B] mb-1">活動說明（預設）</label>
            <input
              type="text"
              value={defaultCaption}
              onChange={(e) => setDefaultCaption(e.target.value)}
              placeholder="例如：上午團體歌唱拍手"
              className="w-full h-10 px-3 rounded-xl border border-[#D8DDF2]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="min-h-[42px] px-4 rounded-xl border border-dashed border-[#A6B2EE] bg-[#F5F6FE] text-[#4C5BC9] font-medium flex items-center gap-2 cursor-pointer hover:bg-[#EEF0FD]">
            <Upload className="w-4 h-4" />
            <span>選擇多張照片（支援 JPG / PNG / WebP）</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectFiles}
              className="hidden"
            />
          </label>

          {pendingFiles.length > 0 && (
            <button
              type="submit"
              disabled={uploading}
              className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white font-medium disabled:opacity-60"
            >
              {uploading ? '安全上傳中...' : `確認上傳 ${pendingFiles.length} 張照片`}
            </button>
          )}
        </div>

        {pendingFiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {pendingFiles.map((file, idx) => (
              <div
                key={`${file.filename}-${idx}`}
                className="rounded-xl border border-[#D8DDF2] overflow-hidden bg-[#FAF9FE]"
              >
                <div className="relative aspect-[4/3]">
                  <img
                    src={file.dataBase64}
                    alt={file.filename}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label="移除預覽照片"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2">
                  <input
                    type="text"
                    value={file.caption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPendingFiles((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                      );
                    }}
                    placeholder="填寫此張照片說明..."
                    className="w-full h-8 px-2 rounded-lg border border-[#D8DDF2] bg-white text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </form>

      <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#8362CE]" />
            <span>已存檔活動照片（共 {photos.length} 張）</span>
          </h2>

          <div className="flex items-center gap-2">
            <select
              value={filterElderId}
              onChange={(e) => setFilterElderId(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#D8DDF2] text-xs bg-white"
            >
              <option value="">全部長輩</option>
              {elders.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#D8DDF2] text-xs tabular-nums bg-white"
            />
          </div>
        </div>

        {photos.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#676D8A] bg-[#FAF9FE] rounded-xl">
            此篩選條件尚無活動照片。
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-xl border border-[#E3E6F5] overflow-hidden bg-[#FAF9FE] flex flex-col"
              >
                <img
                  src={photo.signed_url}
                  alt={photo.caption || '活動照片'}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover bg-[#EEF0FD]"
                />
                <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#2A2E45]">
                      {photo.elder_name} · {photo.activity_type}
                    </div>
                    <p className="text-[#4A4F6B] mt-1 line-clamp-2">{photo.caption || '（無說明）'}</p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#676D8A] pt-2 border-t border-[#ECEEF7]">
                    <span className="tabular-nums">{photo.date}</span>
                    <button
                      type="button"
                      onClick={() => handleDelete(photo.id)}
                      className="text-[#B84A76] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>刪除</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

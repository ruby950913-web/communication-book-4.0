import { useEffect, useState } from 'react';
import { ShieldCheck, Link2, Smartphone, ArrowRight, UserCheck, Phone } from 'lucide-react';
import { apiRequest, setFamilyToken } from '../../lib/api';
import type { Elder } from '../../shared/types';

interface LiffProfileHint {
  line_user_id: string;
  elder_name: string;
  case_no: string;
  contact_name: string;
  family_relationship: string;
  phone_hint_last4: string;
}

interface LiffLoginViewProps {
  onSuccess: (session: {
    line_user_id: string;
    display_name: string;
    elders: Elder[];
  }) => void;
}

export function LiffLoginView({ onSuccess }: LiffLoginViewProps) {
  const [mode, setMode] = useState<'login' | 'bind'>('login');
  const [profiles, setProfiles] = useState<LiffProfileHint[]>([]);
  const [selectedLineId, setSelectedLineId] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');

  const [bindElderName, setBindElderName] = useState('');
  const [bindPhone, setBindPhone] = useState('');
  const [bindLineId, setBindLineId] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<LiffProfileHint[]>('/api/liff/profiles', {}, 'none').then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        setProfiles(res.data);
        setSelectedLineId(res.data[0].line_user_id);
        setPhoneLast4(res.data[0].phone_hint_last4);
      }
    });
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        token: string;
        line_user_id: string;
        display_name: string;
        elders: Elder[];
      }>(
        '/api/liff/login',
        {
          method: 'POST',
          body: JSON.stringify({
            line_user_id: selectedLineId,
            phone_last4: phoneLast4,
          }),
        },
        'none'
      );

      if (!res.success || !res.data) {
        setError(res.error || 'LINE 帳號驗證失敗');
        return;
      }

      setFamilyToken(res.data.token);
      onSuccess({
        line_user_id: res.data.line_user_id,
        display_name: res.data.display_name,
        elders: res.data.elders,
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleBind(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        token: string;
        line_user_id: string;
        display_name: string;
        elders: Elder[];
      }>(
        '/api/liff/bind',
        {
          method: 'POST',
          body: JSON.stringify({
            elder_name: bindElderName,
            emergency_contact_phone: bindPhone,
            line_user_id: bindLineId,
          }),
        },
        'none'
      );

      if (!res.success || !res.data) {
        setError(res.error || '長輩 LINE 帳號綁定失敗');
        return;
      }

      setFamilyToken(res.data.token);
      onSuccess({
        line_user_id: res.data.line_user_id,
        display_name: res.data.display_name,
        elders: res.data.elders,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-5 space-y-5 min-h-full">
      <div className="bg-white/95 rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F3EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#2A2E45]">家屬端 LINE LIFF 驗證</h2>
            <p className="text-xs text-[#5E6480]">僅限查看已綁定長輩之每日聯絡簿與照片</p>
          </div>
        </div>

        <div className="flex gap-1 p-1 bg-[#F2F3FA] rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'login'
                ? 'bg-white text-[#2A2E45] shadow-sm'
                : 'text-[#5E6480] hover:text-[#2A2E45]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>已綁定家屬登入</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('bind');
              setError('');
            }}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'bind'
                ? 'bg-white text-[#2A2E45] shadow-sm'
                : 'text-[#5E6480] hover:text-[#2A2E45]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5 text-[#8362CE]" />
            <span>首次 LINE 帳號綁定</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            {profiles.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#4A4F6B]">
                  快速選擇已綁定家屬帳號（LINE 身分驗證）
                </label>
                <div className="space-y-2">
                  {profiles.map((p) => {
                    const active = selectedLineId === p.line_user_id;
                    return (
                      <button
                        key={p.line_user_id}
                        type="button"
                        onClick={() => {
                          setSelectedLineId(p.line_user_id);
                          setPhoneLast4(p.phone_hint_last4);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between min-h-[54px] ${
                          active
                            ? 'bg-gradient-to-r from-[#EEF0FD] to-[#F4EEFD] border-[#B4BDF5] text-[#3D489E]'
                            : 'bg-white border-[#E3E6F5] text-[#2A2E45] hover:bg-[#FAF9FE]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">
                            {p.contact_name}（{p.elder_name} {p.family_relationship}）
                          </div>
                          <div className="text-xs text-[#5E6480] tabular-nums mt-0.5">
                            案號 {p.case_no} · 電話末四碼 {p.phone_hint_last4}
                          </div>
                        </div>
                        <ShieldCheck
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#5A6BD8]' : 'text-[#CBD1E6]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4A4F6B] mb-1">
                LINE 帳號識別碼
              </label>
              <input
                type="text"
                value={selectedLineId}
                onChange={(e) => setSelectedLineId(e.target.value)}
                placeholder="例如：U_family_chen_001"
                className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45] focus:outline-none focus:ring-2 focus:ring-[#6C7CE0]/30 focus:border-[#6C7CE0]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A4F6B] mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#5A6BD8]" />
                <span>緊急聯絡電話末四碼</span>
              </label>
              <input
                type="text"
                maxLength={4}
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value)}
                placeholder="輸入 4 碼數字"
                className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm tabular-nums text-[#2A2E45] focus:outline-none focus:ring-2 focus:ring-[#6C7CE0]/30 focus:border-[#6C7CE0]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-sm"
            >
              <span>{loading ? '驗證中...' : '開啟我的家庭聯絡簿'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleBind} className="space-y-4">
            <p className="text-xs text-[#5E6480] leading-relaxed">
              請輸入長輩在中心建檔的完整姓名與緊急聯絡電話，核對無誤後即可完成您的 LINE 帳號綁定。
            </p>
            <div>
              <label className="block text-xs font-medium text-[#4A4F6B] mb-1">長輩姓名</label>
              <input
                type="text"
                value={bindElderName}
                onChange={(e) => setBindElderName(e.target.value)}
                placeholder="例如：陳建國"
                className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4F6B] mb-1">
                中心登記緊急聯絡電話
              </label>
              <input
                type="text"
                value={bindPhone}
                onChange={(e) => setBindPhone(e.target.value)}
                placeholder="例如：0912-345-678"
                className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm tabular-nums text-[#2A2E45]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4F6B] mb-1">
                您的 LINE 帳號代碼
              </label>
              <input
                type="text"
                value={bindLineId}
                onChange={(e) => setBindLineId(e.target.value)}
                placeholder="例如：U_my_line_account"
                className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] bg-white text-sm text-[#2A2E45]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" />
              <span>{loading ? '綁定驗證中...' : '驗證並綁定 LINE 帳號'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

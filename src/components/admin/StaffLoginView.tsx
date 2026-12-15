import { useEffect, useState } from 'react';
import { Shield, KeyRound, UserCheck, ArrowRight, Lock } from 'lucide-react';
import { apiRequest, setStaffToken } from '../../lib/api';
import type { StaffMember } from '../../shared/types';

interface StaffLoginViewProps {
  onSuccess: (staff: StaffMember) => void;
}

export function StaffLoginView({ onSuccess }: StaffLoginViewProps) {
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [checkingBootstrap, setCheckingBootstrap] = useState(true);

  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  const [username, setUsername] = useState('director');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function checkStatus() {
    setCheckingBootstrap(true);
    const res = await apiRequest<{ needs_bootstrap: boolean; env_passcode_configured: boolean }>(
      '/api/auth/bootstrap-status',
      {},
      'none'
    );
    if (res.success && res.data) {
      setNeedsBootstrap(res.data.needs_bootstrap);
    }
    setCheckingBootstrap(false);
  }

  useEffect(() => {
    checkStatus();
  }, []);

  async function handleBootstrap(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (setupPasscode.length < 6) {
      setError('密碼長度需至少 6 個字元');
      return;
    }
    if (setupPasscode !== setupConfirm) {
      setError('兩次輸入的密碼不一致');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(
        '/api/auth/bootstrap',
        {
          method: 'POST',
          body: JSON.stringify({ passcode: setupPasscode }),
        },
        'none'
      );
      if (!res.success) {
        setError(res.error || '設定失敗');
        return;
      }
      setNeedsBootstrap(false);
      setPassword(setupPasscode);
      setInfo(res.message || '初始密碼設定完成，請選擇角色帳號並登入。');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; staff: StaffMember }>(
        '/api/auth/staff/login',
        {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        },
        'none'
      );
      if (!res.success || !res.data) {
        setError(res.error || '登入失敗');
        return;
      }
      setStaffToken(res.data.token);
      onSuccess(res.data.staff);
    } finally {
      setLoading(false);
    }
  }

  if (checkingBootstrap) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[420px]">
        <div className="text-sm text-[#5E6480]">正在檢查工作人員驗證狀態...</div>
      </div>
    );
  }

  if (needsBootstrap) {
    return (
      <div className="max-w-md mx-auto my-8 bg-white rounded-2xl border border-[#E3E6F5] p-6 dreamy-card-glow space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#2A2E45]">初次啟用：設定工作人員密碼</h2>
            <p className="text-xs text-[#5E6480] mt-0.5">
              建立主任、護理師與照服員的伺服器加密初始密碼
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
            {error}
          </div>
        )}

        <form onSubmit={handleBootstrap} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4A4F6B] mb-1">
              設定工作人員初始密碼（至少 6 碼）
            </label>
            <input
              type="password"
              value={setupPasscode}
              onChange={(e) => setSetupPasscode(e.target.value)}
              placeholder="輸入初始密碼"
              className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A4F6B] mb-1">
              再次確認密碼
            </label>
            <input
              type="password"
              value={setupConfirm}
              onChange={(e) => setSetupConfirm(e.target.value)}
              placeholder="再次輸入密碼"
              className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45]"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium transition-all disabled:opacity-60"
          >
            {loading ? '加密建立中...' : '完成初始密碼設定'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-8 bg-white rounded-2xl border border-[#E3E6F5] p-6 dreamy-card-glow space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] text-[#5A6BD8] flex items-center justify-center shrink-0">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#2A2E45]">機構工作人員管理登入</h2>
          <p className="text-xs text-[#5E6480] mt-0.5">依職務身分（主任 / 護理師 / 照服員）取得對應權限</p>
        </div>
      </div>

      {info && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56]">
          {info}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-[#5E6480]">選擇角色帳號</span>
        <div className="grid grid-cols-3 gap-2">
          {[
            { user: 'director', label: '日照主任', name: '黃秀惠' },
            { user: 'nurse', label: '專職護理師', name: '林佳穎' },
            { user: 'caregiver', label: '資深照服員', name: '陳雅婷' },
          ].map((item) => {
            const active = username === item.user;
            return (
              <button
                key={item.user}
                type="button"
                onClick={() => setUsername(item.user)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-[#EEF0FD] to-[#F4EEFD] border-[#B4BDF5] text-[#3D489E]'
                    : 'bg-[#FAF9FE] border-[#E3E6F5] text-[#4A4F6B] hover:bg-[#F2F3FA]'
                }`}
              >
                <div className="text-xs font-semibold flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </div>
                <div className="text-[11px] opacity-80 mt-0.5">{item.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#4A4F6B] mb-1">登入帳號</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45]"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4A4F6B] mb-1 flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#5A6BD8]" />
            <span>登入密碼</span>
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="請輸入工作人員密碼"
            className="w-full h-11 px-3 rounded-xl border border-[#D8DDF2] text-sm text-[#2A2E45]"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-60"
        >
          <span>{loading ? '驗證登入中...' : '進入工作後台'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

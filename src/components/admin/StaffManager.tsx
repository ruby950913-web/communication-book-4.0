import { useEffect, useState } from 'react';
import { UserCog, ShieldCheck, History, Plus, Users, Sparkles, Phone, KeyRound } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AuditLog, Elder, StaffMember, StaffRole } from '../../shared/types';
import { StatusLabel } from '../ui/StatusLabel';

interface StaffManagerProps {
  staff: StaffMember;
}

export function StaffManager({ staff }: StaffManagerProps) {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [elders, setElders] = useState<Elder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('caregiver');
  const [newPhone, setNewPhone] = useState('');
  const [newAuthElders, setNewAuthElders] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    const [sRes, eRes, aRes] = await Promise.all([
      apiRequest<StaffMember[]>('/api/staff', {}, 'staff'),
      apiRequest<Elder[]>('/api/elders', {}, 'staff'),
      apiRequest<AuditLog[]>('/api/audit-logs?limit=30', {}, 'staff'),
    ]);
    if (sRes.success && sRes.data) setStaffList(sRes.data);
    if (eRes.success && eRes.data) {
      setElders(eRes.data);
      setNewAuthElders(eRes.data.map((el) => el.id));
    }
    if (aRes.success && aRes.data) setAuditLogs(aRes.data);
  }

  useEffect(() => {
    loadAll();
  }, [staff.id]);

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await apiRequest(
      '/api/staff',
      {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          username: newUsername,
          password: newPassword,
          role: newRole,
          phone: newPhone,
          authorized_elder_ids: newRole === 'director' ? null : newAuthElders,
        }),
      },
      'staff'
    );
    if (!res.success) {
      setError(res.error || '建立工作人員失敗');
      return;
    }
    setNewName('');
    setNewUsername('');
    setNewPassword('');
    setNewPhone('');
    setFeedback('已建立工作人員帳號與權限');
    await loadAll();
  }

  async function toggleElderAuth(member: StaffMember, elderId: number) {
    if (member.role === 'director') return;
    const current = member.authorized_elder_ids || [];
    const next = current.includes(elderId)
      ? current.filter((id) => id !== elderId)
      : [...current, elderId];
    const res = await apiRequest(
      `/api/staff/${member.id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ authorized_elder_ids: next }),
      },
      'staff'
    );
    if (res.success) {
      setFeedback(`已更新 ${member.name} 的長輩服務授權範圍`);
      await loadAll();
    }
  }

  async function toggleActive(member: StaffMember) {
    const res = await apiRequest(
      `/api/staff/${member.id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ is_active: member.is_active === 1 ? 0 : 1 }),
      },
      'staff'
    );
    if (res.success) {
      await loadAll();
    }
  }

  if (staff.role !== 'director') {
    return (
      <div className="bg-white rounded-2xl border border-[#E3E6F5] p-8 text-center text-sm text-[#5E6480] dreamy-card-glow">
        工作人員管理與資料修改紀錄僅限「日照中心主任」存取。
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] border border-[#E3E6F5] flex items-center justify-center shrink-0">
          <Users className="w-5 h-5 text-[#5A6BD8]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#2A2E45]">工作人員角色權限與修改紀錄</h1>
          <p className="text-xs text-[#5E6480] mt-1">
            管理中心同仁帳號、設定護理師與照服員可存取的長輩範圍，並稽核重要資料修改歷程
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#E8F6F0] border border-[#CBE7D6] text-xs text-[#267A56] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-[#FDF0F6] border border-[#F4CADB] text-xs text-[#A83A65]">
          {error}
        </div>
      )}

      {/* Create Staff Form */}
      <form
        onSubmit={handleCreateStaff}
        className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4 text-xs"
      >
        <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#EEF0FD] flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 text-[#5A6BD8]" />
          </span>
          <span>新增工作人員帳號</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="同仁姓名"
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
            required
          />
          <input
            type="text"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            placeholder="登入帳號 (英文)"
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
            required
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="密碼 (至少 6 碼)"
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
            required
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as StaffRole)}
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] bg-white text-[#2A2E45]"
          >
            <option value="caregiver">照服員</option>
            <option value="nurse">專職護理師</option>
            <option value="director">日照中心主任</option>
          </select>
          <input
            type="text"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="分機 / 聯絡電話"
            className="h-10 px-3 rounded-xl border border-[#D8DDF2] text-[#2A2E45] bg-[#FAF9FE]/50 focus:bg-white focus:outline-none focus:border-[#6C7CE0]"
          />
        </div>

        {newRole !== 'director' && (
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#FAF9FE] border border-[#E7E4F6]">
            <span className="text-[#5E6480] font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5A6BD8]" />
              <span>授權服務長輩：</span>
            </span>
            {elders.map((el) => (
              <label key={el.id} className="inline-flex items-center gap-1.5 cursor-pointer text-[#2A2E45]">
                <input
                  type="checkbox"
                  checked={newAuthElders.includes(el.id)}
                  onChange={(e) => {
                    setNewAuthElders((prev) =>
                      e.target.checked ? [...prev, el.id] : prev.filter((id) => id !== el.id)
                    );
                  }}
                  className="accent-[#6C7CE0]"
                />
                <span>{el.name}</span>
              </label>
            ))}
          </div>
        )}

        <button
          type="submit"
          className="min-h-[40px] px-5 rounded-xl bg-gradient-to-r from-[#6C7CE0] to-[#8772DE] hover:from-[#5A6BD8] hover:to-[#7660D3] text-white font-medium shadow-sm inline-flex items-center gap-1.5"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>建立工作人員帳號</span>
        </button>
      </form>

      {/* Staff List & Elder Authorization */}
      <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
        <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#F4EEFD] flex items-center justify-center">
            <UserCog className="w-3.5 h-3.5 text-[#8362CE]" />
          </span>
          <span>現有工作人員與授權長輩設定</span>
        </h2>

        <div className="divide-y divide-[#F1F2FA]">
          {staffList.map((member) => (
            <div key={member.id} className="py-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#EEF0FD] to-[#F4EEFD] border border-[#DCE0F5] text-[#5A6BD8] font-bold flex items-center justify-center">
                    {member.avatar || member.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#2A2E45]">
                      {member.name} · {member.role_title}
                    </div>
                    <div className="text-[#5E6480] tabular-nums flex flex-wrap items-center gap-x-2">
                      <span>帳號：{member.username}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#8362CE]" />
                        {member.phone || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <StatusLabel
                    tone={member.is_active === 1 ? 'success' : 'neutral'}
                    text={member.is_active === 1 ? '啟用中' : '已停用'}
                  />
                  {member.id !== staff.id && (
                    <button
                      type="button"
                      onClick={() => toggleActive(member)}
                      className="px-3 py-1.5 rounded-lg border border-[#D8DDF2] hover:bg-[#EEF0FD] text-[#2A2E45] transition-colors"
                    >
                      {member.is_active === 1 ? '停用帳號' : '重新啟用'}
                    </button>
                  )}
                </div>
              </div>

              <div className="pl-11 flex flex-wrap items-center gap-3 text-[#4A4F6B]">
                <span className="text-[#5E6480] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#267A56]" />
                  <span>長輩授權範圍：</span>
                </span>
                {member.role === 'director' ? (
                  <span className="text-[#267A56] font-medium">主任具備全中心長輩管理權限</span>
                ) : (
                  elders.map((el) => {
                    const checked = (member.authorized_elder_ids || []).includes(el.id);
                    return (
                      <label key={el.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleElderAuth(member, el.id)}
                          className="accent-[#6C7CE0]"
                        />
                        <span>{el.name}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Logs */}
      <section className="bg-white rounded-2xl border border-[#E3E6F5] p-5 dreamy-card-glow space-y-4">
        <h2 className="text-sm font-semibold text-[#2A2E45] flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#EEF0FD] flex items-center justify-center">
            <History className="w-3.5 h-3.5 text-[#5A6BD8]" />
          </span>
          <span>重要資料修改稽核紀錄</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E6F5] text-[#5E6480]">
                <th className="py-2 px-3 font-medium">時間</th>
                <th className="py-2 px-3 font-medium">操作人員</th>
                <th className="py-2 px-3 font-medium">動作</th>
                <th className="py-2 px-3 font-medium">對象</th>
                <th className="py-2 px-3 font-medium">明細</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2FA]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF9FE]">
                  <td className="py-2.5 px-3 tabular-nums text-[#5E6480] whitespace-nowrap">
                    {log.created_at.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-2.5 px-3 text-[#2A2E45] whitespace-nowrap">{log.actor_name}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#5A6BD8]">{log.action}</td>
                  <td className="py-2.5 px-3 text-[#5E6480]">
                    {log.target_type} #{log.target_id}
                  </td>
                  <td className="py-2.5 px-3 text-[#5E6480] max-w-xs truncate">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

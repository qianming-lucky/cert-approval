import React, { useState } from 'react';
import { Check, Plus, ShieldCheck, UserCog, X } from 'lucide-react';
import type {
  PageKey,
  RoleDefinition,
  RoleKey,
  SystemUser,
} from '../../types/prototype';
import { nowTimestamp } from '../../utils/workflowEngine';
import {
  EpointSearchBar,
  EpointSectionHeader,
  PaginationBar,
  StatusTag,
} from '../common/SharedUI';

export function SysUsersView({
  users,
  roleDefs,
  onSaveUser,
  onToggleUserStatus,
}: {
  users: SystemUser[];
  roleDefs: RoleDefinition[];
  onSaveUser: (user: SystemUser, isNew: boolean) => void;
  onToggleUserStatus: (userId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<SystemUser | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = users.filter((u) => {
    const q = keyword.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.account.toLowerCase().includes(q) ||
      u.dept.toLowerCase().includes(q) ||
      u.phone.includes(q)
    );
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: `USR-${Date.now().toString().slice(-4)}`,
      name: '',
      account: '',
      dept: '标证通运营管理部',
      role: 'project_manager',
      phone: '13812345678',
      status: '启用',
      lastLoginAt: nowTimestamp(),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim() || !editing.account.trim()) return;
    onSaveUser(editing, isNew);
    setEditing(null);
  };

  const allChecked = paged.length > 0 && paged.every((u) => selectedIds.includes(u.id));

  const toggleAll = () => {
    if (allChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paged.map((u) => u.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchStatus = (targetStatus: '启用' | '停用') => {
    const targets = selectedIds.length > 0 ? selectedIds : paged[0] ? [paged[0].id] : [];
    targets.forEach((id) => {
      const usr = users.find((u) => u.id === id);
      if (usr && usr.status !== targetStatus) {
        onToggleUserStatus(id);
      }
    });
  };

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleBatchStatus('启用')}
            className="epoint-btn-primary"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>启用</span>
          </button>
          <button
            type="button"
            onClick={() => handleBatchStatus('停用')}
            className="epoint-btn-danger"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>禁用</span>
          </button>
          <button type="button" onClick={openNew} className="epoint-btn-primary">
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>新增用户</span>
          </button>
          <span className="text-[#64748b]">
            管理 9 类独立角色账号（系统管理员、项目经理、产品经理、配置开发、商务审核、分公司GM、<strong>BU总</strong>、运营中心[仅OA通知]、客服[仅只读速查表]）
          </span>
        </div>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setPage(1);
        }}
        primaryFields={
          <label className="inline-flex items-center gap-2">
            <span className="text-[#555555]">姓名/账号/部门/手机：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="输入用户姓名 / 登录账号 / 部门 / 手机号"
              className="w-64 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
            />
          </label>
        }
      />

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-9 text-center">
                  <input
                    type="checkbox"
                    aria-label="全选当前页用户"
                    checked={allChecked}
                    onChange={toggleAll}
                    className="accent-white"
                  />
                </th>
                <th className="w-11 text-center">序</th>
                <th>用户姓名</th>
                <th>登录账号</th>
                <th>所属部门</th>
                <th>所属角色</th>
                <th>绑定手机号</th>
                <th>最近登录</th>
                <th>状态</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((u, idx) => {
                const roleName = roleDefs.find((r) => r.key === u.role)?.name || u.role;
                const isSelected = selectedIds.includes(u.id);
                return (
                  <tr
                    key={u.id}
                    onClick={() => toggleOne(u.id)}
                    className={isSelected ? 'epoint-row-highlight' : ''}
                  >
                    <td className="text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`选择用户 ${u.name}`}
                        checked={isSelected}
                        onChange={() => toggleOne(u.id)}
                        className="accent-[#2d8cf0]"
                      />
                    </td>
                    <td className="text-center font-mono-tabular text-[#64748b]">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="font-semibold text-[#222222]">{u.name}</td>
                    <td className="font-mono-tabular text-[#475569]">{u.account}</td>
                    <td>{u.dept}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded-[2px] bg-[#eff6ff] text-[#1d6fd6] border border-[#bfdbfe]">
                        {roleName}
                      </span>
                    </td>
                    <td className="font-mono-tabular">{u.phone}</td>
                    <td className="font-mono-tabular text-[#64748b]">{u.lastLoginAt}</td>
                    <td>
                      <StatusTag status={u.status} />
                    </td>
                    <td
                      className="text-center whitespace-nowrap space-x-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsNew(false);
                          setEditing({ ...u });
                        }}
                        className="text-[#2d8cf0] hover:underline"
                      >
                        编辑 / 分配角色
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleUserStatus(u.id)}
                        className="text-[#b45309] hover:underline"
                      >
                        {u.status === '启用' ? '停用' : '启用'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs"
          >
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <span className="font-medium text-sm">
                {isNew ? '新增系统用户' : `编辑用户：${editing.name}`}
              </span>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="关闭用户弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">姓名 *</label>
                  <input
                    required
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">登录账号 *</label>
                  <input
                    required
                    type="text"
                    value={editing.account}
                    onChange={(e) => setEditing({ ...editing, account: e.target.value })}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">所属部门</label>
                  <input
                    type="text"
                    value={editing.dept}
                    onChange={(e) => setEditing({ ...editing, dept: e.target.value })}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">绑定手机号 *</label>
                  <input
                    required
                    type="text"
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-medium">分配角色</label>
                <select
                  value={editing.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as RoleKey;
                    setEditing({
                      ...editing,
                      role: nextRole,
                    });
                  }}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  {roleDefs.map((rd) => (
                    <option key={rd.key} value={rd.key}>
                      {rd.name}
                    </option>
                  ))}
                </select>
              </div>
              {editing.role === 'bu_head' && (
                <div className="p-2 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[11px]">
                  BU总为独立角色，承担固定必经的「BU总审核」及紧急变更补充审核职责。
                </div>
              )}
            </div>
            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="epoint-btn-default">
                取消
              </button>
              <button type="submit" className="epoint-btn-primary">
                保存
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export type EditableRoleFlagKey =
  | 'canOaRegister'
  | 'canApply'
  | 'canDevConfig'
  | 'canPmVerify'
  | 'canCommercialReview'
  | 'canGmApprove'
  | 'canBuApprove'
  | 'canFormalRelease'
  | 'canManageConfigMeta';

export function SysPermissionsView({
  roleDefs,
  onToggleRolePage,
  onToggleRoleFlag,
}: {
  roleDefs: RoleDefinition[];
  onToggleRolePage: (roleKey: RoleKey, page: PageKey) => void;
  onToggleRoleFlag: (roleKey: RoleKey, flag: EditableRoleFlagKey) => void;
}) {
  const [selectedRole, setSelectedRole] = useState<RoleKey>('bu_head');
  const activeRole = roleDefs.find((r) => r.key === selectedRole) || roleDefs[0];

  const pageLabels: Array<{ key: PageKey; label: string; group: string }> = [
    { key: 'dashboard', label: '工作台', group: '我的首页' },
    { key: 'requests', label: '配置申请列表', group: '业务审核' },
    { key: 'new-request', label: '新建配置申请', group: '业务审核' },
    { key: 'dev-config', label: '开发配置自测', group: '业务审核' },
    { key: 'pm-verify', label: '项目经理审核验证', group: '业务审核' },
    { key: 'commercial-review', label: '待商务审核', group: '业务审核' },
    { key: 'gm-approval', label: 'GM审核', group: '业务审核' },
    { key: 'bu-approval', label: 'BU总审核（固定必经）', group: '业务审核' },
    { key: 'formal-release', label: '待正式发布', group: '业务审核' },
    { key: 'approval-records', label: '审批记录', group: '业务审核' },
    { key: 'emergency-changes', label: '紧急变更', group: '业务审核' },
    { key: 'config-items', label: '配置项清单', group: '应用管理' },
    { key: 'config-categories', label: '配置分类管理', group: '应用管理' },
    { key: 'workflow-config', label: '工作流配置', group: '应用管理' },
    { key: 'approval-levels', label: '审批等级管理', group: '应用管理' },
    { key: 'support-lookup', label: '客服速查表（全角色只读可查）', group: '客服速查' },
    { key: 'audit-changes', label: '配置变更记录', group: '综合管理' },
    { key: 'audit-versions', label: '配置版本管理', group: '综合管理' },
    { key: 'audit-logs', label: '操作日志', group: '综合管理' },
    { key: 'sys-users', label: '用户与角色', group: '组织架构管理' },
    { key: 'sys-permissions', label: '权限配置', group: '组织架构管理' },
  ];

  const actionFlags: Array<{
    key: EditableRoleFlagKey;
    label: string;
  }> = [
    { key: 'canOaRegister', label: '发起OA需求登记' },
    { key: 'canApply', label: '发起配置申请 / 版本恢复' },
    { key: 'canDevConfig', label: '开发配置自测（测试环境）' },
    { key: 'canPmVerify', label: '执行项目经理审核验证' },
    { key: 'canCommercialReview', label: '执行商务审核' },
    { key: 'canGmApprove', label: '执行GM审核（分公司GM）' },
    { key: 'canBuApprove', label: '执行BU总审核（不可关闭）' },
    { key: 'canFormalRelease', label: '执行生产正式发布' },
    { key: 'canManageConfigMeta', label: '配置工作流及分类规则' },
  ];

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex items-center gap-2 text-xs">
        <UserCog className="w-4 h-4 text-[#2d8cf0]" />
        <span className="font-semibold text-[#222222]">RBAC 角色菜单与动作权限矩阵配置（V1.1）</span>
        <span className="text-[#64748b]">
          严格遵循职责分离：开发配置自测 ≠ PM验证 ≠ 商务 ≠ GM ≠ <strong>BU总（权限不可关闭）</strong>；运营仅收OA提醒；客服速查表全角色只读可查（客服人员仅限速查表）
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-4 bg-white border border-[#dce4ec] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#3a95e7] text-white font-medium text-xs">
            角色列表（9类独立角色）
          </div>
          <div className="divide-y divide-[#e6ecf2]">
            {roleDefs.map((rd) => (
              <button
                key={rd.key}
                type="button"
                onClick={() => setSelectedRole(rd.key)}
                className={`w-full text-left p-3 text-xs transition-colors ${
                  selectedRole === rd.key ? 'bg-[#fff9db]' : 'hover:bg-[#edf5ff]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#222222]">{rd.name}</span>
                  <span className="font-mono-tabular text-[11px] text-[#2d8cf0]">
                    {rd.allowedPages.length} 页权限
                  </span>
                </div>
                <p className="text-[11px] text-[#64748b] mt-1">{rd.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="xl:col-span-8 space-y-3">
          <div className="bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
            <EpointSectionHeader
              index="01"
              title={`当前配置角色：${activeRole.name}`}
              rightExtra={
                <span className="text-[#64748b] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2d8cf0]" />
                  {activeRole.canViewSupportLookupOnly
                    ? '数据安全边界：只读公开速查数据'
                    : '受控业务角色'}
                </span>
              }
            />

            {activeRole.key === 'bu_head' && (
              <div className="p-2.5 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b]">
                <strong>权限硬约束：</strong>BU总角色的「BU总审核」审批权限已系统锁定开启，不允许通过权限配置关闭或跳过。
              </div>
            )}
            {activeRole.key === 'ops' && (
              <div className="p-2.5 bg-[#eff6ff] border border-[#bfdbfe] text-[#1e3a8a]">
                <strong>系统边界说明：</strong>运营中心与其他通知对象一起接收涉及合同、分润、收款方、结算事项的 OA 通知，自行前往营收对账平台操作，无需在标证通管理端做反馈，本系统不建设运营对账平台页面或直连同步功能。
              </div>
            )}

            <div>
              <div className="font-semibold text-[#222222] mb-2">核心动作与环节职责权限</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {actionFlags.map((flag) => {
                  const isBuLocked =
                    activeRole.key === 'bu_head' && flag.key === 'canBuApprove';
                  const isDevPmLocked =
                    activeRole.key === 'developer' && flag.key === 'canPmVerify';
                  return (
                    <label
                      key={flag.key}
                      className="flex items-center gap-2 p-2.5 border border-[#dce4ec] rounded-[2px] bg-[#f8fafd] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={
                          activeRole.key === 'admin' ||
                          activeRole.key === 'support' ||
                          isBuLocked ||
                          isDevPmLocked
                        }
                        checked={Boolean(activeRole[flag.key])}
                        onChange={() => onToggleRoleFlag(activeRole.key, flag.key)}
                        className="accent-[#2d8cf0]"
                      />
                      <span className="text-[#222222]">{flag.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#222222] mb-2">菜单页面可见权限</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {pageLabels.map((pg) => {
                  const checked = activeRole.allowedPages.includes(pg.key);
                  return (
                    <label
                      key={pg.key}
                      className="flex items-center gap-2 p-2 border border-[#dce4ec] rounded-[2px] bg-white cursor-pointer hover:bg-[#f8fafd]"
                    >
                      <input
                        type="checkbox"
                        disabled={activeRole.key === 'admin' || activeRole.key === 'support'}
                        checked={checked}
                        onChange={() => onToggleRolePage(activeRole.key, pg.key)}
                        className="accent-[#2d8cf0]"
                      />
                      <span className="text-[#222222]">{pg.label}</span>
                      <span className="text-[10.5px] text-[#64748b] ml-auto">{pg.group}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

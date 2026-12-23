import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Info,
  Lock,
  Search,
  ShieldAlert,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type {
  PageKey,
  RiskLevel,
  RoleDefinition,
  RoleKey,
  SystemNotification,
  SystemUser,
} from '../../types/prototype';

export function RiskTag({ level }: { level: RiskLevel }) {
  if (level === '三级') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] border border-[#fca5a5] bg-[#fef2f2] text-[#c93632] whitespace-nowrap">
        <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>三级高风险</span>
      </span>
    );
  }
  if (level === '二级') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] border border-[#fcd34d] bg-[#fffbeb] text-[#b45309] whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>二级中风险</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] border border-[#bfdbfe] bg-[#eff6ff] text-[#1d6fd6] whitespace-nowrap">
      <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>一级低风险</span>
    </span>
  );
}

export function StatusTag({ status }: { status: string }) {
  const s = status;
  if (
    s === '已发布/已生效' ||
    s === '验证通过' ||
    s === '自测通过' ||
    s === '商务审核通过' ||
    s === 'GM审核通过' ||
    s === 'BU总审核通过' ||
    s === '审批通过' ||
    s === '执行成功' ||
    s === '启用' ||
    s === '已上线完结' ||
    s === '已补齐' ||
    s === '已执行' ||
    s === '有效（已核验）' ||
    s === '已通过OA通知运营核实' ||
    s === '发布成功' ||
    s === '已生效' ||
    s === '成功'
  ) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#ecfdf5] text-[#15803d] border border-[#a7f3d0] whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (
    s === '审批驳回' ||
    s === '审核驳回' ||
    s === '已驳回' ||
    s === 'BU总审核不通过' ||
    s === '自测不通过' ||
    s === '验证不通过' ||
    s === '发布失败' ||
    s === '执行失败' ||
    s === '验证失败' ||
    s === '发布拦截' ||
    s === '异常拦截' ||
    s === '停用' ||
    s === '已停用' ||
    s === '失败' ||
    s === '拦截' ||
    s === '未生效（发布失败）' ||
    s === '紧急变更处理中'
  ) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#fef2f2] text-[#c93632] border border-[#fecaca] whitespace-nowrap">
        <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (
    s === '待提交' ||
    s === '待产品发起申请' ||
    s === '开发配置自测中' ||
    s === '待开发配置' ||
    s === '开发配置中' ||
    s === '待开发自测' ||
    s === '待项目经理验证' ||
    s === '待项目经理审核验证' ||
    s === '待验证' ||
    s === '待商务审核' ||
    s === '待GM审核' ||
    s === '待BU总审核' ||
    s === '待BU总补充审核' ||
    s === '待正式发布' ||
    s === '待应急审批' ||
    s === '待GM审批' ||
    s === '待补齐' ||
    s === '待运营核实' ||
    s === '待发布' ||
    s === '待上线' ||
    s === '待人工核查'
  ) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#fffbeb] text-[#b45309] border border-[#fde68a] whitespace-nowrap">
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (
    s === '正式发布中' ||
    s === '已关联配置申请' ||
    s === '审批中' ||
    s === '验证中' ||
    s === '灰度中' ||
    s === '发布中'
  ) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#eff6ff] text-[#1d6fd6] border border-[#bfdbfe] whitespace-nowrap">
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1] whitespace-nowrap">
      <span>{status}</span>
    </span>
  );
}

export function DataSourceTag({ source }: { source: '标证通管理端' | '运营对账平台' }) {
  if (source === '运营对账平台') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded-[2px] bg-[#f8fafc] text-[#334155] border border-[#94a3b8] whitespace-nowrap">
        <Lock className="w-3 h-3 text-[#64748B] shrink-0" aria-hidden="true" />
        <span>运营对账平台 · 只读</span>
      </span>
    );
  }
  return (
    <span className="text-xs text-[#475569] whitespace-nowrap">标证通管理端</span>
  );
}

/**
 * Epoint authentic section heading with vertical blue bar + full-width bottom blue rule + circular collapse chevron
 */
export function EpointSectionHeader({
  index,
  title,
  collapsed,
  onToggle,
  rightExtra,
}: {
  index?: string;
  title: string;
  collapsed?: boolean;
  onToggle?: () => void;
  rightExtra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between pb-1.5 border-b border-[#2d8cf0] mb-3">
      <div className="flex items-center gap-2">
        <span className="w-[3px] h-4 bg-[#2d8cf0] inline-block shrink-0" aria-hidden="true" />
        <h3 className="text-[14px] font-semibold text-[#222222]">
          {index ? `${index} ${title}` : title}
        </h3>
      </div>
      <div className="flex items-center gap-2">
        {rightExtra}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? `展开${title}` : `收起${title}`}
            className="w-5 h-5 rounded-full border border-[#6cb2f5] text-[#2d8cf0] hover:bg-[#eff6ff] flex items-center justify-center transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Epoint authentic collapsible search bar (collapsed 1-row inline -> expanded 2-column label/input grid)
 */
export function EpointSearchBar({
  primaryFields,
  expandedFields,
  onSearch,
  onReset,
}: {
  primaryFields: React.ReactNode;
  expandedFields?: React.ReactNode;
  onSearch: () => void;
  onReset?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white border border-[#dce4ec] px-3.5 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 flex-1 min-w-0">
          {primaryFields}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onSearch}
            className="epoint-btn-primary"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>搜索</span>
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="epoint-btn-default"
            >
              重置
            </button>
          )}
          {expandedFields && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? '收起高级搜索' : '展开高级搜索'}
              aria-expanded={expanded}
              className="w-7 h-7 flex items-center justify-center bg-[#2d8cf0] hover:bg-[#1f79d8] text-white rounded-[2px] transition-colors"
            >
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {expanded && expandedFields && (
        <div className="mt-2.5 pt-2.5 border-t border-[#e8eef5] grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
          {expandedFields}
        </div>
      )}
    </div>
  );
}

/**
 * Epoint authentic bottom pagination bar: [pageSize v] |< < [page] / totalPages > >| ... 每页 X 条，共 Y 条
 */
export function PaginationBar({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (next: number) => void;
  onPageSizeChange?: (size: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  return (
    <div className="px-3 py-1.5 border-t border-[#dce4ec] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569] select-none">
      <div className="flex items-center gap-1.5">
        {onPageSizeChange && (
          <select
            aria-label="每页显示条数"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="h-6 px-1.5 bg-white border border-[#cbd5e1] rounded-[2px] text-xs font-mono-tabular"
          >
            <option value={8}>8</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
          </select>
        )}

        <div className="flex items-center gap-0.5 pl-1.5 border-l border-[#dce4ec]">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(1)}
            aria-label="首页"
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[#2d8cf0] hover:bg-[#e6f2fe] disabled:text-[#b8c4d0] disabled:hover:bg-transparent disabled:cursor-not-allowed"
          >
            <ChevronsLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="上一页"
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[#2d8cf0] hover:bg-[#e6f2fe] disabled:text-[#b8c4d0] disabled:hover:bg-transparent disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1 px-1 tabular-nums">
            <input
              type="number"
              min={1}
              max={totalPages}
              aria-label="当前页码"
              value={safePage}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (!Number.isNaN(n) && n >= 1 && n <= totalPages) {
                  onPageChange(n);
                }
              }}
              className="w-9 h-6 px-1 text-center bg-white border border-[#cbd5e1] rounded-[2px] font-mono-tabular text-xs"
            />
            <span className="text-[#64748b] font-mono-tabular">/ {totalPages}</span>
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="下一页"
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[#2d8cf0] hover:bg-[#e6f2fe] disabled:text-[#b8c4d0] disabled:hover:bg-transparent disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            aria-label="末页"
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[#2d8cf0] hover:bg-[#e6f2fe] disabled:text-[#b8c4d0] disabled:hover:bg-transparent disabled:cursor-not-allowed"
          >
            <ChevronsRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="tabular-nums text-[#555555]">
        每页 {pageSize} 条，共 <strong className="text-[#222222]">{total}</strong> 条
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmText = '确认操作',
  confirmTone = 'primary',
  requireInput = false,
  inputLabel,
  inputPlaceholder,
  initialInput = '',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  confirmTone?: 'primary' | 'danger' | 'success';
  requireInput?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  initialInput?: string;
  onConfirm: (inputVal: string) => void;
  onCancel: () => void;
}) {
  const [val, setVal] = useState(initialInput);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  const btnCls =
    confirmTone === 'danger'
      ? 'bg-[#e04844] hover:bg-[#c93632] text-white'
      : confirmTone === 'success'
        ? 'bg-[#15803d] hover:bg-[#166534] text-white'
        : 'bg-[#2d8cf0] hover:bg-[#1f79d8] text-white';

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden">
        <div className="px-4 py-2.5 flex items-center justify-between bg-[#0b7ad1] text-white">
          <h3 className="text-sm font-medium">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="关闭确认弹窗"
            className="p-0.5 text-white/85 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs text-[#333333]">
          <p className="leading-relaxed">{message}</p>
          {(requireInput || inputLabel) && (
            <div className="space-y-1.5">
              <label className="block font-medium text-[#222222]">
                {inputLabel || '说明信息'} {requireInput && <span className="text-[#e04844]">*</span>}
              </label>
              <textarea
                rows={3}
                value={val}
                onChange={(e) => {
                  setVal(e.target.value);
                  setErr('');
                }}
                placeholder={inputPlaceholder || '请输入处理说明...'}
                className="w-full px-2.5 py-2 border border-[#cbd5e1] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
              {err && <p className="text-[#e04844]">{err}</p>}
            </div>
          )}
        </div>
        <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="epoint-btn-default"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              if (requireInput && !val.trim()) {
                setErr('请填写必填说明后再继续');
                return;
              }
              onConfirm(val.trim());
            }}
            className={`px-3.5 h-7 text-xs font-medium rounded-[2px] ${btnCls}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PersonalCenterModal({
  open,
  user,
  roleDef,
  onClose,
}: {
  open: boolean;
  user: SystemUser;
  roleDef: RoleDefinition;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="个人中心"
    >
      <div className="bg-white w-full max-w-lg border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden">
        <div className="px-4 py-2.5 flex items-center justify-between bg-[#0b7ad1] text-white">
          <div className="flex items-center gap-2 font-medium text-sm">
            <User className="w-4 h-4" aria-hidden="true" />
            <span>个人中心 · 账号与角色权限详情</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭个人中心"
            className="p-0.5 text-white/85 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 text-xs">
          <EpointSectionHeader index="01" title="账号基础信息" />
          <div className="grid grid-cols-2 gap-3 bg-[#f8fafd] border border-[#e2e8f0] p-3.5">
            <div>
              <div className="text-[#64748b]">用户姓名</div>
              <div className="font-semibold text-[#222222] mt-0.5">{user.name}</div>
            </div>
            <div>
              <div className="text-[#64748b]">登录账号</div>
              <div className="font-mono-tabular text-[#222222] mt-0.5">{user.account}</div>
            </div>
            <div>
              <div className="text-[#64748b]">所属部门</div>
              <div className="text-[#222222] mt-0.5">{user.dept}</div>
            </div>
            <div>
              <div className="text-[#64748b]">当前授权角色</div>
              <div className="font-semibold text-[#2d8cf0] mt-0.5">{roleDef.name}</div>
            </div>
            <div>
              <div className="text-[#64748b]">联系方式</div>
              <div className="font-mono-tabular text-[#222222] mt-0.5">{user.phone}</div>
            </div>
            <div>
              <div className="text-[#64748b]">最近登录时间</div>
              <div className="font-mono-tabular text-[#222222] mt-0.5">{user.lastLoginAt}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <EpointSectionHeader index="02" title="角色权限说明" />
            <p className="text-[#475569] leading-relaxed">{roleDef.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11.5px]">
            <div className="border border-[#e2e8f0] p-2.5 bg-[#f8fafd]">
              <span className="text-[#64748b]">OA与审核职责：</span>
              <span className="font-medium text-[#222222]">
                {[
                  roleDef.canOaRegister && 'OA需求登记',
                  roleDef.canApply && '配置申请提交',
                  roleDef.canCommercialReview && '商务审核',
                  roleDef.canGmApprove && 'GM审核（分公司GM）',
                  roleDef.canBuApprove && 'BU总审核（固定必经）',
                ]
                  .filter(Boolean)
                  .join(' / ') || '无'}
              </span>
            </div>
            <div className="border border-[#e2e8f0] p-2.5 bg-[#f8fafd]">
              <span className="text-[#64748b]">配置 / 验证 / 发布：</span>
              <span className="font-medium text-[#222222]">
                {[
                  roleDef.canDevConfig && '开发配置与自测',
                  roleDef.canPmVerify && '项目经理审核验证',
                  roleDef.canFormalRelease && '正式发布',
                  roleDef.canViewSupportLookupOnly && '客服速查表只读',
                ]
                  .filter(Boolean)
                  .join(' / ') || '无'}
              </span>
            </div>
          </div>
        </div>
        <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="epoint-btn-primary"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

export function NotificationDrawer({
  open,
  notifications,
  currentRole,
  onClose,
  onMarkAllRead,
  onNavigate,
}: {
  open: boolean;
  notifications: SystemNotification[];
  currentRole: RoleKey;
  onClose: () => void;
  onMarkAllRead: () => void;
  onNavigate: (page: PageKey, relatedId?: string, notifId?: string) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const [channelTab, setChannelTab] = useState<string>('全部');

  if (!open) return null;
  const visible = notifications.filter(
    (n) => currentRole === 'admin' || n.targetRoles.includes(currentRole)
  );
  const filteredVisible =
    channelTab === '全部'
      ? visible
      : visible.filter((n) => (n.channel || '站内通知') === channelTab);

  return (
    <div className="fixed inset-0 z-[70] bg-black/35 flex justify-end" role="dialog" aria-modal="true" aria-label="消息通知中心">
      <div className="bg-white w-full max-w-md h-full border-l border-[#cbd5e1] shadow-2xl flex flex-col">
        <div className="px-4 py-2.5 flex items-center justify-between bg-[#0b7ad1] text-white">
          <div className="flex items-center gap-2 font-medium text-sm">
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>消息与待办通知（{visible.length}）</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs text-white/90 hover:text-white underline"
            >
              全部标为已读
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭消息抽屉"
              className="p-0.5 text-white/85 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="px-3 py-2 bg-white border-b border-[#e2e8f0] flex flex-wrap gap-1.5 text-[11px]">
          {[
            { label: '全部', value: '全部' },
            { label: 'OA待办', value: 'OA待办通知' },
            { label: '审批结果', value: '审批结果通知' },
            { label: '发布结果', value: '发布结果通知' },
            { label: '运营事项', value: '运营事项通知' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setChannelTab(tab.value)}
              className={`px-2 py-0.5 rounded-[2px] border ${
                channelTab === tab.value
                  ? 'bg-[#2d8cf0] text-white border-[#2d8cf0]'
                  : 'bg-[#f8fafc] text-[#475569] border-[#cbd5e1] hover:border-[#2d8cf0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#f3f6fa]">
          {filteredVisible.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748b]">当前分类暂无通知记录</div>
          ) : (
            filteredVisible.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.targetPage, n.relatedId, n.id)}
                className={`w-full text-left p-3 rounded-[2px] border transition-colors ${
                  n.read
                    ? 'bg-white border-[#dce4ec] hover:bg-[#f8fafd]'
                    : 'bg-[#eff6ff] border-[#93c5fd] hover:bg-[#dbeafe]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#222222] truncate">{n.title}</span>
                  <span className="text-[11px] font-mono-tabular text-[#64748b] shrink-0">
                    {n.createdAt}
                  </span>
                </div>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">{n.content}</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="px-1.5 py-0.5 bg-[#f1f5f9] border border-[#cbd5e1] text-[#475569] rounded-[2px]">
                    {n.channel || '站内通知'}
                  </span>
                  <span className="text-[#2d8cf0] font-medium">
                    {n.channel === '运营事项通知' ? '查看关联申请单 →' : '点击前往处理 →'}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Authentic Epoint 新点标证通管理平台 Login Screen matching image_4592a791.png
 */
export function LoginPortalScreen({
  roleDefs,
  users,
  onLogin,
}: {
  roleDefs: RoleDefinition[];
  users: SystemUser[];
  onLogin: (role: RoleKey) => void;
}) {
  const [loginTab, setLoginTab] = useState<'account' | 'ca'>('account');
  const [selectedRole, setSelectedRole] = useState<RoleKey>('admin');
  const activeUser =
    users.find((u) => u.role === selectedRole && u.status === '启用') || users[0];
  const [username, setUsername] = useState(activeUser?.account || 'admin');
  const [password, setPassword] = useState('••••••••');

  const handleRoleChange = (role: RoleKey) => {
    setSelectedRole(role);
    const usr = users.find((u) => u.role === role);
    if (usr) setUsername(usr.account);
  };

  return (
    <div
      className="min-h-screen relative flex flex-col justify-between overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, #2b8be0 0%, #7ec2f4 45%, #d6ecfb 82%, #f4f9fe 100%)',
      }}
    >
      {/* Generated coastal ocean backdrop with graceful gradient fallback */}
      <img
        src="/src/assets/images/login_ocean_backdrop_1797489445519.jpg"
        alt="海滨礁石与晴空背景"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-left pointer-events-none select-none opacity-90"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(22,102,179,0.12) 0%, rgba(210,235,252,0.45) 55%, rgba(235,246,254,0.88) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex items-center justify-center lg:justify-end px-6 md:px-16 lg:pr-32 py-12">
        <div className="w-full max-w-[360px] space-y-5">
          {/* Brand Title matching image_4592a791.png */}
          <div className="flex items-center gap-2.5 justify-center lg:justify-start">
            <span className="text-[28px] font-extrabold italic tracking-tight text-[#0d62b2]">
              Epoint
            </span>
            <span className="text-[22px] font-medium text-[#1164b4] tracking-wide whitespace-nowrap">
              新点标证通管理平台
            </span>
          </div>

          {/* White Login Box */}
          <div className="bg-white shadow-xl rounded-[2px] overflow-hidden border border-[#d6e4f0]">
            {/* Tabs: 用户名登录 | CA登录 */}
            <div className="grid grid-cols-2 text-center text-xs font-medium">
              <button
                type="button"
                onClick={() => setLoginTab('account')}
                className={`py-2.5 transition-colors border-t-2 ${
                  loginTab === 'account'
                    ? 'bg-white text-[#333333] border-[#f26b3a]'
                    : 'bg-[#a6a6a6] text-white border-[#a6a6a6] hover:bg-[#969696]'
                }`}
              >
                用户名登录
              </button>
              <button
                type="button"
                onClick={() => setLoginTab('ca')}
                className={`py-2.5 transition-colors border-t-2 ${
                  loginTab === 'ca'
                    ? 'bg-white text-[#333333] border-[#f26b3a]'
                    : 'bg-[#a6a6a6] text-white border-[#a6a6a6] hover:bg-[#969696]'
                }`}
              >
                CA登录
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onLogin(selectedRole);
              }}
              className="p-6 space-y-3.5 text-xs"
            >
              {loginTab === 'account' ? (
                <>
                  <div className="flex items-center border border-[#d9d9d9] rounded-[2px] bg-white px-2.5 h-9 focus-within:border-[#2d8cf0]">
                    <User className="w-4 h-4 text-[#bfbfbf] mr-2 shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="请输入用户名"
                      aria-label="用户名"
                      className="w-full text-xs text-[#333333] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center border border-[#d9d9d9] rounded-[2px] bg-white px-2.5 h-9 focus-within:border-[#2d8cf0]">
                    <Lock className="w-4 h-4 text-[#bfbfbf] mr-2 shrink-0" aria-hidden="true" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码"
                      aria-label="密码"
                      className="w-full text-xs text-[#333333] focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <div className="p-3 bg-[#f7fafd] border border-[#d8e6f3] rounded-[2px] text-[#475569] space-y-1.5">
                  <div className="font-medium text-[#1164b4]">CA 数字证书 / 标证通扫码登录</div>
                  <p className="text-[11px] leading-relaxed">
                    已检测到本机数字证书驱动，请直接选择演示身份后点击登录按钮完成鉴权。
                  </p>
                </div>
              )}

              {/* Demo Role Quick Selector */}
              <div className="space-y-1 pt-0.5">
                <label
                  htmlFor="login-role-select"
                  className="block text-[11px] text-[#64748b]"
                >
                  演示角色身份（RBAC 权限联动）：
                </label>
                <select
                  id="login-role-select"
                  value={selectedRole}
                  onChange={(e) => handleRoleChange(e.target.value as RoleKey)}
                  className="w-full h-8 px-2 border border-[#d9d9d9] rounded-[2px] bg-[#f9fbfd] text-[#222222] text-xs"
                >
                  {roleDefs.map((rd) => {
                    const usr = users.find((u) => u.role === rd.key);
                    return (
                      <option key={rd.key} value={rd.key}>
                        {rd.name}（{usr?.name || rd.key}）
                      </option>
                    );
                  })}
                </select>
              </div>

              <button
                type="submit"
                className="w-full h-9 text-sm font-medium text-white rounded-[2px] transition-colors bg-[#f26b3a] hover:bg-[#e15928]"
              >
                登录
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Footer matching image_4592a791.png */}
      <footer className="relative z-10 pb-6 text-center text-xs text-[#1164b4]">
        技术支持：国泰新点软件股份有限公司
      </footer>
    </div>
  );
}

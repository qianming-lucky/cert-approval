import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Clock,
  Plus,
  RotateCcw,
  ScrollText,
  X,
} from 'lucide-react';
import type {
  AuditLogEntry,
  ConfigChangeRecord,
  ConfigVersionRecord,
  EmergencyChangeRecord,
  RoleDefinition,
  SystemUser,
} from '../../types/prototype';
import { PROJECT_OPTIONS } from '../../data/prototypeSeed';
import { nowTimestamp } from '../../utils/workflowEngine';
import {
  ConfirmModal,
  EpointSearchBar,
  PaginationBar,
  StatusTag,
} from '../common/SharedUI';

// =========================================================
// Page 23: 配置变更记录 (audit-changes)
// =========================================================
export function AuditChangesView({
  changeRecords,
  onOpenRequestDetail,
}: {
  changeRecords: ConfigChangeRecord[];
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return changeRecords.filter((c) => {
      if (statusFilter && c.releaseStatus !== statusFilter) return false;
      if (q) {
        const hit =
          c.configName.toLowerCase().includes(q) ||
          c.projectName.toLowerCase().includes(q) ||
          c.requestId.toLowerCase().includes(q) ||
          (c.oaRequestNo || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [changeRecords, keyword, statusFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#64748b]">
          全量追踪配置参数修改前值、修改后值、变更类型及发布状态
        </span>
        <div className="flex items-center gap-3" role="radiogroup" aria-label="变更发布状态筛选">
          {[
            { label: '全部', value: '' },
            { label: '未发布', value: '未发布' },
            { label: '已发布/已生效', value: '已发布/已生效' },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="audit-change-status"
                checked={statusFilter === opt.value}
                onChange={() => {
                  setStatusFilter(opt.value);
                  setPage(1);
                }}
                className="accent-[#2d8cf0]"
              />
              <span className={statusFilter === opt.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setStatusFilter('');
          setPage(1);
        }}
        primaryFields={
          <label className="inline-flex items-center gap-2">
            <span className="text-[#555555]">配置名称/项目/单号：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="输入配置名称 / 项目 / 申请单号"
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
                <th className="w-11 text-center">序</th>
                <th>配置名称</th>
                <th>所属项目</th>
                <th>变更类型</th>
                <th>变更前值</th>
                <th>变更后值</th>
                <th>发布状态</th>
                <th>变更人 / 时间</th>
                <th className="text-center">关联申请</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((c, idx) => (
                <tr
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={selectedId === c.id ? 'epoint-row-highlight' : ''}
                >
                  <td className="text-center font-mono-tabular text-[#64748b]">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="font-medium text-[#222222]">{c.configName}</td>
                  <td>{c.projectName}</td>
                  <td className="whitespace-nowrap">{c.changeType}</td>
                  <td className="text-[#64748b]">{c.beforeValue}</td>
                  <td className="font-semibold text-[#2d8cf0]">{c.afterValue}</td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={c.releaseStatus} />
                  </td>
                  <td className="whitespace-nowrap">
                    <div>{c.changer}</div>
                    <div className="text-[11px] font-mono-tabular text-[#64748b]">{c.changedAt}</div>
                  </td>
                  <td
                    className="text-center font-mono-tabular whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenRequestDetail(c.requestId)}
                      className="text-[#2d8cf0] hover:underline"
                    >
                      {c.requestId}
                    </button>
                  </td>
                </tr>
              ))}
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
    </div>
  );
}

// =========================================================
// Page 24: 配置版本管理 (audit-versions)
// =========================================================
export function AuditVersionsView({
  versions,
  roleDef,
  onInitiateRollback,
  onOpenRequestDetail,
}: {
  versions: ConfigVersionRecord[];
  roleDef: RoleDefinition;
  onInitiateRollback: (ver: ConfigVersionRecord) => void;
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [diffTarget, setDiffTarget] = useState<ConfigVersionRecord | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<ConfigVersionRecord | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return versions.filter((v) => {
      if (!q) return true;
      return (
        v.configName.toLowerCase().includes(q) ||
        v.projectName.toLowerCase().includes(q) ||
        v.version.toLowerCase().includes(q)
      );
    });
  }, [versions, keyword]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#64748b]">
          正式发布后自动生成配置版本快照；严禁直接覆盖回滚线上配置，发起版本恢复将生成新的审批申请单重新履行审批流程
        </span>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setPage(1);
        }}
        primaryFields={
          <label className="inline-flex items-center gap-2">
            <span className="text-[#555555]">配置名称/项目/版本号：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="输入配置名称 / 项目 / 版本号"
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
                <th className="w-11 text-center">序</th>
                <th>版本号</th>
                <th>配置名称 / 编码</th>
                <th>所属项目</th>
                <th>配置内容快照</th>
                <th>发布人 / 时间</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((v, idx) => (
                <tr
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={selectedId === v.id ? 'epoint-row-highlight' : ''}
                >
                  <td className="text-center font-mono-tabular text-[#64748b]">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="font-mono-tabular font-semibold text-[#2d8cf0] whitespace-nowrap">
                    {v.version}
                  </td>
                  <td>
                    <div className="font-medium text-[#222222]">{v.configName}</div>
                    <div className="text-[11px] font-mono-tabular text-[#64748b]">
                      {v.configCode}
                    </div>
                  </td>
                  <td>{v.projectName}</td>
                  <td>
                    <div>
                      <span className="text-[#64748b]">{v.beforeValue}</span> →{' '}
                      <strong className="text-[#222222]">{v.afterValue}</strong>
                    </div>
                    <div className="text-[11px] text-[#64748b]">{v.changeReason}</div>
                  </td>
                  <td className="whitespace-nowrap">
                    <div>{v.publisher}</div>
                    <div className="text-[11px] font-mono-tabular text-[#64748b]">
                      {v.publishedAt}
                    </div>
                  </td>
                  <td
                    className="text-center whitespace-nowrap space-x-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setDiffTarget(v)}
                      className="text-[#2d8cf0] hover:underline"
                    >
                      版本比对
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRequestDetail(v.requestId)}
                      className="text-[#475569] hover:underline"
                    >
                      溯源申请单
                    </button>
                    {roleDef.canApply && (
                      <button
                        type="button"
                        onClick={() => setRollbackTarget(v)}
                        className="inline-flex items-center gap-1 text-[#b45309] font-medium hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>发起历史版本恢复申请</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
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

      {diffTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <span className="font-medium text-sm">
                版本差异比对（{diffTarget.version}）
              </span>
              <button
                type="button"
                onClick={() => setDiffTarget(null)}
                aria-label="关闭比对弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="font-medium text-[#222222]">{diffTarget.configName}</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#fef2f2] border border-[#fecaca] rounded-[2px]">
                  <div className="text-[11px] text-[#c93632]">变更前历史值</div>
                  <div className="font-medium text-[#222222] mt-1">{diffTarget.beforeValue}</div>
                </div>
                <div className="p-3 bg-[#ecfdf5] border border-[#a7f3d0] rounded-[2px]">
                  <div className="text-[11px] text-[#15803d]">该版本生效值</div>
                  <div className="font-medium text-[#222222] mt-1">{diffTarget.afterValue}</div>
                </div>
              </div>
              <div className="text-[#475569]">变更说明：{diffTarget.changeReason}</div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(rollbackTarget)}
        title="发起历史版本恢复审批申请"
        message={`系统将为「${rollbackTarget?.configName}（版本 ${rollbackTarget?.version}）」创建一条「草稿」状态的配置恢复申请单，您确认后将跳转至编辑确认页面并按正常分级审批流程提交。`}
        confirmText="创建版本恢复申请草稿"
        onConfirm={() => {
          if (rollbackTarget) onInitiateRollback(rollbackTarget);
          setRollbackTarget(null);
        }}
        onCancel={() => setRollbackTarget(null)}
      />
    </div>
  );
}

// =========================================================
// Page 25: 操作日志 (audit-logs)
// =========================================================
export function AuditLogsView({ logs }: { logs: AuditLogEntry[] }) {
  const [keyword, setKeyword] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const modules = useMemo(
    () => Array.from(new Set(logs.map((l) => l.module))),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return logs.filter((l) => {
      if (moduleFilter && l.module !== moduleFilter) return false;
      if (q) {
        const hit =
          l.operator.toLowerCase().includes(q) ||
          l.actionContent.toLowerCase().includes(q) ||
          (l.relatedId || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [logs, keyword, moduleFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex items-center gap-2 text-xs">
        <ScrollText className="w-4 h-4 text-[#2d8cf0]" />
        <span className="font-semibold text-[#222222]">全链路操作审计日志</span>
        <span className="text-[#64748b]">
          自动记录OA需求登记、配置申请、开发配置自测、项目经理审核验证、商务审核、GM审核、BU总审核、正式发布、发布结果通知、紧急变更及权限修改操作
        </span>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setModuleFilter('');
          setPage(1);
        }}
        primaryFields={
          <>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555]">操作人/内容/单号：</span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="输入操作人 / 动作内容 / 关联单号"
                className="w-60 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555]">功能模块：</span>
              <select
                aria-label="功能模块筛选"
                value={moduleFilter}
                onChange={(e) => {
                  setModuleFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部模块</option>
                {modules.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      />

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-11 text-center">序</th>
                <th>操作时间</th>
                <th>操作人 / 角色</th>
                <th>所属模块</th>
                <th>操作内容详情</th>
                <th>执行结果</th>
                <th>操作IP</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((l, idx) => (
                <tr key={l.id}>
                  <td className="text-center font-mono-tabular text-[#64748b]">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="font-mono-tabular text-[#475569] whitespace-nowrap">
                    {l.operatedAt}
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="font-medium text-[#222222]">{l.operator}</span>
                    <span className="text-[#64748b]">（{l.operatorRole}）</span>
                  </td>
                  <td className="whitespace-nowrap">{l.module}</td>
                  <td className="text-[#334155]">{l.actionContent}</td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={l.result} />
                  </td>
                  <td className="font-mono-tabular text-[#64748b] whitespace-nowrap">
                    {l.ipAddress}
                  </td>
                </tr>
              ))}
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
    </div>
  );
}

// =========================================================
// Page 26: 紧急变更 (emergency-changes)
// =========================================================
export function EmergencyChangesView({
  records,
  roleDef,
  currentUser,
  onCreateEmergency,
  onEmergencyAction,
}: {
  records: EmergencyChangeRecord[];
  roleDef: RoleDefinition;
  currentUser: SystemUser;
  onCreateEmergency: (rec: EmergencyChangeRecord) => void;
  onEmergencyAction: (
    id: string,
    action: 'approve' | 'reject' | 'execute' | 'supplement' | 'bu_approve' | 'bu_reject',
    note: string
  ) => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [title, setTitle] = useState('');
  const [projectName, setProjectName] = useState(PROJECT_OPTIONS[0]);
  const [urgencyLevel, setUrgencyLevel] =
    useState<EmergencyChangeRecord['urgencyLevel']>('特急（阻断开标）');
  const [faultTicketNo, setFaultTicketNo] = useState('INC-20260412-01');
  const [preExecuted, setPreExecuted] = useState(false);
  const [preExecuteReason, setPreExecuteReason] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [reason, setReason] = useState('');
  const [changeContent, setChangeContent] = useState('');
  const [actualBeforeParams, setActualBeforeParams] = useState('');
  const [actualAfterParams, setActualAfterParams] = useState('');
  const [rollbackPlan, setRollbackPlan] = useState('紧急保障完成后按预案切回稳态参数');

  const [actionModal, setActionModal] = useState<{
    id: string;
    title: string;
    action: 'approve' | 'reject' | 'execute' | 'supplement' | 'bu_approve' | 'bu_reject';
  } | null>(null);

  const formatRemaining = (secs: number) => {
    if (secs <= 0) return '已归档';
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    return `剩余 ${hrs}小时${mins}分`;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !reason.trim() || !changeContent.trim()) return;
    const ts = nowTimestamp();
    const rec: EmergencyChangeRecord = {
      id: `EMG-${Date.now().toString().slice(-6)}`,
      title: title.trim(),
      projectName,
      reason: reason.trim(),
      urgencyLevel,
      faultTicketNo: faultTicketNo.trim() || undefined,
      impactScope: '线上核心交易或开标业务紧急保障',
      changeContent: changeContent.trim(),
      actualBeforeParams: actualBeforeParams.trim() || undefined,
      actualAfterParams: actualAfterParams.trim() || undefined,
      riskDescription: '紧急绿色通道处理，必须履行BU总补充审核及24小时内补齐故障工单与佐证材料',
      rollbackPlan,
      attachments: ['紧急故障现网截图.png'],
      applicant: currentUser.name,
      createdAt: ts,
      preExecuted,
      preExecuteReason: preExecuted ? preExecuteReason.trim() || reason.trim() : undefined,
      authInfo: preExecuted ? authInfo.trim() || '电话口头应急授权（待补书面留痕）' : undefined,
      approvalStatus: preExecuted ? '审批通过' : '待应急审批',
      execStatus: preExecuted ? '已执行' : '待执行',
      executedBy: preExecuted ? currentUser.name : undefined,
      executedAt: preExecuted ? ts : undefined,
      buReviewStatus: '待BU总补充审核',
      materialStatus: '待补齐',
      deadlineAt: '24小时内',
      remainingSeconds: 86400,
      highPriorityNotifiedAt: ts,
    };
    onCreateEmergency(rec);
    setShowCreate(false);
    setTitle('');
    setReason('');
    setChangeContent('');
    setActualBeforeParams('');
    setActualAfterParams('');
    setPreExecuted(false);
    setPreExecuteReason('');
    setAuthInfo('');
  };

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(roleDef.canApply || roleDef.key === 'admin' || roleDef.canDevConfig) && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="epoint-btn-danger"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>发起紧急变更</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#c93632]">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>紧急变更绿色通道（V1.1）：</span>
          </span>
          <span className="text-[#64748b]">
            支持紧急场景先执行后补审，系统自动发送高优OA提醒，<strong>必须完成「BU总补充审核」</strong>与 24 小时佐证材料补齐
          </span>
        </div>
      </div>

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-10 text-center">序</th>
                <th>紧急单号</th>
                <th>变更事项 / 先执行与授权信息</th>
                <th>紧急程度</th>
                <th>应急审批</th>
                <th>执行状态</th>
                <th>BU总补充审核（必经）</th>
                <th>24h材料补齐</th>
                <th className="w-[185px] min-w-[175px] text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec, idx) => (
                <tr
                  key={rec.id}
                  onClick={() => setSelectedId(rec.id)}
                  className={selectedId === rec.id ? 'epoint-row-highlight' : ''}
                >
                  <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                  <td className="font-mono-tabular font-semibold text-[#222222] whitespace-nowrap">
                    <div>{rec.id}</div>
                    {rec.highPriorityNotifiedAt && (
                      <div className="text-[10px] text-[#c93632] font-normal mt-0.5">
                        高优OA已提醒
                      </div>
                    )}
                  </td>
                  <td className="max-w-[300px]">
                    <div className="font-medium text-[#222222] flex flex-wrap items-center gap-1.5">
                      <span>{rec.title}</span>
                      {rec.preExecuted && (
                        <span className="px-1.5 py-0.5 text-[10.5px] bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] rounded-[2px]">
                          先执行后补审
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {rec.projectName}
                      {rec.faultTicketNo ? ` · 故障单：${rec.faultTicketNo}` : ''} · {rec.changeContent}
                    </div>
                    {rec.preExecuted && (
                      <div className="text-[11px] text-[#92400e] mt-0.5">
                        先执行原因：{rec.preExecuteReason || '-'} · 授权信息：{rec.authInfo || '-'}
                      </div>
                    )}
                    {(rec.actualBeforeParams || rec.actualAfterParams) && (
                      <div className="text-[11px] text-[#64748b] mt-0.5">
                        参数：{rec.actualBeforeParams || '-'} →{' '}
                        <span className="text-[#2d8cf0] font-medium">
                          {rec.actualAfterParams || '-'}
                        </span>
                      </div>
                    )}
                    {rec.rectificationNote && (
                      <div className="text-[11px] text-[#c93632] font-medium mt-0.5">
                        整改/回退要求：{rec.rectificationNote}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#fef2f2] text-[#c93632] border border-[#fecaca] font-medium">
                      {rec.urgencyLevel}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={rec.approvalStatus} />
                    {rec.approver && (
                      <div className="text-[11px] text-[#64748b] mt-0.5">
                        {rec.approver} · {rec.approvedAt}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={rec.execStatus} />
                    {rec.executedBy && (
                      <div className="text-[11px] text-[#64748b] mt-0.5">{rec.executedBy}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={rec.buReviewStatus} />
                    {rec.buReviewer && (
                      <div className="text-[11px] text-[#64748b] mt-0.5">
                        {rec.buReviewer} · {rec.buReviewedAt}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={rec.materialStatus} />
                    {rec.materialStatus === '待补齐' && (
                      <div className="text-[11px] font-mono-tabular text-[#b45309] mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatRemaining(rec.remainingSeconds)}</span>
                      </div>
                    )}
                  </td>
                  <td
                    className="text-center align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {rec.approvalStatus === '待应急审批' && roleDef.canApproveEmergency && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'approve' })
                          }
                          className="text-[#15803d] font-medium hover:underline"
                        >
                          应急通过
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'reject' })
                          }
                          className="text-[#c93632] hover:underline"
                        >
                          驳回
                        </button>
                      </>
                    )}
                    {rec.approvalStatus === '审批通过' &&
                      rec.execStatus === '待执行' &&
                      (roleDef.canDevConfig || roleDef.canFormalRelease) && (
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'execute' })
                          }
                          className="epoint-btn-primary"
                        >
                          立即执行
                        </button>
                      )}
                    {rec.buReviewStatus === '待BU总补充审核' && roleDef.canBuApprove && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'bu_approve' })
                          }
                          className="px-2 h-6 bg-[#15803d] text-white rounded-[2px] hover:bg-[#166534] text-[11px]"
                        >
                          BU总通过
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'bu_reject' })
                          }
                          className="px-2 h-6 bg-[#c93632] text-white rounded-[2px] hover:bg-[#b91c1c] text-[11px]"
                        >
                          BU总不通过
                        </button>
                      </>
                    )}
                    {rec.materialStatus === '待补齐' &&
                      (roleDef.canApply || roleDef.canDevConfig || roleDef.key === 'admin') && (
                        <button
                          type="button"
                          onClick={() =>
                            setActionModal({ id: rec.id, title: rec.title, action: 'supplement' })
                          }
                          className="px-2 h-6 bg-[#d97706] text-white rounded-[2px] hover:bg-[#b45309] text-[11px]"
                        >
                          24h补齐
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Emergency Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreate}
            className="bg-white w-full max-w-lg border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs"
          >
            <div className="px-4 py-2.5 bg-[#c93632] text-white flex items-center justify-between">
              <span className="font-medium text-sm">发起紧急配置变更</span>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="关闭紧急变更弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <label className="font-medium">紧急变更标题 *</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例：南京平台开标解密通道突发异常应急切换"
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">所属项目</label>
                  <select
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                  >
                    {PROJECT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium">紧急程度</label>
                  <select
                    value={urgencyLevel}
                    onChange={(e) =>
                      setUrgencyLevel(
                        e.target.value as EmergencyChangeRecord['urgencyLevel']
                      )
                    }
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                  >
                    <option value="特急（阻断开标）">特急（阻断开标）</option>
                    <option value="高优（业务异常）">高优（业务异常）</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-medium">紧急原因 *</label>
                <textarea
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">关联故障/值班工单号</label>
                  <input
                    type="text"
                    value={faultTicketNo}
                    onChange={(e) => setFaultTicketNo(e.target.value)}
                    placeholder="例：INC-20260412-01"
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">变更配置内容 *</label>
                  <input
                    required
                    type="text"
                    value={changeContent}
                    onChange={(e) => setChangeContent(e.target.value)}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">变更前参数值（可事后补齐）</label>
                  <input
                    type="text"
                    value={actualBeforeParams}
                    onChange={(e) => setActualBeforeParams(e.target.value)}
                    placeholder="例：网关节点A（常规模式）"
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">变更后参数值（可事后补齐）</label>
                  <input
                    type="text"
                    value={actualAfterParams}
                    onChange={(e) => setActualAfterParams(e.target.value)}
                    placeholder="例：双活灾备通道B（应急切换）"
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
              </div>
              <div className="p-2.5 bg-[#fffbeb] border border-[#fde68a] space-y-2">
                <label className="inline-flex items-center gap-2 font-medium text-[#92400e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preExecuted}
                    onChange={(e) => setPreExecuted(e.target.checked)}
                    className="accent-[#d97706]"
                  />
                  <span>特急场景已先行执行（提交后自动推送高优OA提醒，并进入BU总补充审核）</span>
                </label>
                {preExecuted && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={preExecuteReason}
                      onChange={(e) => setPreExecuteReason(e.target.value)}
                      placeholder="先执行原因（如阻断开标）"
                      className="w-full h-7 px-2 border border-[#cfd8e3] bg-white rounded-[2px]"
                    />
                    <input
                      type="text"
                      value={authInfo}
                      onChange={(e) => setAuthInfo(e.target.value)}
                      placeholder="紧急授权信息（如电话授权人及时间）"
                      className="w-full h-7 px-2 border border-[#cfd8e3] bg-white rounded-[2px]"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <label className="font-medium">回退预案</label>
                <input
                  type="text"
                  value={rollbackPlan}
                  onChange={(e) => setRollbackPlan(e.target.value)}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="epoint-btn-default"
              >
                取消
              </button>
              <button
                type="submit"
                className="epoint-btn-danger"
              >
                提交并发送高优OA提醒
              </button>
            </div>
          </form>
        </div>
      )}

      {actionModal && (
        <ConfirmModal
          open={Boolean(actionModal)}
          title={
            actionModal.action === 'approve'
              ? '应急审批通过'
              : actionModal.action === 'reject'
                ? '驳回紧急变更'
                : actionModal.action === 'execute'
                  ? '确认立即执行紧急变更'
                  : actionModal.action === 'bu_approve'
                    ? 'BU总补充审核通过'
                    : actionModal.action === 'bu_reject'
                      ? 'BU总补充审核不通过（记录整改/回退要求）'
                      : '24小时内补齐紧急变更材料'
          }
          message={`紧急单：${actionModal.id} - ${actionModal.title}`}
          confirmText="确认执行"
          confirmTone={
            actionModal.action === 'reject' || actionModal.action === 'bu_reject'
              ? 'danger'
              : 'success'
          }
          requireInput
          inputLabel={actionModal.action === 'bu_reject' ? '整改 / 回退意见（必填）' : '处理/补齐说明'}
          initialInput={
            actionModal.action === 'approve'
              ? '情况紧急，同意绿色通道立即执行，请于24小时内补齐完整材料并提交BU总补充审核。'
              : actionModal.action === 'execute'
                ? '已紧急执行并监控业务恢复正常，待BU总补充审核。'
                : actionModal.action === 'bu_approve'
                  ? '已核查先执行授权及实际变更参数，BU总补充审核通过。'
                  : actionModal.action === 'bu_reject'
                    ? '补充佐证不足，请于24小时内完成回退评估并提交整改复盘。'
                    : actionModal.action === 'supplement'
                      ? '已补齐故障工单、执行前后参数快照及验证截图并归档。'
                      : ''
          }
          onConfirm={(note) => {
            onEmergencyAction(actionModal.id, actionModal.action, note);
            setActionModal(null);
          }}
          onCancel={() => setActionModal(null)}
        />
      )}
    </div>
  );
}


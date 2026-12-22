import React from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  FileText,
  ListChecks,
  Rocket,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type {
  ApprovalRequest,
  AuditLogEntry,
  ExecutionTask,
  OaDemandRecord,
  PageKey,
  ReleaseRecord,
  RequestStatus,
  RiskLevel,
  RoleDefinition,
} from '../../types/prototype';
import { TREND_SIX_MONTHS } from '../../data/prototypeSeed';
import { EpointSectionHeader, RiskTag, StatusTag } from '../common/SharedUI';

export function DashboardView({
  roleDef,
  requests,
  execTasks,
  releaseRecords,
  auditLogs,
  oaDemands = [],
  onNavigate,
  onOpenRequestDetail,
  onOpenOaModal,
}: {
  roleDef: RoleDefinition;
  requests: ApprovalRequest[];
  execTasks: ExecutionTask[];
  releaseRecords: ReleaseRecord[];
  auditLogs: AuditLogEntry[];
  oaDemands?: OaDemandRecord[];
  onNavigate: (page: PageKey, presetFilter?: RequestStatus) => void;
  onOpenRequestDetail: (reqId: string) => void;
  onOpenOaModal?: () => void;
}) {
  const oaPendingCount = oaDemands.filter((d) => d.status === '待产品发起申请').length;
  const devConfigSelfTestCount = execTasks.filter(
    (t) => t.devStatus === '开发配置自测中' || t.devStatus === '自测不通过'
  ).length;
  const pmVerifyCount = execTasks.filter(
    (t) => t.devStatus === '自测通过' && t.pmVerify.status === '待验证'
  ).length;
  const commercialReviewCount = releaseRecords.filter(
    (r) => r.status === '待商务审核'
  ).length;
  const gmApprovalCount = releaseRecords.filter(
    (r) => r.status === '待GM审核'
  ).length;
  const buApprovalCount = releaseRecords.filter(
    (r) => r.status === '待BU总审核'
  ).length;
  const formalReleaseCount = releaseRecords.filter(
    (r) => r.status === '待正式发布' || r.status === '发布失败'
  ).length;

  const myRoleTodos = requests.filter((r) => {
    if (roleDef.key === 'admin') {
      return (
        r.status === '待项目经理验证' ||
        r.status === '待商务审核' ||
        r.status === '待GM审核' ||
        r.status === '待BU总审核' ||
        r.status === '待正式发布'
      );
    }
    if (
      roleDef.canDevConfig &&
      (r.status === '开发配置自测中' ||
        r.status === '待正式发布' ||
        r.status === '发布失败')
    )
      return true;
    if (roleDef.canPmVerify && r.status === '待项目经理验证') return true;
    if (roleDef.canCommercialReview && r.status === '待商务审核') return true;
    if (roleDef.canGmApprove && r.status === '待GM审核') return true;
    if (roleDef.canBuApprove && r.status === '待BU总审核') return true;
    return false;
  });

  const kpis: Array<{
    label: string;
    value: number;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
    targetPage: PageKey;
    presetStatus?: RequestStatus;
    openOa?: boolean;
    tone: string;
  }> = [
    {
      label: 'OA待申请需求',
      value: oaPendingCount,
      hint: 'PM在OA登记待申请',
      icon: ClipboardList,
      targetPage: 'new-request',
      openOa: true,
      tone: 'text-[#2d8cf0] bg-[#eff6ff]',
    },
    {
      label: '开发配置自测中',
      value: devConfigSelfTestCount,
      hint: '配置与自测合并节点',
      icon: Wrench,
      targetPage: 'dev-config',
      tone: 'text-[#b45309] bg-[#fffbeb]',
    },
    {
      label: '待项目经理验证',
      value: pmVerifyCount,
      hint: '独立核验测试环境',
      icon: ListChecks,
      targetPage: 'pm-verify',
      tone: 'text-[#0f766e] bg-[#f0fdfa]',
    },
    {
      label: '待商务审核',
      value: commercialReviewCount,
      hint: '涉价格/商务条件触发',
      icon: Briefcase,
      targetPage: 'commercial-review',
      tone: 'text-[#c2410c] bg-[#fff7ed]',
    },
    {
      label: '待GM审核',
      value: gmApprovalCount,
      hint: '通过后须转BU总',
      icon: ShieldCheck,
      targetPage: 'gm-approval',
      tone: 'text-[#1d4ed8] bg-[#eff6ff]',
    },
    {
      label: '待BU总审核',
      value: buApprovalCount,
      hint: '固定必经 · 不可跳过',
      icon: FileCheck2,
      targetPage: 'bu-approval',
      tone: 'text-[#7c3aed] bg-[#f5f3ff]',
    },
    {
      label: '待正式发布',
      value: formalReleaseCount,
      hint: 'BU总已审 · 待发版',
      icon: Rocket,
      targetPage: 'formal-release',
      tone: 'text-[#0369a1] bg-[#f0f9ff]',
    },
    {
      label: '已发布/已生效',
      value: requests.filter((r) => r.status === '已发布/已生效').length,
      hint: '生产正式生效并通知',
      icon: CheckCircle2,
      targetPage: 'requests',
      presetStatus: '已发布/已生效',
      tone: 'text-[#15803d] bg-[#ecfdf5]',
    },
  ];

  const riskCounts: Record<RiskLevel, number> = {
    三级: requests.filter((r) => r.highestRiskLevel === '三级').length,
    二级: requests.filter((r) => r.highestRiskLevel === '二级').length,
    一级: requests.filter((r) => r.highestRiskLevel === '一级').length,
  };
  const totalRisk = Math.max(1, riskCounts['一级'] + riskCounts['二级'] + riskCounts['三级']);

  const maxTrendVal = Math.max(
    ...TREND_SIX_MONTHS.flatMap((d) => [d.applied, d.approved, d.released]),
    10
  );

  const resolveTodoTargetPage = (req: ApprovalRequest): PageKey => {
    if (req.status === '开发配置自测中') return 'dev-config';
    if (req.status === '待项目经理验证') return 'pm-verify';
    if (req.status === '待商务审核') return 'commercial-review';
    if (req.status === '待GM审核') return 'gm-approval';
    if (req.status === '待BU总审核') return 'bu-approval';
    if (req.status === '待正式发布' || req.status === '发布失败') return 'formal-release';
    return 'requests';
  };

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#dce4ec] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-[#222222]">配置审批与运营工作台</h1>
          <p className="text-xs text-[#64748b] mt-0.5">
            当前视图角色：<span className="font-medium text-[#222222]">{roleDef.name}</span> ·{' '}
            {roleDef.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {roleDef.allowedPages.includes('new-request') && (
            <button
              type="button"
              onClick={() => onNavigate('new-request')}
              className="epoint-btn-primary"
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新建配置申请</span>
            </button>
          )}
          {onOpenOaModal && (
            <button
              type="button"
              onClick={onOpenOaModal}
              className="epoint-btn-default"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#2d8cf0]" aria-hidden="true" />
              <span>{roleDef.canOaRegister ? '模拟OA需求登记' : '查看OA待办通知'}</span>
            </button>
          )}
          {roleDef.allowedPages.includes('emergency-changes') && (
            <button
              type="button"
              onClick={() => onNavigate('emergency-changes')}
              className="epoint-btn-danger"
            >
              <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>紧急变更通道</span>
            </button>
          )}
        </div>
      </div>

      {/* 9阶段流程关键节点 KPI 看板 */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const canAccess = kpi.openOa
            ? Boolean(onOpenOaModal) || roleDef.allowedPages.includes(kpi.targetPage)
            : roleDef.allowedPages.includes(kpi.targetPage);
          return (
            <button
              key={kpi.label}
              type="button"
              disabled={!canAccess}
              onClick={() => {
                if (!canAccess) return;
                if (kpi.openOa && onOpenOaModal) {
                  onOpenOaModal();
                } else {
                  onNavigate(kpi.targetPage, kpi.presetStatus);
                }
              }}
              className={`bg-white border border-[#dce4ec] p-2.5 text-left transition-colors ${
                canAccess
                  ? 'hover:border-[#2d8cf0] hover:bg-[#f8fafd] cursor-pointer'
                  : 'opacity-75 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11.5px] text-[#64748b] truncate">{kpi.label}</span>
                <span className={`p-1 rounded-[2px] ${kpi.tone}`}>
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-1.5 text-xl font-bold text-[#222222] font-mono-tabular">
                {kpi.value}
              </div>
              <div className="mt-1 text-[10.5px] text-[#64748b] flex items-center justify-between gap-1">
                <span className="truncate">{kpi.hint}</span>
                {canAccess && <ArrowRight className="w-3 h-3 text-[#2d8cf0] shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-7 bg-white border border-[#dce4ec] p-3.5 flex flex-col">
          <EpointSectionHeader
            index="01"
            title={`当前角色待办任务 (${myRoleTodos.length})`}
            rightExtra={
              <button
                type="button"
                onClick={() => onNavigate('requests')}
                className="text-xs text-[#2d8cf0] hover:underline whitespace-nowrap"
              >
                全部配置申请 →
              </button>
            }
          />

          <div className="overflow-x-auto border border-[#dce4ec]">
            {myRoleTodos.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#64748b]">
                当前角色暂无待办单据，可通过右上角「演示角色」切换体验各环节闭环处理。
              </div>
            ) : (
              <table className="epoint-table">
                <thead>
                  <tr>
                    <th className="w-10 text-center">序</th>
                    <th>申请编号</th>
                    <th>申请标题 / 所属平台</th>
                    <th>风险等级</th>
                    <th>当前流程阶段</th>
                    <th className="text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {myRoleTodos.slice(0, 6).map((req, idx) => {
                    const targetPg = resolveTodoTargetPage(req);
                    return (
                      <tr key={req.id}>
                        <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                        <td className="font-mono-tabular text-[#222222] whitespace-nowrap">
                          {req.id}
                        </td>
                        <td>
                          <div className="font-medium text-[#222222] line-clamp-1">{req.title}</div>
                          <div className="text-[11px] text-[#64748b] mt-0.5">
                            {req.projectName} · 工作流：{req.workflowTemplateName}
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <RiskTag level={req.highestRiskLevel} />
                        </td>
                        <td className="whitespace-nowrap">
                          <StatusTag status={req.status} />
                          <div className="text-[11px] text-[#64748b] mt-0.5">
                            {req.currentNodeName}
                          </div>
                        </td>
                        <td className="text-center whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => onOpenRequestDetail(req.id)}
                            className="text-[#475569] hover:text-[#222222] hover:underline"
                          >
                            查看
                          </button>
                          {roleDef.allowedPages.includes(targetPg) && (
                            <button
                              type="button"
                              onClick={() => onNavigate(targetPg)}
                              className="epoint-btn-primary"
                            >
                              前往处理
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="xl:col-span-5 space-y-3">
          <div className="bg-white border border-[#dce4ec] p-3.5">
            <EpointSectionHeader
              index="02"
              title="近6个月配置变更趋势"
              rightExtra={
                <div className="flex items-center gap-3 text-[11px] text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[1px] bg-[#2d8cf0] inline-block" />
                    申请量
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[1px] bg-[#38bdf8] inline-block" />
                    验证通过
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[1px] bg-[#15803d] inline-block" />
                    正式发布
                  </span>
                </div>
              }
            />

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 460 170"
                className="w-full h-44"
                role="img"
                aria-label="近6个月配置申请与发布趋势图"
              >
                {[0, 10, 20, 30].map((tick) => {
                  const y = 135 - (tick / Math.max(maxTrendVal, 32)) * 110;
                  return (
                    <g key={tick}>
                      <line x1="34" y1={y} x2="445" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                      <text x="8" y={y + 3} fontSize="10" fill="#64748b">
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {TREND_SIX_MONTHS.map((d, idx) => {
                  const groupX = 48 + idx * 66;
                  const scale = 110 / Math.max(maxTrendVal, 32);
                  const h1 = d.applied * scale;
                  const h2 = d.approved * scale;
                  const h3 = d.released * scale;
                  return (
                    <g key={d.month}>
                      <rect x={groupX} y={135 - h1} width="12" height={h1} rx="1" fill="#2d8cf0" />
                      <rect x={groupX + 14} y={135 - h2} width="12" height={h2} rx="1" fill="#38bdf8" />
                      <rect x={groupX + 28} y={135 - h3} width="12" height={h3} rx="1" fill="#15803d" />
                      <text x={groupX + 2} y="154" fontSize="10" fill="#475569">
                        {d.month.slice(2)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="bg-white border border-[#dce4ec] p-3.5 space-y-2.5">
            <EpointSectionHeader
              index="03"
              title="配置风险等级分布"
              rightExtra={
                <span className="text-xs text-[#64748b] tabular-nums flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-[#2d8cf0]" aria-hidden="true" />
                  共 {requests.length} 单
                </span>
              }
            />

            {(['三级', '二级', '一级'] as RiskLevel[]).map((lvl) => {
              const cnt = riskCounts[lvl];
              const pct = Math.round((cnt / totalRisk) * 100);
              const barColor =
                lvl === '三级' ? 'bg-[#e04844]' : lvl === '二级' ? 'bg-[#d97706]' : 'bg-[#2d8cf0]';
              return (
                <div key={lvl} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <RiskTag level={lvl} />
                    <span className="font-mono-tabular text-[#334155]">
                      {cnt} 单 ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#f1f5f9] overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#dce4ec] p-3.5">
        <EpointSectionHeader
          index="04"
          title="最近全链路流转与发布动态"
          rightExtra={
            roleDef.allowedPages.includes('audit-logs') ? (
              <button
                type="button"
                onClick={() => onNavigate('audit-logs')}
                className="text-xs text-[#2d8cf0] hover:underline"
              >
                查看完整操作日志 →
              </button>
            ) : undefined
          }
        />
        <div className="divide-y divide-[#e6ecf2] border border-[#dce4ec]">
          {auditLogs.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#edf5ff]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <StatusTag status={log.result} />
                <span className="font-medium text-[#222222] whitespace-nowrap">{log.module}</span>
                <span className="text-[#334155] truncate">{log.actionContent}</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#64748b] shrink-0 font-mono-tabular">
                <span>
                  {log.operator}（{log.operatorRole}）
                </span>
                <span>{log.operatedAt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

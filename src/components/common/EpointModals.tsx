import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  GitBranch,
  Play,
  Plus,
  RotateCcw,
  Send,
  User,
  X,
} from 'lucide-react';
import type {
  ApprovalRequest,
  AuditLogEntry,
  OaDemandRecord,
  PageKey,
  RequestAttachmentItem,
  RoleDefinition,
  RoleKey,
  SystemNotification,
  SystemUser,
} from '../../types/prototype';
import { EpointSectionHeader, RiskTag, StatusTag } from './SharedUI';

/**
 * 9-stage Epoint Flowchart Modal (`查看流程`)
 */
export function EpointFlowModal({
  open,
  request,
  onClose,
}: {
  open: boolean;
  request: ApprovalRequest;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'diagram' | 'process' | 'steps'>('diagram');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  type DiagramNode = {
    id: string;
    label: string;
    state: 'completed' | 'current' | 'pending' | 'rejected' | 'skipped';
    assignee: string;
    roleLabel: string;
    time: string;
    note: string;
    x: number;
    y: number;
  };

  const timeline = request.stageTimeline || [];
  const startX = 72;
  const stepGap = 122;

  const nodes: DiagramNode[] = timeline.map((ev, idx) => ({
    id: ev.stageKey,
    label: ev.stageName,
    state:
      ev.status === 'completed'
        ? 'completed'
        : ev.status === 'current'
          ? 'current'
          : ev.status === 'rejected' || ev.status === 'failed'
            ? 'rejected'
            : ev.status === 'skipped'
              ? 'skipped'
              : 'pending',
    assignee: ev.assigneeName,
    roleLabel: ev.roleLabel,
    time: ev.handledAt || '',
    note:
      ev.status === 'skipped'
        ? `按流程配置跳过：${ev.skipReason || '当前变更无需此环节'}`
        : ev.comment || (ev.status === 'current' ? '[当前待办环节]' : '[未开始]'),
    x: startX + idx * stepGap,
    y: idx % 2 === 0 ? 140 : 185,
  }));

  const svgWidth = Math.max(1180, startX + nodes.length * stepGap + 60);

  const nodeColor = (state: DiagramNode['state']) => {
    if (state === 'completed') return { bg: '#67c23a', border: '#4cae4c' };
    if (state === 'current') return { bg: '#2d8cf0', border: '#1d6fd6' };
    if (state === 'rejected') return { bg: '#e04844', border: '#c93632' };
    if (state === 'skipped') return { bg: '#cbd5e1', border: '#94a3b8' };
    return { bg: '#a6a6a6', border: '#8c8c8c' };
  };

  const stepDescriptions = [
    { step: '1. OA需求登记', desc: '项目经理/交付人员在OA系统登记配置需求，生成 OA-REQ-* 单号；OA需求登记不等同于配置审批。' },
    { step: '2. 配置申请', desc: '产品经理关联OA需求单号，填写结构化配置申请表并上传《项目接入信息确认表V4.3》等佐证附件（仅供查看，不自动解析）。' },
    { step: '3. 开发配置自测', desc: '合并原开发配置与开发自测节点：由配置开发人员在测试环境执行参数调整，并一并提交自测结果、说明及证明材料。' },
    { step: '4. 项目经理审核验证', desc: '由项目经理独立完成，核对测试环境实际配置结果；验证不通过时退回配置开发人员重新修改自测。' },
    { step: '5. 商务审核（条件触发）', desc: '仅涉及价格、收费标准及其他商务约定时触发；不涉及时自动跳过并记录跳过原因。' },
    { step: '6. GM审核（条件触发）', desc: '根据配置类别、影响范围及风险程度决定是否由分公司GM审核；通过后须继续进入BU总审核，不代表已生效。' },
    { step: '7. BU总审核（固定必经）', desc: '所有配置变更的固定必经节点，不允许跳过，也不能由GM审核替代；未通过严禁进入正式发布。' },
    { step: '8. 正式发布', desc: '全部必需审批（含BU总审核）通过后由配置开发人员执行生产发布；失败时保持未生效且不发成功通知。' },
    { step: '9. 发布结果通知', desc: '仅在正式环境发布成功后，系统通过OA通知项目经理、产品经理与客服人员，并同步更新客服速查表。' },
  ];

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/50 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="查看流程"
    >
      <div className="bg-white w-full max-w-6xl h-[82vh] border border-[#1d7ad4] rounded-[2px] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-2 bg-[#0b7ad1] text-white flex items-center justify-between shrink-0">
          <span className="text-sm font-medium">
            查看流程 · {request.id}（{request.oaRequestNo ? `OA需求：${request.oaRequestNo}` : '免OA需求单'} · 流程：{request.workflowTemplateName}）
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭查看流程"
            className="p-0.5 text-white/85 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 pt-2 bg-[#f5f8fc] border-b border-[#d4e0ec] flex items-end gap-1 shrink-0 text-xs">
          {[
            { key: 'diagram', label: '流程图（9阶段）' },
            { key: 'process', label: '办理过程' },
            { key: 'steps', label: '步骤说明' },
          ].map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key as typeof activeTab)}
                className={`px-4 py-1.5 rounded-t-[2px] border border-b-0 transition-colors ${
                  active
                    ? 'bg-white border-[#d4e0ec] text-[#f26b3a] font-semibold -mb-[1px] pb-[7px]'
                    : 'bg-[#eef3f8] border-transparent text-[#475569] hover:text-[#222222]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-auto p-4 bg-white">
          {activeTab === 'diagram' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#444444] pb-3 border-b border-[#eef2f6]">
                <span className="font-medium text-[#64748b]">图例说明</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-[2px] bg-[#a6a6a6] text-white inline-flex items-center justify-center">
                    <User className="w-3 h-3" />
                  </span>
                  <span>未开始的步骤</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-[2px] bg-[#2d8cf0] text-white inline-flex items-center justify-center">
                    <User className="w-3 h-3" />
                  </span>
                  <span>待办理的步骤</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-[2px] bg-[#67c23a] text-white inline-flex items-center justify-center">
                    <User className="w-3 h-3" />
                  </span>
                  <span>已完成的步骤</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-[2px] bg-[#cbd5e1] border border-[#94a3b8] text-[#475569] inline-flex items-center justify-center text-[9px] font-bold">
                    跳
                  </span>
                  <span>按规则跳过</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-[2px] bg-[#e04844] text-white inline-flex items-center justify-center">
                    <User className="w-3 h-3" />
                  </span>
                  <span>驳回/失败步骤</span>
                </span>
              </div>

              <div className="overflow-x-auto border border-[#eef2f6] bg-[#fcfdff] p-3">
                <svg
                  width={svgWidth}
                  height={320}
                  viewBox={`0 0 ${svgWidth} 320`}
                  role="img"
                  aria-label="9阶段配置审批与正式发布流程图"
                >
                  <defs>
                    <marker
                      id="arrow-gray"
                      markerWidth="8"
                      markerHeight="8"
                      refX="7"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#7c8794" />
                    </marker>
                    <marker
                      id="arrow-red"
                      markerWidth="8"
                      markerHeight="8"
                      refX="7"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#ef1c1c" />
                    </marker>
                  </defs>

                  {nodes.slice(0, -1).map((n, i) => {
                    const next = nodes[i + 1];
                    const traversed =
                      (n.state === 'completed' || n.state === 'skipped') &&
                      (next.state === 'completed' ||
                        next.state === 'current' ||
                        next.state === 'rejected' ||
                        next.state === 'skipped');
                    return (
                      <line
                        key={`${n.id}-${next.id}`}
                        x1={n.x + 18}
                        y1={n.y}
                        x2={next.x - 20}
                        y2={next.y}
                        stroke={traversed ? '#ef1c1c' : '#8a94a0'}
                        strokeDasharray={
                          n.state === 'skipped' || next.state === 'skipped' ? '4 3' : undefined
                        }
                        strokeWidth={traversed ? 1.8 : 1.2}
                        markerEnd={traversed ? 'url(#arrow-red)' : 'url(#arrow-gray)'}
                      />
                    );
                  })}

                  {nodes.map((n) => {
                    const c = nodeColor(n.state);
                    return (
                      <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
                        <rect
                          x={-16}
                          y={-16}
                          width={32}
                          height={32}
                          rx={3}
                          fill={c.bg}
                          stroke={c.border}
                          strokeDasharray={n.state === 'skipped' ? '3 2' : undefined}
                          strokeWidth={1.5}
                        />
                        {n.state === 'skipped' ? (
                          <text
                            x={0}
                            y={4}
                            textAnchor="middle"
                            fontSize="10"
                            fill="#334155"
                            fontWeight={700}
                          >
                            跳过
                          </text>
                        ) : (
                          <>
                            <circle cx={0} cy={-4} r={4.5} fill="#ffffff" />
                            <path d="M-8,10 C-8,4 8,4 8,10 Z" fill="#ffffff" />
                          </>
                        )}
                        <text
                          x={0}
                          y={32}
                          textAnchor="middle"
                          fontSize="11"
                          fill={n.state === 'skipped' ? '#64748b' : '#222222'}
                          fontWeight={n.state === 'current' ? 700 : 500}
                        >
                          {n.label}
                        </text>
                        {n.state === 'current' && (
                          <text x={0} y={47} textAnchor="middle" fontSize="10" fill="#2d8cf0">
                            （当前待办）
                          </text>
                        )}
                        {n.state === 'skipped' && (
                          <text x={0} y={47} textAnchor="middle" fontSize="9.5" fill="#94a3b8">
                            （规则跳过）
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {activeTab === 'process' && (
            <div className="overflow-x-auto border border-[#dce4ec]">
              <table className="epoint-table">
                <thead>
                  <tr>
                    <th className="w-12 text-center">序</th>
                    <th>流程阶段</th>
                    <th>角色归属</th>
                    <th>办理人 / 说明</th>
                    <th>状态</th>
                    <th>处理时间</th>
                    <th>过程说明 / 跳过依据</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes.map((n, idx) => (
                    <tr
                      key={n.id}
                      className={n.state === 'current' ? 'epoint-row-highlight' : ''}
                    >
                      <td className="text-center font-mono-tabular">{idx + 1}</td>
                      <td className="font-medium">{n.label}</td>
                      <td>{n.roleLabel}</td>
                      <td>{n.assignee}</td>
                      <td>
                        {n.state === 'completed'
                          ? '已完成'
                          : n.state === 'rejected'
                            ? '驳回/失败'
                            : n.state === 'current'
                              ? '当前待办'
                              : n.state === 'skipped'
                                ? '已跳过（无真实审批）'
                                : '未开始'}
                      </td>
                      <td className="font-mono-tabular">{n.time || '—'}</td>
                      <td className="text-[#475569]">{n.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'steps' && (
            <div className="overflow-x-auto border border-[#dce4ec]">
              <table className="epoint-table">
                <thead>
                  <tr>
                    <th className="w-56">阶段名称</th>
                    <th>阶段职责与闭环规则</th>
                  </tr>
                </thead>
                <tbody>
                  {stepDescriptions.map((sd) => (
                    <tr key={sd.step}>
                      <td className="font-medium text-[#222222]">{sd.step}</td>
                      <td className="text-[#475569]">{sd.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Epoint Full-Width Detail Modal (`查看信息`) with ordinary attachment preview
 */
export function EpointRequestDetailModal({
  open,
  request,
  auditLogs,
  roleDef,
  onClose,
  onEdit,
  onWithdraw,
  onNavigateStagePage,
  onDownloadSummary,
}: {
  open: boolean;
  request: ApprovalRequest | null;
  auditLogs: AuditLogEntry[];
  roleDef: RoleDefinition;
  onClose: () => void;
  onEdit?: (req: ApprovalRequest) => void;
  onWithdraw?: (reqId: string) => void;
  onNavigateStagePage?: (page: PageKey) => void;
  onDownloadSummary?: (req: ApprovalRequest) => void;
}) {
  const [showFlowModal, setShowFlowModal] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [riskFlagged, setRiskFlagged] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<RequestAttachmentItem | null>(null);

  useEffect(() => {
    if (!open || showFlowModal || previewAttachment) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, showFlowModal, previewAttachment, onClose]);

  if (!open || !request) return null;

  const stageShortcut: { page: PageKey; label: string } | null =
    request.status === '开发配置自测中' && roleDef.canDevConfig
      ? { page: 'dev-config', label: '前往开发配置自测' }
      : request.status === '待项目经理验证' && roleDef.canPmVerify
        ? { page: 'pm-verify', label: '前往项目经理审核验证' }
        : request.status === '待商务审核' && roleDef.canCommercialReview
          ? { page: 'commercial-review', label: '前往商务审核' }
          : request.status === '待GM审核' && roleDef.canGmApprove
            ? { page: 'gm-approval', label: '前往GM审核' }
            : request.status === '待BU总审核' && roleDef.canBuApprove
              ? { page: 'bu-approval', label: '前往BU总审核' }
              : (request.status === '待正式发布' || request.status === '发布失败') &&
                  roleDef.canFormalRelease
                ? { page: 'formal-release', label: '前往正式发布' }
                : null;

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const relatedLogs = auditLogs.filter(
    (l) => l.relatedId === request.id || l.actionContent.includes(request.id)
  );

  return (
    <>
      <div
        className="fixed inset-0 z-[55] bg-black/45 flex items-center justify-center p-2 md:p-4"
        role="dialog"
        aria-modal="true"
        aria-label="查看信息"
      >
        <div className="bg-white w-full h-full max-w-[1380px] border border-[#1d7ad4] rounded-[2px] shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-2 bg-[#0b7ad1] text-white flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">
              查看信息 · {request.id}（{request.oaRequestNo ? `OA需求：${request.oaRequestNo}` : '免OA需求单'} · {request.title}）
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭查看信息"
              className="p-0.5 text-white/85 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-2 bg-white border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {stageShortcut && onNavigateStagePage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateStagePage(stageShortcut.page);
                  }}
                  className="epoint-btn-primary"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{stageShortcut.label}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowFlowModal(true)}
                className="epoint-btn-primary"
              >
                <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                <span>查看流程</span>
              </button>

              {roleDef.canApply &&
                onEdit &&
                (request.status === '待提交' || request.status === '已驳回') && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(request);
                    }}
                    className="epoint-btn-primary"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>编辑并提交</span>
                  </button>
                )}

              {roleDef.canApply && onWithdraw && request.status === '开发配置自测中' && (
                <button
                  type="button"
                  onClick={() => {
                    onWithdraw(request.id);
                    onClose();
                  }}
                  className="epoint-btn-danger"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>撤回申请</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRiskFlagged((v) => !v)}
                className={riskFlagged ? 'epoint-btn-danger' : 'epoint-btn-primary'}
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{riskFlagged ? '已标记异常关注' : '异常标记'}</span>
              </button>
              {onDownloadSummary && (
                <button
                  type="button"
                  onClick={() => onDownloadSummary(request)}
                  className="epoint-btn-primary"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>下载配置申请单</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 md:px-14 py-5 space-y-6 bg-white text-xs">
            <section>
              <EpointSectionHeader
                index="01"
                title="申请基本信息与OA需求联动"
                collapsed={collapsedSections['01']}
                onToggle={() => toggleSection('01')}
                rightExtra={
                  <div className="flex items-center gap-2">
                    <RiskTag level={request.highestRiskLevel} />
                    <StatusTag status={request.status} />
                  </div>
                }
              />
              {!collapsedSections['01'] && (
                <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2.5 py-2 text-[#333333]">
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">申请编号：</span>
                    <span className="font-mono-tabular font-medium">{request.id}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">关联OA需求号：</span>
                    <span className="font-mono-tabular font-semibold text-[#115599]">
                      {request.oaRequestNo || '免OA需求单（日常信息变更）'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">流程发起人：</span>
                    <span>
                      {request.applicant}（{request.applicantAccount}）
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">项目名称：</span>
                    <span className="font-medium">{request.projectName}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">所属平台：</span>
                    <span>{request.platformName}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">关联CA机构：</span>
                    <span>{request.relatedCa}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">适用工作流：</span>
                    <span className="text-[#115599] font-medium">{request.workflowTemplateName}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">涉及价格/商务：</span>
                    <span
                      className={request.involvesPricingOrBusiness ? 'text-[#b45309] font-semibold' : ''}
                    >
                      {request.involvesPricingOrBusiness ? '是（必经商务审核）' : '否'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">项目经理验证人：</span>
                    <span className="font-mono-tabular">
                      {request.designatedVerifierName}（{request.designatedVerifierPhone}）
                    </span>
                  </div>
                  <div className="md:col-span-2 flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">运营事项核实：</span>
                    <span className="text-[#334155]">
                      {request.relatedContractInfo ? `${request.relatedContractInfo} · ` : ''}核验状态：
                      <strong className="ml-1 text-[#15803d]">
                        {request.contractValidationStatus}
                      </strong>
                    </span>
                  </div>
                  <div className="md:col-span-2 flex items-baseline gap-2">
                    <span className="w-32 text-right text-[#666666] shrink-0">变更背景及原因：</span>
                    <span className="leading-relaxed">
                      {request.background} {request.reason}
                    </span>
                  </div>
                </div>
              )}
            </section>

            <section>
              <EpointSectionHeader
                index="02"
                title="变更配置项明细"
                collapsed={collapsedSections['02']}
                onToggle={() => toggleSection('02')}
              />
              {!collapsedSections['02'] && (
                <div className="overflow-x-auto border border-[#dce4ec]">
                  <table className="epoint-table">
                    <thead>
                      <tr>
                        <th className="w-12 text-center">序</th>
                        <th>配置编码</th>
                        <th>配置名称</th>
                        <th>风险等级</th>
                        <th>修改前值</th>
                        <th>申请修改值</th>
                        <th>变更原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {request.items.map((it, idx) => (
                        <tr key={it.configId}>
                          <td className="text-center font-mono-tabular">{idx + 1}</td>
                          <td className="font-mono-tabular text-[#555555]">{it.configCode}</td>
                          <td className="font-medium text-[#222222]">{it.configName}</td>
                          <td>
                            <RiskTag level={it.riskLevel} />
                          </td>
                          <td className="text-[#666666]">{it.beforeValue}</td>
                          <td className="font-semibold text-[#2d8cf0]">{it.afterValue}</td>
                          <td>{it.changeReason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {request.batchDetails && request.batchDetails.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-[11.5px] font-semibold text-[#115599]">
                    多平台批量配置明细（整单统一审批，不含分平台审批按钮 · 正式发布按平台独立记录结果）
                  </div>
                  <div className="overflow-x-auto border border-[#dce4ec]">
                    <table className="epoint-table">
                      <thead>
                        <tr>
                          <th>平台名称</th>
                          <th>CA机构</th>
                          <th>配置项</th>
                          <th>原配置值</th>
                          <th>目标配置值</th>
                          <th>变更状态</th>
                          <th>发布状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.batchDetails.map((d) => (
                          <tr key={d.id}>
                            <td className="font-medium text-[#222222]">{d.platformName}</td>
                            <td>{d.caName}</td>
                            <td>{d.configName}</td>
                            <td className="text-[#64748b]">{d.beforeValue}</td>
                            <td className="text-[#2d8cf0] font-medium">{d.afterValue}</td>
                            <td><StatusTag status={d.changeStatus} /></td>
                            <td>
                              <StatusTag status={d.releaseStatus} />
                              {d.failureReason && (
                                <div className="text-[10.5px] text-[#c93632] mt-0.5">{d.failureReason}</div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {request.platformLaunchDetails && request.platformLaunchDetails.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-[11.5px] font-semibold text-[#115599]">
                    首次上线平台资料明细（PM与商务必经双审 + BU总固定必经，发布成功才同步客服速查表）
                  </div>
                  <div className="overflow-x-auto border border-[#dce4ec]">
                    <table className="epoint-table">
                      <thead>
                        <tr>
                          <th>平台名称 / 地区</th>
                          <th>业务能力</th>
                          <th>公开售价 / 标讯套餐</th>
                          <th>对外联系电话</th>
                          <th>发布状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.platformLaunchDetails.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <div className="font-medium text-[#222222]">{p.platformName}</div>
                              <div className="text-[11px] text-[#64748b]">{p.province} · {p.platformType} · {p.caName}</div>
                            </td>
                            <td className="text-[11px]">
                              {[p.supportsBzt && '标证通', p.supportsCert && '证书', p.supportsCloudCert && '云证书', p.supportsTender && '标讯'].filter(Boolean).join(' / ')}
                            </td>
                            <td className="text-[11px]">
                              <div>{p.caPublicPrice}</div>
                              <div className="text-[#64748b]">{p.tenderPackage}</div>
                            </td>
                            <td className="font-mono-tabular text-[11px]">
                              <div>客服：{p.supportPhone}</div>
                              <div>CA：{p.caReviewPhone}</div>
                            </td>
                            <td><StatusTag status={p.releaseStatus} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            <section>
              <EpointSectionHeader
                index="03"
                title="影响评估与普通附件（只读存档）"
                collapsed={collapsedSections['03']}
                onToggle={() => toggleSection('03')}
              />
              {!collapsedSections['03'] && (
                <div className="space-y-3">
                  <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2.5 py-1">
                    <div className="flex items-baseline gap-2">
                      <span className="w-32 text-right text-[#666666] shrink-0">风险评估描述：</span>
                      <span>{request.impactAssessment.riskDescription}</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="w-32 text-right text-[#666666] shrink-0">异常回退预案：</span>
                      <span>{request.impactAssessment.rollbackPlan}</span>
                    </div>
                    <div className="md:col-span-2 flex items-baseline gap-2">
                      <span className="w-32 text-right text-[#666666] shrink-0">测试验证计划：</span>
                      <span>{request.impactAssessment.testVerificationPlan}</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto border border-[#dce4ec]">
                    <table className="epoint-table">
                      <thead>
                        <tr>
                          <th>附件分类</th>
                          <th>文件名</th>
                          <th>大小</th>
                          <th>上传人</th>
                          <th>上传时间</th>
                          <th className="w-28 text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.attachments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center text-[#64748b] py-3">
                              暂无上传附件
                            </td>
                          </tr>
                        ) : (
                          request.attachments.map((att) => (
                            <tr key={att.id}>
                              <td>{att.category}</td>
                              <td className="font-medium text-[#222222]">{att.fileName}</td>
                              <td className="font-mono-tabular">{att.fileSize}</td>
                              <td>{att.uploaderName || request.applicant}</td>
                              <td className="font-mono-tabular">{att.uploadedAt}</td>
                              <td className="text-center">
                                <button
                                  type="button"
                                  onClick={() => setPreviewAttachment(att)}
                                  className="text-[#2d8cf0] hover:underline inline-flex items-center gap-1"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>预览/下载</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            <section>
              <EpointSectionHeader
                index="04"
                title="全链路9阶段节点流转记录"
                collapsed={collapsedSections['04']}
                onToggle={() => toggleSection('04')}
              />
              {!collapsedSections['04'] && (
                <div className="space-y-3">
                  <div className="overflow-x-auto border border-[#dce4ec]">
                    <table className="epoint-table">
                      <thead>
                        <tr>
                          <th className="w-12 text-center">序</th>
                          <th>流程节点</th>
                          <th>职责角色</th>
                          <th>指定/实际处理人</th>
                          <th>节点状态</th>
                          <th>完成时间</th>
                          <th>处理意见 / 规则跳过说明</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.stageTimeline.map((ev, idx) => (
                          <tr
                            key={ev.stageKey}
                            className={ev.status === 'current' ? 'epoint-row-highlight' : ''}
                          >
                            <td className="text-center font-mono-tabular">{idx + 1}</td>
                            <td className="font-medium">{ev.stageName}</td>
                            <td>{ev.roleLabel}</td>
                            <td>{ev.assigneeName}</td>
                            <td>
                              {ev.status === 'completed'
                                ? '已完成'
                                : ev.status === 'current'
                                  ? '当前待办'
                                  : ev.status === 'skipped'
                                    ? '按规则跳过'
                                    : ev.status === 'rejected' || ev.status === 'failed'
                                      ? '驳回/失败'
                                      : '待流转'}
                            </td>
                            <td className="font-mono-tabular">{ev.handledAt || '—'}</td>
                            <td className="text-[#475569]">
                              {ev.status === 'skipped'
                                ? ev.skipReason || '流程配置免审跳过'
                                : ev.comment || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {relatedLogs.length > 0 && (
                    <div className="overflow-x-auto border border-[#dce4ec]">
                      <table className="epoint-table">
                        <thead>
                          <tr>
                            <th>操作模块</th>
                            <th>操作人</th>
                            <th>时间</th>
                            <th>操作日志</th>
                          </tr>
                        </thead>
                        <tbody>
                          {relatedLogs.slice(0, 4).map((lg) => (
                            <tr key={lg.id}>
                              <td>{lg.module}</td>
                              <td>{lg.operator}</td>
                              <td className="font-mono-tabular">{lg.operatedAt}</td>
                              <td>{lg.actionContent}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      <EpointFlowModal
        open={showFlowModal}
        request={request}
        onClose={() => setShowFlowModal(false)}
      />

      {previewAttachment && (
        <div
          className="fixed inset-0 z-[75] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="附件预览"
        >
          <div className="bg-white w-full max-w-lg border border-[#1d7ad4] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2 bg-[#0b7ad1] text-white flex items-center justify-between">
              <span className="font-medium flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>普通附件预览 · {previewAttachment.fileName}</span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                aria-label="关闭附件预览"
                className="p-0.5 text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-[#334155]">
              <div className="grid grid-cols-2 gap-2 bg-[#f8fafc] border border-[#dce4ec] p-3">
                <div>
                  <span className="text-[#64748b]">附件分类：</span>
                  <strong>{previewAttachment.category}</strong>
                </div>
                <div>
                  <span className="text-[#64748b]">文件大小：</span>
                  <span className="font-mono-tabular">{previewAttachment.fileSize}</span>
                </div>
                <div>
                  <span className="text-[#64748b]">上传人：</span>
                  <span>{previewAttachment.uploaderName || request.applicant}</span>
                </div>
                <div>
                  <span className="text-[#64748b]">上传时间：</span>
                  <span className="font-mono-tabular">{previewAttachment.uploadedAt}</span>
                </div>
              </div>
              <div className="p-3 bg-[#f7fafd] border border-dashed border-[#b8c7d9] leading-relaxed">
                说明：本系统附件仅作业务材料普通文件存档与在线查阅，不进行文档自动解析或内容抽取。
                {previewAttachment.note ? ` 备注：${previewAttachment.note}` : ''}
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#dce4ec] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob(
                    [
                      `标证通配置申请附件凭证\n申请单号：${request.id}\n附件名：${previewAttachment.fileName}\n分类：${previewAttachment.category}\n上传人：${previewAttachment.uploaderName || request.applicant}\n上传时间：${previewAttachment.uploadedAt}\n`,
                    ],
                    { type: 'text/plain;charset=utf-8' }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${previewAttachment.fileName}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="epoint-btn-primary"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>模拟下载文件</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="epoint-btn-default"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Simulated OA Portal Modal (`模拟OA入口`):
 * Tab 1: OA需求登记 (Project Manager creates OA-REQ-*, or other roles view)
 * Tab 2: OA待办与正式发布条件通知中心 (shows OA notifications with 1-click jump into admin pages)
 */
export function SimulatedOaModal({
  open,
  currentUser,
  roleDef,
  oaDemands,
  notifications,
  onClose,
  onCreateOaDemand,
  onJumpToPage,
  onMarkNotifRead,
}: {
  open: boolean;
  currentUser: SystemUser;
  roleDef: RoleDefinition;
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  onClose: () => void;
  onCreateOaDemand: (payload: {
    projectName: string;
    platformName: string;
    relatedCa: string;
    demandTitle: string;
    demandSummary: string;
    expectedLaunchDate: string;
    pmPhone: string;
    involvesPricingOrBusiness: boolean;
  }) => void;
  onJumpToPage: (page: PageKey, extra?: { oaRequestNo?: string; notifId?: string }) => void;
  onMarkNotifRead: (notifId: string) => void;
}) {
  const [tab, setTab] = useState<'register' | 'todos'>(
    roleDef.canOaRegister ? 'register' : 'todos'
  );
  const [projectName, setProjectName] = useState('盐城市公共资源交易平台');
  const [platformName, setPlatformName] = useState('盐城市公共资源电子交易平台（SaaS 8.0）');
  const [relatedCa, setRelatedCa] = useState('江苏CA / 国信CA');
  const [demandTitle, setDemandTitle] = useState('');
  const [demandSummary, setDemandSummary] = useState('');
  const [expectedLaunchDate, setExpectedLaunchDate] = useState('2026-04-22');
  const [pmPhone, setPmPhone] = useState(currentUser.phone || '13812345678');
  const [involvesPricingOrBusiness, setInvolvesPricingOrBusiness] = useState(false);
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setPmPhone(currentUser.phone || '13812345678');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, currentUser.phone]);

  if (!open) return null;

  const roleNotifs = notifications.filter(
    (n) => roleDef.key === 'admin' || n.targetRoles.includes(roleDef.key as RoleKey)
  );

  const handleSubmitDemand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demandTitle.trim() || !demandSummary.trim() || !projectName.trim()) {
      setFormErr('请完整填写项目名称、OA需求标题及需求摘要说明');
      return;
    }
    onCreateOaDemand({
      projectName: projectName.trim(),
      platformName: platformName.trim() || projectName.trim(),
      relatedCa: relatedCa.trim() || '江苏CA',
      demandTitle: demandTitle.trim(),
      demandSummary: demandSummary.trim(),
      expectedLaunchDate,
      pmPhone: pmPhone.trim() || '13812345678',
      involvesPricingOrBusiness,
    });
    setDemandTitle('');
    setDemandSummary('');
    setFormErr('');
    setTab('todos');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="模拟OA办公平台入口"
    >
      <div className="bg-white w-full max-w-5xl max-h-[86vh] border border-[#1d7ad4] rounded-[2px] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>
              模拟OA系统工作台 · {currentUser.name}（{roleDef.name}）
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭模拟OA入口"
            className="p-0.5 text-white/85 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-2 bg-[#f5f8fc] border-b border-[#d4e0ec] flex items-end gap-1 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`px-4 py-1.5 rounded-t-[2px] border border-b-0 ${
              tab === 'register'
                ? 'bg-white border-[#d4e0ec] text-[#f26b3a] font-semibold -mb-[1px] pb-[7px]'
                : 'bg-[#eef3f8] border-transparent text-[#475569] hover:text-[#222222]'
            }`}
          >
            1. OA需求登记（阶段1）
          </button>
          <button
            type="button"
            onClick={() => setTab('todos')}
            className={`px-4 py-1.5 rounded-t-[2px] border border-b-0 ${
              tab === 'todos'
                ? 'bg-white border-[#d4e0ec] text-[#f26b3a] font-semibold -mb-[1px] pb-[7px]'
                : 'bg-[#eef3f8] border-transparent text-[#475569] hover:text-[#222222]'
            }`}
          >
            2. OA待办与正式发布条件通知（{roleNotifs.filter((n) => !n.read).length}未读）
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white text-xs">
          {tab === 'register' && (
            <div className="space-y-4">
              {roleDef.canOaRegister ? (
                <form
                  onSubmit={handleSubmitDemand}
                  className="border border-[#dce4ec] bg-[#f8fafd] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-2">
                    <span className="font-semibold text-[#115599] flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>项目经理发起 OA 配置/接入需求登记</span>
                    </span>
                    <span className="text-[11px] text-[#64748b]">
                      提交后自动生成 OA-REQ-* 单号并通知产品经理发起配置申请
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#475569] mb-1">
                        项目名称 <span className="text-[#e04844]">*</span>
                      </label>
                      <input
                        type="text"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#475569] mb-1">所属交易平台</label>
                      <input
                        type="text"
                        value={platformName}
                        onChange={(e) => setPlatformName(e.target.value)}
                        className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#475569] mb-1">关联CA机构</label>
                      <input
                        type="text"
                        value={relatedCa}
                        onChange={(e) => setRelatedCa(e.target.value)}
                        className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[#475569] mb-1">期望上线日期</label>
                        <input
                          type="date"
                          value={expectedLaunchDate}
                          onChange={(e) => setExpectedLaunchDate(e.target.value)}
                          className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[#475569] mb-1">项目经理验证手机</label>
                        <input
                          type="text"
                          value={pmPhone}
                          onChange={(e) => setPmPhone(e.target.value)}
                          className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px] font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[#475569] mb-1">
                        OA需求标题 <span className="text-[#e04844]">*</span>
                      </label>
                      <input
                        type="text"
                        value={demandTitle}
                        onChange={(e) => {
                          setDemandTitle(e.target.value);
                          setFormErr('');
                        }}
                        placeholder="例：盐城公共资源交易平台开启默认标证通扫码登录配置需求"
                        className="w-full h-7 px-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[#475569] mb-1">
                        需求背景与具体诉求 <span className="text-[#e04844]">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={demandSummary}
                        onChange={(e) => {
                          setDemandSummary(e.target.value);
                          setFormErr('');
                        }}
                        placeholder="描述接入范围、计划上线窗口及需要产品/开发配合的事项..."
                        className="w-full p-2 border border-[#cbd5e1] bg-white rounded-[2px]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 text-[#334155] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={involvesPricingOrBusiness}
                        onChange={(e) => setInvolvesPricingOrBusiness(e.target.checked)}
                      />
                      <span>本次需求涉及收费标准/价格调整或商务合作事项</span>
                    </label>
                    <button type="submit" className="epoint-btn-primary">
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>提交OA需求登记</span>
                    </button>
                  </div>
                  {formErr && <div className="text-[#e04844]">{formErr}</div>}
                </form>
              ) : (
                <div className="p-3 bg-[#fffbeb] border border-[#fde68a] text-[#b45309]">
                  提示：仅「项目经理」或「系统管理员」可在模拟OA平台发起新的 OA需求登记；您当前可查看已登记的OA需求台账，或在下方页签处理OA待办通知。
                </div>
              )}

              <div>
                <EpointSectionHeader index="01" title={`OA需求登记台账（共 ${oaDemands.length} 条）`} />
                <div className="overflow-x-auto border border-[#dce4ec]">
                  <table className="epoint-table">
                    <thead>
                      <tr>
                        <th>OA需求单号</th>
                        <th>项目名称</th>
                        <th>需求标题</th>
                        <th>项目经理</th>
                        <th>涉及价格/商务</th>
                        <th>状态</th>
                        <th>关联配置申请</th>
                        <th className="w-36 text-center">联动操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {oaDemands.map((d) => (
                        <tr key={d.id}>
                          <td className="font-mono-tabular font-semibold text-[#115599]">
                            {d.oaRequestNo}
                          </td>
                          <td>{d.projectName}</td>
                          <td className="font-medium text-[#222222]">{d.demandTitle}</td>
                          <td>{d.pmName}</td>
                          <td>{d.involvesPricingOrBusiness ? '是' : '否'}</td>
                          <td>
                            <StatusTag status={d.status} />
                          </td>
                          <td className="font-mono-tabular text-[#475569]">
                            {d.linkedRequestId || '待关联'}
                          </td>
                          <td className="text-center">
                            {d.status === '待产品发起申请' && roleDef.canApply ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onJumpToPage('new-request', { oaRequestNo: d.oaRequestNo });
                                  onClose();
                                }}
                                className="text-[#2d8cf0] hover:underline font-medium"
                              >
                                发起配置申请 →
                              </button>
                            ) : d.linkedRequestId ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onJumpToPage('requests');
                                  onClose();
                                }}
                                className="text-[#2d8cf0] hover:underline"
                              >
                                查看申请单
                              </button>
                            ) : (
                              <span className="text-[#94a3b8]">待产品处理</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'todos' && (
            <div className="space-y-3">
              <div className="p-3 bg-[#eff6ff] border border-[#bfdbfe] text-[#115599] flex items-center justify-between">
                <span>
                  此处模拟OA待办消息与「正式发布条件通知」推送中心，点击待办卡片可直接跳转至标证通管理端对应处理页面。
                </span>
                <span className="font-mono-tabular shrink-0">
                  共 {roleNotifs.length} 条通知
                </span>
              </div>

              {roleNotifs.length === 0 ? (
                <div className="py-10 text-center text-[#64748b] border border-[#dce4ec]">
                  当前角色暂无OA待办消息
                </div>
              ) : (
                <div className="space-y-2">
                  {roleNotifs.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 border rounded-[2px] flex items-start justify-between gap-3 ${
                        n.read
                          ? 'bg-white border-[#dce4ec]'
                          : 'bg-[#f8fbff] border-[#93c5fd]'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Bell
                            className={`w-3.5 h-3.5 shrink-0 ${
                              n.read ? 'text-[#94a3b8]' : 'text-[#2d8cf0]'
                            }`}
                          />
                          <span className="font-semibold text-[#222222]">{n.title}</span>
                          {!n.read && (
                            <span className="px-1.5 py-0.5 text-[10px] bg-[#e04844] text-white rounded-[2px]">
                              未读
                            </span>
                          )}
                          <span className="text-[11px] font-mono-tabular text-[#64748b]">
                            {n.createdAt}
                          </span>
                        </div>
                        <p className="text-[#475569] leading-relaxed">{n.content}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => onMarkNotifRead(n.id)}
                            className="epoint-btn-default"
                          >
                            标为已读
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToPage(n.targetPage, {
                              oaRequestNo:
                                n.targetPage === 'new-request' && n.relatedId.startsWith('OA-REQ-')
                                  ? n.relatedId
                                  : undefined,
                              notifId: n.id,
                            });
                            onClose();
                          }}
                          className="epoint-btn-primary"
                        >
                          立即跳转处理
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#dce4ec] flex justify-end shrink-0">
          <button type="button" onClick={onClose} className="epoint-btn-default">
            关闭模拟OA窗口
          </button>
        </div>
      </div>
    </div>
  );
}

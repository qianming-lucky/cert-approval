import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Download,
  FileCheck2,
  GitBranch,
  Info,
  Lock,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ApprovalActionRecord,
  ApprovalRequest,
  ExecutionTask,
  ReleaseRecord,
  RoleDefinition,
  SystemUser,
} from '../../types/prototype';
import {
  ConfirmModal,
  EpointSearchBar,
  EpointSectionHeader,
  PaginationBar,
  RiskTag,
  StatusTag,
} from '../common/SharedUI';

// =========================================================
// 1. 待商务审核页面 (commercial-review) — 条件触发
// =========================================================
export function CommercialReviewView({
  releases,
  requests,
  tasks,
  roleDef,
  onCommercialDecision,
  onOpenRequestDetail,
}: {
  releases: ReleaseRecord[];
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  roleDef: RoleDefinition;
  onCommercialDecision: (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
    pricingBasisMaterial: string;
    businessConfirmMaterial: string;
  }) => void;
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');
  const [selectedRelId, setSelectedRelId] = useState('');
  const [pricingBasisMaterial, setPricingBasisMaterial] = useState('收费标准核算依据表_v2.pdf');
  const [businessConfirmMaterial, setBusinessConfirmMaterial] = useState('客户及CA代理商务确认函.pdf');
  const [comment, setComment] = useState(
    '已核对收费标准、价格依据及项目商务补充材料，商务合规，同意继续流转至后续审批环节。'
  );
  const [errMsg, setErrMsg] = useState('');
  const [confirmMode, setConfirmMode] = useState<'approve' | 'reject' | null>(null);

  const candidates = useMemo(() => {
    return releases.filter((r) => {
      if (!r.commercialReview.required) return false;
      if (statusFilter === 'pending') {
        return r.status === '待商务审核' && r.commercialReview.status === '待商务审核';
      }
      return true;
    });
  }, [releases, statusFilter]);

  const activeRel =
    candidates.find((r) => r.id === selectedRelId) ||
    candidates[0] ||
    null;
  const activeReq = activeRel
    ? requests.find((rq) => rq.id === activeRel.requestId)
    : undefined;
  const activeTask = activeRel
    ? tasks.find((tk) => tk.id === activeRel.taskId)
    : undefined;

  const canHandle =
    Boolean(activeRel) &&
    activeRel!.commercialReview.status === '待商务审核' &&
    roleDef.canCommercialReview;

  const triggerAction = (mode: 'approve' | 'reject') => {
    if (!comment.trim()) {
      setErrMsg('请填写商务审核意见或驳回原因');
      return;
    }
    if (mode === 'approve' && (!pricingBasisMaterial.trim() || !businessConfirmMaterial.trim())) {
      setErrMsg('商务审核通过前须确认并填写「价格依据材料」与「商务确认材料」');
      return;
    }
    setErrMsg('');
    setConfirmMode(mode);
  };

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#c2410c]" />
          <span className="font-semibold text-[#222222]">商务审核工作台（条件触发）</span>
          <span className="text-[#64748b]">
            当前角色：<strong className="text-[#222222]">{roleDef.name}</strong> · 仅涉及价格、收费标准及其他商务约定时触发；通过后流转至 GM审核（如启用）或 BU总审核（固定必经）
          </span>
        </div>

        <div className="flex items-center gap-3" role="radiogroup" aria-label="商务审核筛选">
          {[
            { label: '待商务审核', value: 'pending' as const },
            { label: '全部需商务审核单据', value: 'all' as const },
          ].map((opt) => (
            <label key={opt.value} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="comm-filter"
                checked={statusFilter === opt.value}
                onChange={() => setStatusFilter(opt.value)}
                className="accent-[#2d8cf0]"
              />
              <span className={statusFilter === opt.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left Queue */}
        <div className="xl:col-span-4 bg-white border border-[#dce4ec] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#3a95e7] text-white font-medium text-xs">
            商务审核队列（{candidates.length}）
          </div>
          <div className="divide-y divide-[#e6ecf2]">
            {candidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748b]">
                暂无待商务审核单据（不涉及价格/商务约定的申请已自动跳过并记录跳过原因）
              </div>
            ) : (
              candidates.map((rel) => {
                const isSelected = activeRel?.id === rel.id;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => setSelectedRelId(rel.id)}
                    className={`w-full text-left p-3 text-xs transition-colors ${
                      isSelected ? 'bg-[#fff9db]' : 'hover:bg-[#edf5ff]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular font-semibold text-[#222222]">
                        {rel.requestId}
                      </span>
                      <StatusTag status={rel.commercialReview.status} />
                    </div>
                    <div className="font-medium text-[#222222] mt-1 line-clamp-1">
                      {rel.configNameSummary}
                    </div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      {rel.projectName} · 下游：{rel.gmApproval.required ? 'GM审核 → BU总审核' : 'BU总审核（固定必经）'}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail & Review Action */}
        <div className="xl:col-span-8 bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
          {!activeRel ? (
            <div className="py-12 text-center text-[#64748b]">请选择左侧商务审核单据查看详情</div>
          ) : (
            <>
              <EpointSectionHeader
                index="01"
                title={`商务审核单据：${activeRel.requestId}（${activeRel.configNameSummary}）`}
                rightExtra={<StatusTag status={activeRel.commercialReview.status} />}
              />

              {activeReq && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#f8fafd] border border-[#dce4ec] p-3">
                  <div>
                    <div className="text-[#64748b]">项目与平台</div>
                    <div className="font-medium text-[#222222] mt-0.5">
                      {activeReq.projectName} · {activeReq.platformName}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748b]">关联 CA / OA单号</div>
                    <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{activeReq.relatedCa}</span>
                      <span className="font-mono-tabular text-[#64748b]">{activeReq.oaRequestNo}</span>
                      <button
                        type="button"
                        onClick={() => onOpenRequestDetail(activeReq.id)}
                        className="text-[#2d8cf0] hover:underline"
                      >
                        查看原申请单
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-2 p-2.5 bg-white border border-[#e6ecf2] flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#15803d] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-[#222222]">
                        运营核实事项（已随 OA 通知运营，自行前往营收对账平台操作，无需在管理端反馈）
                      </div>
                      <div className="text-[#475569] mt-0.5">
                        {activeReq.opsMatters?.verifyContent || activeReq.relatedContractInfo || '未勾选特殊运营事项'}
                        {' · '}
                        通知状态：<strong className="text-[#15803d]">{activeReq.contractValidationStatus || '不涉及运营核实事项'}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Prior Stage Evidence: Dev Config Self Test + PM Verify */}
              {activeTask && (
                <div className="space-y-2">
                  <EpointSectionHeader index="02" title="前置开发配置自测与项目经理验证摘要" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div className="p-3 bg-[#ecfdf5] border border-[#a7f3d0]">
                      <div className="font-semibold text-[#15803d] flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>开发配置自测：{activeTask.devStatus}</span>
                      </div>
                      <div className="text-[11.5px] text-[#334155] mt-1">
                        操作人：{activeTask.selfTest?.testerName || activeTask.developerName} ·{' '}
                        {activeTask.selfTest?.testedAt || activeTask.actualConfiguredAt || '-'}
                      </div>
                      <div className="text-[11.5px] text-[#475569] mt-0.5">
                        {activeTask.selfTest?.note || activeTask.devConfigNote || '-'}
                      </div>
                    </div>
                    <div className="p-3 bg-[#eff6ff] border border-[#bfdbfe]">
                      <div className="font-semibold text-[#1d4ed8] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>项目经理验证：{activeTask.pmVerify.status}</span>
                      </div>
                      <div className="text-[11.5px] text-[#334155] mt-1">
                        验证人：{activeTask.pmVerify.verifierName || '-'} ·{' '}
                        {activeTask.pmVerify.verifiedAt || '-'}
                      </div>
                      <div className="text-[11.5px] text-[#475569] mt-0.5">
                        {activeTask.pmVerify.note || '-'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Commercial Materials & Review Form */}
              <div className="space-y-3 pt-1">
                <EpointSectionHeader index="03" title="价格依据材料、商务确认附件与审核结论" />

                {activeRel.commercialReview.status !== '待商务审核' ? (
                  <div className="p-3 bg-[#f8fafd] border border-[#dce4ec] space-y-1.5">
                    <div>
                      <strong>审核人：</strong>
                      {activeRel.commercialReview.reviewerName || '-'} ·{' '}
                      <span className="font-mono-tabular">
                        {activeRel.commercialReview.reviewedAt || '-'}
                      </span>
                    </div>
                    <div>
                      <strong>价格依据材料：</strong>
                      {activeRel.commercialReview.pricingBasisMaterial || '暂无'}
                    </div>
                    <div>
                      <strong>商务确认材料：</strong>
                      {activeRel.commercialReview.businessConfirmMaterial || '暂无'}
                    </div>
                    <div>
                      <strong>审核意见：</strong>
                      {activeRel.commercialReview.comment || '无'}
                    </div>
                  </div>
                ) : !canHandle ? (
                  <div className="p-3 bg-[#fffbeb] border border-[#fde68a] text-[#b45309]">
                    当前角色「{roleDef.name}」无商务审核权限，请切换为「商务审核人员」或「系统管理员」执行商务审核。
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-medium text-[#222222]">
                          价格依据材料名称 <span className="text-[#e04844]">*</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-[#2d8cf0] shrink-0" />
                          <input
                            type="text"
                            value={pricingBasisMaterial}
                            onChange={(e) => {
                              setPricingBasisMaterial(e.target.value);
                              setErrMsg('');
                            }}
                            className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="font-medium text-[#222222]">
                          商务确认材料名称 <span className="text-[#e04844]">*</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-[#2d8cf0] shrink-0" />
                          <input
                            type="text"
                            value={businessConfirmMaterial}
                            onChange={(e) => {
                              setBusinessConfirmMaterial(e.target.value);
                              setErrMsg('');
                            }}
                            className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-medium text-[#222222]">
                        商务审核意见 / 驳回原因 <span className="text-[#e04844]">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => {
                          setComment(e.target.value);
                          setErrMsg('');
                        }}
                        className="w-full p-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
                      />
                      {errMsg && <p className="text-[#e04844]">{errMsg}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerAction('approve')}
                        className="inline-flex items-center gap-1.5 px-4 h-7 bg-[#15803d] text-white font-medium rounded-[2px] hover:bg-[#166534]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          商务审核通过（
                          {activeRel.gmApproval.required
                            ? '流转至GM审核'
                            : '流转至BU总审核'}
                          ）
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerAction('reject')}
                        className="epoint-btn-danger"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>商务审核驳回</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'approve'}
          title="确认商务审核通过"
          message={`确认通过「${activeRel.requestId}」商务审核吗？${
            activeRel.gmApproval.required
              ? '通过后将流转至「GM审核（分公司GM）」，GM通过后再进入固定必经的「BU总审核」。'
              : '因当前工作流未启用GM审核，通过后将直接流转至固定必经节点「BU总审核」。'
          }`}
          confirmText="确认商务审核通过"
          confirmTone="success"
          onConfirm={() => {
            onCommercialDecision({
              releaseId: activeRel.id,
              decision: 'approve',
              comment: comment.trim(),
              pricingBasisMaterial: pricingBasisMaterial.trim(),
              businessConfirmMaterial: businessConfirmMaterial.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'reject'}
          title="确认商务审核驳回"
          message={`确认驳回「${activeRel.requestId}」吗？单据将被拦截，不允许继续流转。`}
          confirmText="确认驳回"
          confirmTone="danger"
          onConfirm={() => {
            onCommercialDecision({
              releaseId: activeRel.id,
              decision: 'reject',
              comment: comment.trim(),
              pricingBasisMaterial: pricingBasisMaterial.trim(),
              businessConfirmMaterial: businessConfirmMaterial.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}
    </div>
  );
}

// =========================================================
// 2. GM审核页面 (gm-approval) — 仅分公司GM（条件触发，通过后必须进入BU总审核）
// =========================================================
export function GmApprovalView({
  releases,
  requests,
  tasks,
  roleDef,
  currentUser,
  onGmDecision,
  onOpenRequestDetail,
}: {
  releases: ReleaseRecord[];
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  roleDef: RoleDefinition;
  currentUser: SystemUser;
  onGmDecision: (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
  }) => void;
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');
  const [selectedRelId, setSelectedRelId] = useState('');
  const [comment, setComment] = useState(
    '已审阅配置方案、开发配置自测、项目经理验证及商务审核意见，同意提交至BU总审核。'
  );
  const [errMsg, setErrMsg] = useState('');
  const [confirmMode, setConfirmMode] = useState<'approve' | 'reject' | null>(null);

  const candidates = useMemo(() => {
    return releases.filter((r) => {
      if (!r.gmApproval.required) return false;
      if (statusFilter === 'pending') {
        return r.status === '待GM审核' && r.gmApproval.status === '待GM审核';
      }
      return true;
    });
  }, [releases, statusFilter]);

  const activeRel = candidates.find((r) => r.id === selectedRelId) || candidates[0] || null;
  const activeReq = activeRel
    ? requests.find((rq) => rq.id === activeRel.requestId)
    : undefined;
  const activeTask = activeRel
    ? tasks.find((tk) => tk.id === activeRel.taskId)
    : undefined;

  const canHandle =
    Boolean(activeRel) &&
    activeRel!.status === '待GM审核' &&
    activeRel!.gmApproval.status === '待GM审核' &&
    roleDef.canGmApprove;

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1d4ed8]" />
          <span className="font-semibold text-[#222222]">GM审核工作台（分公司GM · 条件触发）</span>
          <span className="text-[#64748b]">
            当前角色：<strong className="text-[#222222]">{roleDef.name}</strong>（{currentUser.name}）
          </span>
        </div>

        <div className="flex items-center gap-3" role="radiogroup" aria-label="GM审核筛选">
          {[
            { label: '待GM审核', value: 'pending' as const },
            { label: '全部需GM审核单据', value: 'all' as const },
          ].map((opt) => (
            <label key={opt.value} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="gm-filter"
                checked={statusFilter === opt.value}
                onChange={() => setStatusFilter(opt.value)}
                className="accent-[#2d8cf0]"
              />
              <span className={statusFilter === opt.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* V1.1 Mandatory Boundary Banner */}
      <div className="bg-[#fffbeb] border border-[#f59e0b] px-3.5 py-2 text-xs text-[#92400e] flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-[#d97706] shrink-0" />
        <span>
          <strong>V1.1 强制顺序约束：</strong>
          GM审核由分公司GM执行，<strong>不能替代 BU总审核</strong>。GM审核通过后严格进入固定必经节点【<strong>BU总审核</strong>】，此时配置<strong>尚未正式生效</strong>。
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-4 bg-white border border-[#dce4ec] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#3a95e7] text-white font-medium text-xs">
            GM审核队列（{candidates.length}）
          </div>
          <div className="divide-y divide-[#e6ecf2]">
            {candidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748b]">
                暂无待GM审核单据（未启用GM审核的工作流将自动跳过本节点并直转BU总审核）
              </div>
            ) : (
              candidates.map((rel) => {
                const isSelected = activeRel?.id === rel.id;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => setSelectedRelId(rel.id)}
                    className={`w-full text-left p-3 text-xs transition-colors ${
                      isSelected ? 'bg-[#fff9db]' : 'hover:bg-[#edf5ff]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular font-semibold text-[#222222]">
                        {rel.requestId}
                      </span>
                      <StatusTag status={rel.gmApproval.status} />
                    </div>
                    <div className="font-medium text-[#222222] mt-1 line-clamp-1">
                      {rel.configNameSummary}
                    </div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      {rel.projectName} · 下游：BU总审核（固定必经）
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="xl:col-span-8 bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
          {!activeRel ? (
            <div className="py-12 text-center text-[#64748b]">请选择左侧GM审核单据</div>
          ) : (
            <>
              <EpointSectionHeader
                index="01"
                title={`GM审核详情：${activeRel.requestId}（分公司GM）`}
                rightExtra={<StatusTag status={activeRel.gmApproval.status} />}
              />

              {activeReq && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#f8fafd] border border-[#dce4ec] p-3">
                    <div>
                      <span className="text-[#64748b]">所属项目 / OA需求号</span>
                      <div className="font-medium text-[#222222] mt-0.5">
                        {activeReq.projectName}
                      </div>
                      <div className="text-[10.5px] font-mono-tabular text-[#64748b]">
                        {activeReq.oaRequestNo}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">风险等级</span>
                      <div className="mt-0.5">
                        <RiskTag level={activeReq.highestRiskLevel} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">匹配工作流</span>
                      <div className="font-medium text-[#222222] mt-0.5">
                        {activeReq.workflowTemplateName}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">原申请单</span>
                      <div className="mt-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenRequestDetail(activeReq.id)}
                          className="text-[#2d8cf0] hover:underline font-mono-tabular"
                        >
                          {activeReq.id} 查看详情
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Full review summaries from previous stages */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                      <div className="font-semibold text-[#222222]">开发配置自测</div>
                      <div className="text-[11px] text-[#15803d] mt-0.5">
                        {activeTask?.devStatus || '自测通过'}（{activeTask?.selfTest?.testerName || activeTask?.developerName || '-'}）
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                      <div className="font-semibold text-[#222222]">项目经理审核验证</div>
                      <div className="text-[11px] text-[#15803d] mt-0.5">
                        {activeTask?.pmVerify.status || '-'}（{activeTask?.pmVerify.verifierName || '-'}）
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                      <div className="font-semibold text-[#222222]">商务审核</div>
                      <div className="text-[11px] text-[#334155] mt-0.5">
                        {activeRel.commercialReview.required
                          ? `${activeRel.commercialReview.status}（${activeRel.commercialReview.reviewerName || '-'}）`
                          : `已跳过（${activeRel.commercialReview.skipReason || '不涉及商务约定'}）`}
                      </div>
                    </div>
                  </div>

                  {activeRel.gmApproval.gmApprovedBy && (
                    <div className="p-2.5 bg-[#ecfdf5] border border-[#a7f3d0] text-[#15803d]">
                      <strong>分公司GM已审核（{activeRel.gmApproval.gmApprovedBy}）：</strong>
                      {activeRel.gmApproval.gmComment} ·{' '}
                      <span className="font-mono-tabular">{activeRel.gmApproval.gmApprovedAt}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <EpointSectionHeader index="02" title="分公司GM审核决策（通过后流转至BU总审核）" />
                {activeRel.gmApproval.status !== '待GM审核' ? (
                  <div className="p-3 bg-[#f8fafd] border border-[#dce4ec] text-[#475569]">
                    当前单据 GM 审核状态为「{activeRel.gmApproval.status}」，后续节点为 BU总审核（{activeRel.buApproval?.status || '待BU总审核'}）。
                  </div>
                ) : !canHandle ? (
                  <div className="p-3 bg-[#fffbeb] border border-[#fde68a] text-[#b45309]">
                    当前角色「{roleDef.name}」无分公司GM审核权限，请切换为「GM审核人员」或「系统管理员」。
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="font-medium text-[#222222]">
                        GM审核意见 / 驳回原因 <span className="text-[#e04844]">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => {
                          setComment(e.target.value);
                          setErrMsg('');
                        }}
                        className="w-full p-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
                      />
                      {errMsg && <p className="text-[#e04844]">{errMsg}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!comment.trim()) {
                            setErrMsg('请填写GM审核意见');
                            return;
                          }
                          setErrMsg('');
                          setConfirmMode('approve');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 h-7 bg-[#15803d] text-white font-medium rounded-[2px] hover:bg-[#166534]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>GM审核通过（继续进入BU总审核）</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!comment.trim()) {
                            setErrMsg('驳回时请填写驳回原因');
                            return;
                          }
                          setErrMsg('');
                          setConfirmMode('reject');
                        }}
                        className="epoint-btn-danger"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>驳回</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'approve'}
          title="确认分公司GM审核通过"
          message={`确认通过「${activeRel.requestId}」的分公司GM审核吗？通过后将严格进入固定必经节点【BU总审核】，当前配置尚未正式生效。`}
          confirmText="确认GM审核通过"
          confirmTone="success"
          onConfirm={() => {
            onGmDecision({
              releaseId: activeRel.id,
              decision: 'approve',
              comment: comment.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'reject'}
          title="确认GM审核驳回"
          message={`确认驳回「${activeRel.requestId}」吗？单据将被拦截，不可进入BU总审核与正式发布。`}
          confirmText="确认驳回"
          confirmTone="danger"
          onConfirm={() => {
            onGmDecision({
              releaseId: activeRel.id,
              decision: 'reject',
              comment: comment.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}
    </div>
  );
}

// =========================================================
// 3. BU总审核独立页面 (bu-approval) — V1.1 固定必经节点，不允许跳过
// =========================================================
export function BuApprovalView({
  releases,
  requests,
  tasks,
  roleDef,
  currentUser,
  onBuDecision,
  onOpenRequestDetail,
}: {
  releases: ReleaseRecord[];
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  roleDef: RoleDefinition;
  currentUser: SystemUser;
  onBuDecision: (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
  }) => void;
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');
  const [selectedRelId, setSelectedRelId] = useState('');
  const [comment, setComment] = useState(
    '已审阅变更明细、影响范围、前置验证与审核意见，同意进入待正式发布队列（正式发布成功后方才生效）。'
  );
  const [errMsg, setErrMsg] = useState('');
  const [confirmMode, setConfirmMode] = useState<'approve' | 'reject' | null>(null);

  const candidates = useMemo(() => {
    return releases.filter((r) => {
      if (statusFilter === 'pending') {
        return r.status === '待BU总审核' && r.buApproval?.status === '待BU总审核';
      }
      return true;
    });
  }, [releases, statusFilter]);

  const activeRel = candidates.find((r) => r.id === selectedRelId) || candidates[0] || null;
  const activeReq = activeRel
    ? requests.find((rq) => rq.id === activeRel.requestId)
    : undefined;
  const activeTask = activeRel
    ? tasks.find((tk) => tk.id === activeRel.taskId)
    : undefined;

  const canHandle =
    Boolean(activeRel) &&
    activeRel!.status === '待BU总审核' &&
    activeRel!.buApproval?.status === '待BU总审核' &&
    roleDef.canBuApprove;

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Lock className="w-4 h-4 text-[#b91c1c]" />
          <span className="font-semibold text-[#222222]">BU总审核工作台（固定必经 · 不可跳过）</span>
          <span className="text-[#64748b]">
            当前角色：<strong className="text-[#222222]">{roleDef.name}</strong>（{currentUser.name}）
          </span>
        </div>

        <div className="flex items-center gap-3" role="radiogroup" aria-label="BU总审核筛选">
          {[
            { label: '待BU总审核', value: 'pending' as const },
            { label: '全部配置单据', value: 'all' as const },
          ].map((opt) => (
            <label key={opt.value} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="bu-filter"
                checked={statusFilter === opt.value}
                onChange={() => setStatusFilter(opt.value)}
                className="accent-[#2d8cf0]"
              />
              <span className={statusFilter === opt.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Mandatory V1.1 Hard Gate Banner */}
      <div className="bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2 text-xs text-[#991b1b] flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#b91c1c] shrink-0" />
        <span>
          <strong>核心审批门禁：</strong>
          BU总审核为所有配置变更的<strong>固定必经节点</strong>，不允许跳过，也不能由GM审核替代。审核通过后进入【<strong>待正式发布</strong>】，必须由配置开发人员正式发布成功后才生效并发送「发布结果通知」。
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left Queue */}
        <div className="xl:col-span-4 bg-white border border-[#dce4ec] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#3a95e7] text-white font-medium text-xs">
            BU总审核队列（{candidates.length}）
          </div>
          <div className="divide-y divide-[#e6ecf2]">
            {candidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748b]">
                当前暂无待BU总审核单据
              </div>
            ) : (
              candidates.map((rel) => {
                const isSelected = activeRel?.id === rel.id;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => setSelectedRelId(rel.id)}
                    className={`w-full text-left p-3 text-xs transition-colors ${
                      isSelected ? 'bg-[#fff9db]' : 'hover:bg-[#edf5ff]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular font-semibold text-[#222222]">
                        {rel.requestId}
                      </span>
                      <StatusTag status={rel.buApproval?.status || '待BU总审核'} />
                    </div>
                    <div className="font-medium text-[#222222] mt-1 line-clamp-1">
                      {rel.configNameSummary}
                    </div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      {rel.projectName} · 商务：{rel.commercialReview.status} · GM：{rel.gmApproval.status}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail & BU Decision */}
        <div className="xl:col-span-8 bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
          {!activeRel ? (
            <div className="py-12 text-center text-[#64748b]">请选择左侧待BU总审核单据查看详情</div>
          ) : (
            <>
              <EpointSectionHeader
                index="01"
                title={`BU总审核单据：${activeRel.requestId}（${activeRel.projectName}）`}
                rightExtra={<StatusTag status={activeRel.buApproval?.status || '待BU总审核'} />}
              />

              {activeReq && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#f8fafd] border border-[#dce4ec] p-3">
                    <div>
                      <span className="text-[#64748b]">OA需求单号</span>
                      <div className="font-mono-tabular font-medium text-[#222222] mt-0.5">
                        {activeReq.oaRequestNo}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">申请人 / 平台</span>
                      <div className="font-medium text-[#222222] mt-0.5">
                        {activeReq.applicant} · {activeReq.relatedCa}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">最高风险等级</span>
                      <div className="mt-0.5">
                        <RiskTag level={activeReq.highestRiskLevel} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[#64748b]">原申请单</span>
                      <div className="mt-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenRequestDetail(activeReq.id)}
                          className="text-[#2d8cf0] hover:underline font-mono-tabular"
                        >
                          {activeReq.id} 查看全貌
                        </button>
                      </div>
                    </div>
                    <div className="col-span-2 md:col-span-4 text-[#334155]">
                      <span className="text-[#64748b]">影响范围与风险说明：</span>
                      {activeReq.impactScope}；{activeReq.impactAssessment.riskDescription}
                    </div>
                  </div>

                  {/* Config Before / After Table */}
                  <div className="overflow-x-auto border border-[#dce4ec]">
                    <table className="epoint-table">
                      <thead>
                        <tr>
                          <th>配置项名称 / 编码</th>
                          <th>风险等级</th>
                          <th>变更前值</th>
                          <th>变更后值</th>
                          <th>变更原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeReq.items.map((it) => (
                          <tr key={it.configId}>
                            <td>
                              <div className="font-medium text-[#222222]">{it.configName}</div>
                              <div className="text-[11px] font-mono-tabular text-[#64748b]">{it.configCode}</div>
                            </td>
                            <td className="whitespace-nowrap">
                              <RiskTag level={it.riskLevel} />
                            </td>
                            <td className="text-[#64748b]">{it.beforeValue}</td>
                            <td className="font-semibold text-[#2d8cf0]">{it.afterValue}</td>
                            <td>{it.changeReason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Attachments */}
                  {activeReq.attachments.length > 0 && (
                    <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec] flex flex-wrap items-center gap-3">
                      <span className="text-[#64748b] font-medium">佐证附件（仅供查看，不自动解析）：</span>
                      {activeReq.attachments.map((att) => (
                        <span
                          key={att.id}
                          className="px-2 py-0.5 bg-white border border-[#cbd5e1] rounded-[2px] text-[#1e3a8a]"
                        >
                          [{att.category}] {att.fileName}（{att.fileSize}）
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Prior Opinions Summary */}
              <div className="space-y-2">
                <EpointSectionHeader index="02" title="前置审批与验证意见汇总" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div className="p-2.5 bg-[#ecfdf5] border border-[#a7f3d0]">
                    <div className="font-semibold text-[#15803d]">
                      开发配置自测：{activeTask?.devStatus || '自测通过'}
                    </div>
                    <div className="text-[11px] text-[#334155] mt-0.5">
                      {activeTask?.selfTest?.testerName || activeTask?.developerName || '-'} ·{' '}
                      {activeTask?.selfTest?.note || activeTask?.devConfigNote || '-'}
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#eff6ff] border border-[#bfdbfe]">
                    <div className="font-semibold text-[#1d4ed8]">
                      项目经理审核验证：{activeTask?.pmVerify.status || '验证通过'}
                    </div>
                    <div className="text-[11px] text-[#334155] mt-0.5">
                      {activeTask?.pmVerify.verifierName || '-'} ·{' '}
                      {activeTask?.pmVerify.note || activeRel.verifySummary}
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                    <div className="font-semibold text-[#222222]">
                      商务审核：{activeRel.commercialReview.status}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {activeRel.commercialReview.required
                        ? `${activeRel.commercialReview.reviewerName || '-'} · ${activeRel.commercialReview.comment || '待审'}`
                        : `跳过原因：${activeRel.commercialReview.skipReason || '不涉及价格/商务事项'}`}
                    </div>
                  </div>
                  <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                    <div className="font-semibold text-[#222222]">
                      GM审核（分公司GM）：{activeRel.gmApproval.status}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {activeRel.gmApproval.required
                        ? `${activeRel.gmApproval.gmApprovedBy || '-'} · ${activeRel.gmApproval.gmComment || '待审'}`
                        : `跳过原因：${activeRel.gmApproval.skipReason || '当前工作流未启用GM审核'}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* BU Decision Form */}
              <div className="space-y-3">
                <EpointSectionHeader index="03" title="BU总审核决策（未通过严禁正式发布）" />
                {activeRel.buApproval?.status !== '待BU总审核' ? (
                  <div className="p-3 bg-[#f8fafd] border border-[#dce4ec] space-y-1">
                    <div>
                      <strong>BU总审核结果：</strong>
                      <StatusTag status={activeRel.buApproval.status} />
                    </div>
                    <div>
                      <strong>审批人：</strong>
                      {activeRel.buApproval.approverName || '-'} ·{' '}
                      <span className="font-mono-tabular">{activeRel.buApproval.approvedAt || '-'}</span>
                    </div>
                    <div>
                      <strong>审批意见：</strong>
                      {activeRel.buApproval.comment || '无'}
                    </div>
                  </div>
                ) : !canHandle ? (
                  <div className="p-3 bg-[#fffbeb] border border-[#fde68a] text-[#b45309]">
                    当前角色「{roleDef.name}」无BU总审核权限（BU总审核不允许跳过，也不可由GM代审）。请切换为「BU总」或「系统管理员」执行。
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="font-medium text-[#222222]">
                        BU总审批意见 / 驳回原因 <span className="text-[#e04844]">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => {
                          setComment(e.target.value);
                          setErrMsg('');
                        }}
                        className="w-full p-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
                      />
                      {errMsg && <p className="text-[#e04844]">{errMsg}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!comment.trim()) {
                            setErrMsg('请填写BU总审核意见');
                            return;
                          }
                          setErrMsg('');
                          setConfirmMode('approve');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 h-7 bg-[#15803d] text-white font-medium rounded-[2px] hover:bg-[#166534]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>BU总审核通过（进入待正式发布）</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!comment.trim()) {
                            setErrMsg('驳回时请填写驳回原因');
                            return;
                          }
                          setErrMsg('');
                          setConfirmMode('reject');
                        }}
                        className="epoint-btn-danger"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>BU总审核驳回</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'approve'}
          title="确认BU总审核通过"
          message={`确认通过「${activeRel.requestId}」的BU总审核吗？注意：审核通过后单据进入【待正式发布】，在正式发布成功前不会标记为已生效，也不会发送“配置已生效”通知。`}
          confirmText="确认BU总审核通过"
          confirmTone="success"
          onConfirm={() => {
            onBuDecision({
              releaseId: activeRel.id,
              decision: 'approve',
              comment: comment.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}

      {activeRel && (
        <ConfirmModal
          open={confirmMode === 'reject'}
          title="确认BU总审核驳回"
          message={`确认驳回「${activeRel.requestId}」吗？单据将被拦截，严禁进入正式发布。`}
          confirmText="确认驳回"
          confirmTone="danger"
          onConfirm={() => {
            onBuDecision({
              releaseId: activeRel.id,
              decision: 'reject',
              comment: comment.trim(),
            });
            setConfirmMode(null);
          }}
          onCancel={() => setConfirmMode(null)}
        />
      )}
    </div>
  );
}

// =========================================================
// 4. 审批记录查询 (approval-records) — V1.1 全量9阶段链路与CSV导出
// =========================================================
export function ApprovalRecordsView({
  records,
  requests = [],
  onOpenRequestDetail,
}: {
  records: ApprovalActionRecord[];
  requests?: ApprovalRequest[];
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [caFilter, setCaFilter] = useState('');
  const [applicantFilter, setApplicantFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [timelineReqId, setTimelineReqId] = useState<string>('');

  const projectOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.projectName))),
    [records]
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const caQ = caFilter.trim().toLowerCase();
    const appQ = applicantFilter.trim().toLowerCase();
    return records.filter((r) => {
      const linkedReq = requests.find((rq) => rq.id === r.requestId);
      if (stageFilter && r.stageType !== stageFilter) return false;
      if (resultFilter && r.result !== resultFilter) return false;
      if (projectFilter && r.projectName !== projectFilter) return false;
      if (caQ && !(linkedReq?.relatedCa || '').toLowerCase().includes(caQ)) return false;
      if (appQ && !(linkedReq?.applicant || '').toLowerCase().includes(appQ)) return false;
      if (dateStart && r.handledAt.slice(0, 10) < dateStart) return false;
      if (dateEnd && r.handledAt.slice(0, 10) > dateEnd) return false;
      if (q) {
        const hit =
          r.requestId.toLowerCase().includes(q) ||
          (r.oaRequestNo || '').toLowerCase().includes(q) ||
          r.requestTitle.toLowerCase().includes(q) ||
          r.approverName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [records, requests, keyword, projectFilter, caFilter, applicantFilter, stageFilter, resultFilter, dateStart, dateEnd]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const inspectedReq = requests.find((r) => r.id === timelineReqId) || null;

  const handleExportCsv = () => {
    const headers = ['申请单号', 'OA需求单号', '标题', '项目', '阶段', '节点', '处理人', '角色', '结果', '意见说明', '处理时间'];
    const escape = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const rows = filtered.map((r) =>
      [
        r.requestId,
        r.oaRequestNo || '',
        r.requestTitle,
        r.projectName,
        r.stageType,
        r.nodeName,
        r.approverName,
        r.approverRoleLabel,
        r.result,
        r.comment,
        r.handledAt,
      ]
        .map(escape)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `标证通V1.1审批记录_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-2">
      <div className="bg-[#eff6ff] border border-[#bfdbfe] px-3.5 py-2 text-xs text-[#1e3a8a] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-[#2d8cf0] shrink-0" />
          <span>
            完整留存「开发配置自测」「项目经理审核验证」「商务审核」「GM审核」「BU总审核」实录；自动跳过的节点在9阶段时间轴中标明「已跳过」及跳过原因（BU总审核永不跳过）。
          </span>
        </div>
        <button type="button" onClick={handleExportCsv} className="epoint-btn-primary shrink-0">
          <Download className="w-3.5 h-3.5" />
          <span>导出记录</span>
        </button>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setProjectFilter('');
          setCaFilter('');
          setApplicantFilter('');
          setStageFilter('');
          setResultFilter('');
          setDateStart('');
          setDateEnd('');
          setPage(1);
        }}
        primaryFields={
          <>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">单号/OA/标题：</span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="申请单号 / OA单号 / 审批人"
                className="w-44 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">项目：</span>
              <select
                value={projectFilter}
                onChange={(e) => {
                  setProjectFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部项目</option>
                {projectOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">CA机构：</span>
              <input
                type="text"
                value={caFilter}
                onChange={(e) => {
                  setCaFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="如江苏CA"
                className="w-24 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">申请人：</span>
              <input
                type="text"
                value={applicantFilter}
                onChange={(e) => {
                  setApplicantFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="姓名"
                className="w-20 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">阶段：</span>
              <select
                aria-label="审批阶段筛选"
                value={stageFilter}
                onChange={(e) => {
                  setStageFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部阶段</option>
                <option value="开发配置自测">开发配置自测</option>
                <option value="项目经理审核验证">项目经理审核验证</option>
                <option value="商务审核">商务审核</option>
                <option value="GM审核">GM审核</option>
                <option value="BU总审核">BU总审核</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#555555]">结果：</span>
              <select
                aria-label="审批结果筛选"
                value={resultFilter}
                onChange={(e) => {
                  setResultFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部结果</option>
                <option value="自测通过">自测通过</option>
                <option value="自测不通过">自测不通过</option>
                <option value="验证通过">验证通过</option>
                <option value="验证不通过">验证不通过</option>
                <option value="审批通过">审批通过</option>
                <option value="审批驳回">审批驳回</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1">
              <span className="text-[#555555]">日期：</span>
              <input
                type="date"
                value={dateStart}
                onChange={(e) => {
                  setDateStart(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-1.5 border border-[#cfd8e3] rounded-[2px]"
              />
              <span>~</span>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => {
                  setDateEnd(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-1.5 border border-[#cfd8e3] rounded-[2px]"
              />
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
                <th>申请编号</th>
                <th>申请标题 / 项目</th>
                <th>所属阶段</th>
                <th>审批节点</th>
                <th>处理人</th>
                <th>结果</th>
                <th>意见说明</th>
                <th>处理时间</th>
                <th className="text-center">链路</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((rec, idx) => (
                <tr key={rec.id}>
                  <td className="text-center font-mono-tabular text-[#64748b]">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="font-mono-tabular whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenRequestDetail(rec.requestId)}
                      className="text-[#2d8cf0] hover:underline font-medium"
                    >
                      {rec.requestId}
                    </button>
                    {rec.oaRequestNo && (
                      <div className="text-[10.5px] text-[#64748b]">{rec.oaRequestNo}</div>
                    )}
                  </td>
                  <td>
                    <div className="font-medium text-[#222222]">{rec.requestTitle}</div>
                    <div className="text-[11px] text-[#64748b]">{rec.projectName}</div>
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe] text-[11px]">
                      {rec.stageType}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    <RiskTag level={rec.level} />
                    <div className="text-[11px] text-[#475569] mt-0.5">{rec.nodeName}</div>
                  </td>
                  <td className="whitespace-nowrap">
                    {rec.approverName}（{rec.approverRoleLabel}）
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusTag status={rec.result} />
                  </td>
                  <td className="text-[#334155] max-w-xs">{rec.comment}</td>
                  <td className="font-mono-tabular text-[#475569] whitespace-nowrap">
                    {rec.handledAt}
                  </td>
                  <td className="text-center whitespace-nowrap">
                    {requests.some((rq) => rq.id === rec.requestId) && (
                      <button
                        type="button"
                        onClick={() => setTimelineReqId(rec.requestId)}
                        className="inline-flex items-center gap-1 text-[#2d8cf0] hover:underline"
                      >
                        <GitBranch className="w-3 h-3" />
                        <span>9阶段日志</span>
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

      {inspectedReq && (
        <div
          className="fixed inset-0 z-[75] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="9阶段流程审计详情"
        >
          <div className="bg-white w-full max-w-2xl border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <span className="font-medium text-sm">
                V1.1 九阶段全流程实录：{inspectedReq.id}（{inspectedReq.oaRequestNo}）
              </span>
              <button
                type="button"
                onClick={() => setTimelineReqId('')}
                aria-label="关闭9阶段审计窗口"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-y-auto space-y-2">
              {inspectedReq.stageTimeline.map((ev, idx) => (
                <div
                  key={ev.stageKey}
                  className={`p-2.5 border rounded-[2px] ${
                    ev.status === 'skipped'
                      ? 'bg-[#f8fafc] border-dashed border-[#cbd5e1] text-[#64748b]'
                      : ev.status === 'completed'
                        ? 'bg-[#ecfdf5] border-[#a7f3d0]'
                        : ev.status === 'current'
                          ? 'bg-[#eff6ff] border-[#2d8cf0]'
                          : ev.status === 'rejected' || ev.status === 'failed'
                            ? 'bg-[#fef2f2] border-[#fecaca]'
                            : 'bg-white border-[#dce4ec]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#222222]">
                      {idx + 1}. {ev.stageName}
                      {ev.stageKey === 'bu_approval' && (
                        <span className="ml-1.5 text-[10.5px] text-[#b91c1c] font-medium">
                          [固定必经]
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-medium">
                      {ev.status === 'completed'
                        ? '已完成'
                        : ev.status === 'current'
                          ? '当前阶段'
                          : ev.status === 'skipped'
                            ? '已跳过'
                            : ev.status === 'rejected'
                              ? '已驳回'
                              : ev.status === 'failed'
                                ? '失败'
                                : '待流转'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    负责人：{ev.assigneeName}（{ev.roleLabel}）
                    {ev.handledAt ? ` · ${ev.handledAt}` : ''}
                  </div>
                  {ev.skipReason && (
                    <div className="text-[11px] text-[#64748b] mt-0.5">跳过原因：{ev.skipReason}</div>
                  )}
                  {ev.comment && (
                    <div className="text-[11px] text-[#222222] mt-0.5">意见/说明：{ev.comment}</div>
                  )}
                </div>
              ))}
            </div>
            <div className="px-4 py-2 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = inspectedReq.id;
                  setTimelineReqId('');
                  onOpenRequestDetail(id);
                }}
                className="epoint-btn-primary"
              >
                查看申请单全貌
              </button>
              <button
                type="button"
                onClick={() => setTimelineReqId('')}
                className="epoint-btn-default"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

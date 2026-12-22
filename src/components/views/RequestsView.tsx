import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FilePlus2,
  FileText,
  GitBranch,
  Lock,
  Phone,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ApprovalLevelRule,
  ApprovalRequest,
  AuditLogEntry,
  ConfigCategory,
  ConfigItem,
  OaDemandRecord,
  PageKey,
  RequestAttachmentItem,
  RequestConfigChangeItem,
  RequestStatus,
  RiskLevel,
  RoleDefinition,
  SystemUser,
  WorkflowTemplate,
} from '../../types/prototype';
import { PROJECT_OPTIONS } from '../../data/prototypeSeed';
import {
  buildApprovalFlow,
  buildInitialStageTimeline,
  computeHighestRiskLevel,
  DEFAULT_ROLE_ASSIGNEE,
  matchWorkflowTemplate,
  nowTimestamp,
  resolveWorkflowPlan,
  validateNewRequestItems,
} from '../../utils/workflowEngine';
import {
  ConfirmModal,
  DataSourceTag,
  EpointSearchBar,
  EpointSectionHeader,
  PaginationBar,
  RiskTag,
  StatusTag,
} from '../common/SharedUI';
import { EpointFlowModal } from '../common/EpointModals';

const ALL_STATUSES: RequestStatus[] = [
  '待提交',
  '审批中',
  '开发配置自测中',
  '待项目经理验证',
  '待商务审核',
  '待GM审核',
  '待BU总审核',
  '待正式发布',
  '发布中',
  '已发布/已生效',
  '已驳回',
  '发布失败',
  '紧急变更处理中',
  '已撤销',
];

export function RequestListView({
  requests,
  categories,
  roleDef,
  initialStatusFilter,
  onNewRequest,
  onViewDetail,
  onOpenDetailModal,
  onEditDraft,
  onWithdraw,
  onDeleteDraft,
}: {
  requests: ApprovalRequest[];
  categories: ConfigCategory[];
  roleDef: RoleDefinition;
  initialStatusFilter?: RequestStatus | '';
  onNewRequest: () => void;
  onViewDetail: (reqId: string) => void;
  onOpenDetailModal?: (reqId: string) => void;
  onEditDraft: (req: ApprovalRequest) => void;
  onWithdraw: (reqId: string) => void;
  onDeleteDraft: (reqId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [applicantKeyword, setApplicantKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || '');
  const [riskFilter, setRiskFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');
  const [dateFrom, setDateFrom] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedRowId, setSelectedRowId] = useState<string>('');

  const [withdrawTarget, setWithdrawTarget] = useState<ApprovalRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApprovalRequest | null>(null);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const aq = applicantKeyword.trim().toLowerCase();
    return requests
      .filter((r) => {
        if (q) {
          const hit =
            r.id.toLowerCase().includes(q) ||
            (r.oaRequestNo || '').toLowerCase().includes(q) ||
            r.title.toLowerCase().includes(q) ||
            r.projectName.toLowerCase().includes(q) ||
            r.applicant.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (aq && !r.applicant.toLowerCase().includes(aq)) return false;
        if (statusFilter && r.status !== statusFilter) return false;
        if (riskFilter && r.highestRiskLevel !== riskFilter) return false;
        if (categoryFilter && !r.categorySummary.includes(categoryFilter)) return false;
        if (projectFilter && r.projectName !== projectFilter) return false;
        if (sourceFilter && r.source !== sourceFilter) return false;
        if (dateFrom && r.submittedAt.slice(0, 10) < dateFrom) return false;
        return true;
      })
      .sort((a, b) =>
        sortOrder === 'desc'
          ? b.submittedAt.localeCompare(a.submittedAt)
          : a.submittedAt.localeCompare(b.submittedAt)
      );
  }, [
    requests,
    keyword,
    applicantKeyword,
    statusFilter,
    riskFilter,
    categoryFilter,
    projectFilter,
    sourceFilter,
    dateFrom,
    sortOrder,
  ]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setKeyword('');
    setApplicantKeyword('');
    setStatusFilter('');
    setRiskFilter('');
    setCategoryFilter('');
    setProjectFilter('');
    setSourceFilter('');
    setDateFrom('');
    setPage(1);
  };

  const openInspect = (reqId: string) => {
    setSelectedRowId(reqId);
    if (onOpenDetailModal) {
      onOpenDetailModal(reqId);
    } else {
      onViewDetail(reqId);
    }
  };

  const quickRadioStatuses: Array<{ label: string; value: string }> = [
    { label: '全部', value: '' },
    { label: '开发配置自测中', value: '开发配置自测中' },
    { label: '待PM验证', value: '待项目经理验证' },
    { label: '待商务审核', value: '待商务审核' },
    { label: '待GM审核', value: '待GM审核' },
    { label: '待BU总审核', value: '待BU总审核' },
    { label: '待正式发布', value: '待正式发布' },
    { label: '已发布/已生效', value: '已发布/已生效' },
  ];

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {roleDef.canApply && (
            <button type="button" onClick={onNewRequest} className="epoint-btn-primary">
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新建配置申请</span>
            </button>
          )}
          <button
            type="button"
            disabled={!selectedRowId && paged.length === 0}
            onClick={() => openInspect(selectedRowId || paged[0]?.id)}
            className="epoint-btn-primary"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>查看信息</span>
          </button>
          <span className="text-[11.5px] text-[#64748b] hidden xl:inline">
            V1.1流程：OA需求登记 → 配置申请 → 开发配置自测 → 项目经理验证 → 商务(条件) → GM(条件) → BU总审核(必经) → 正式发布 → 发布结果通知
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2.5 text-xs text-[#333333]"
          role="radiogroup"
          aria-label="流程状态快速筛选"
        >
          {quickRadioStatuses.map((st) => (
            <label
              key={st.label}
              className="inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <input
                type="radio"
                name="req-quick-status"
                checked={statusFilter === st.value}
                onChange={() => {
                  setStatusFilter(st.value);
                  setPage(1);
                }}
                className="accent-[#2d8cf0]"
              />
              <span className={statusFilter === st.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {st.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={resetFilters}
        primaryFields={
          <>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555] whitespace-nowrap">申请编号/标题：</span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="输入申请编号、标题或项目搜索"
                className="w-56 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555] whitespace-nowrap">申请人姓名：</span>
              <input
                type="text"
                value={applicantKeyword}
                onChange={(e) => {
                  setApplicantKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="输入申请人姓名搜索"
                className="w-44 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
          </>
        }
        expandedFields={
          <>
            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">流程状态：</span>
              <select
                aria-label="流程状态筛选"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部状态</option>
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">风险等级：</span>
              <select
                aria-label="风险等级筛选"
                value={riskFilter}
                onChange={(e) => {
                  setRiskFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部风险等级</option>
                <option value="一级">一级（低风险）</option>
                <option value="二级">二级（中风险）</option>
                <option value="三级">三级（高风险）</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">配置分类：</span>
              <select
                aria-label="配置分类筛选"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部配置分类</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">所属项目：</span>
              <select
                aria-label="项目筛选"
                value={projectFilter}
                onChange={(e) => {
                  setProjectFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部项目</option>
                {PROJECT_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">申请来源：</span>
              <select
                aria-label="申请来源筛选"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部来源</option>
                <option value="手动新建">手动新建</option>
                <option value="版本恢复">版本恢复</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-24 text-right text-[#555555] shrink-0">提交起日：</span>
              <input
                type="date"
                aria-label="提交起始日期"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
              />
              <select
                aria-label="排序方式"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'desc' | 'asc')}
                className="w-36 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="desc">提交时间倒序</option>
                <option value="asc">提交时间升序</option>
              </select>
            </div>
          </>
        }
      />

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-8 text-center">选</th>
                <th className="w-8 text-center">序</th>
                <th className="w-[104px]">申请编号</th>
                <th className="w-[180px]">申请标题 / 所属项目</th>
                <th className="w-[115px]">工作流模板</th>
                <th>风险等级</th>
                <th>状态</th>
                <th className="w-[110px]">当前流转阶段</th>
                <th>申请人 / 验证人</th>
                <th>提交时间</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-[#64748b]">
                    未找到符合筛选条件的配置申请单
                  </td>
                </tr>
              ) : (
                paged.map((req, idx) => {
                  const canEdit =
                    roleDef.canApply && (req.status === '待提交' || req.status === '已驳回');
                  const canWithdraw =
                    roleDef.canApply && req.status === '开发配置自测中';
                  const canDelete = roleDef.canApply && req.status === '待提交';
                  const isSelected = selectedRowId === req.id;

                  return (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedRowId(req.id)}
                      className={isSelected ? 'epoint-row-highlight' : ''}
                    >
                      <td className="text-center">
                        <input
                          type="checkbox"
                          aria-label={`选择 ${req.id}`}
                          checked={isSelected}
                          onChange={() => setSelectedRowId(isSelected ? '' : req.id)}
                        />
                      </td>
                      <td className="text-center font-mono-tabular text-[#64748b]">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap">
                        <div className="font-medium text-[#222222]">{req.id}</div>
                        <div className="text-[10.5px] text-[#64748b]">{req.oaRequestNo}</div>
                      </td>
                      <td className="max-w-[180px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openInspect(req.id);
                          }}
                          title={req.title}
                          className="font-medium text-[#2d8cf0] hover:underline text-left truncate block w-full"
                        >
                          {req.title}
                        </button>
                        <div className="text-[11px] text-[#64748b] truncate" title={req.projectName}>
                          {req.projectName}
                        </div>
                      </td>
                      <td className="max-w-[115px] truncate" title={req.workflowTemplateName}>
                        {req.workflowTemplateName}
                      </td>
                      <td className="whitespace-nowrap">
                        <RiskTag level={req.highestRiskLevel} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusTag status={req.status} />
                      </td>
                      <td className="text-[#475569] max-w-[110px] truncate" title={req.currentNodeName}>
                        {req.currentNodeName}
                      </td>
                      <td className="whitespace-nowrap">
                        <div>{req.applicant}</div>
                        <div className="text-[11px] text-[#64748b]">
                          验证：{req.designatedVerifierName}
                        </div>
                      </td>
                      <td className="font-mono-tabular text-[#475569] whitespace-nowrap text-[11px]">
                        {req.submittedAt}
                      </td>
                      <td
                        className="text-center whitespace-nowrap space-x-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openInspect(req.id)}
                          className="text-[#2d8cf0] hover:underline font-medium"
                        >
                          查看
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewDetail(req.id)}
                          className="text-[#475569] hover:underline"
                        >
                          详情
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditDraft(req)}
                            className="text-[#222222] hover:underline"
                          >
                            编辑
                          </button>
                        )}
                        {canWithdraw && (
                          <button
                            type="button"
                            onClick={() => setWithdrawTarget(req)}
                            className="text-[#b45309] hover:underline"
                          >
                            撤回
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(req)}
                            className="text-[#e04844] hover:underline"
                          >
                            删除
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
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

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="确认撤回配置申请"
        message={`确认撤回申请单「${withdrawTarget?.id} - ${withdrawTarget?.title}」吗？撤回后流程将终止并记入操作日志。`}
        confirmText="确认撤回"
        confirmTone="danger"
        onConfirm={() => {
          if (withdrawTarget) onWithdraw(withdrawTarget.id);
          setWithdrawTarget(null);
        }}
        onCancel={() => setWithdrawTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="确认删除草稿"
        message={`确认删除草稿单「${deleteTarget?.id}」吗？删除后不可恢复。`}
        confirmText="确认删除"
        confirmTone="danger"
        onConfirm={() => {
          if (deleteTarget) onDeleteDraft(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function NewRequestWizardView({
  editingRequest,
  configItems,
  workflowTemplates,
  levelRules,
  oaDemands = [],
  initialOaDemandNo = '',
  currentUser,
  onSaveDraft,
  onSubmitRequest,
  onCancel,
}: {
  editingRequest: ApprovalRequest | null;
  configItems: ConfigItem[];
  workflowTemplates: WorkflowTemplate[];
  levelRules: ApprovalLevelRule[];
  oaDemands?: OaDemandRecord[];
  initialOaDemandNo?: string;
  currentUser: SystemUser;
  onSaveDraft: (req: ApprovalRequest, replaceId?: string) => void;
  onSubmitRequest: (req: ApprovalRequest, replaceId?: string) => void;
  onCancel: () => void;
}) {
  const initialMatchedOa = useMemo(() => {
    if (editingRequest?.oaRequestNo) {
      return oaDemands.find((d) => d.oaRequestNo === editingRequest.oaRequestNo);
    }
    if (initialOaDemandNo) {
      return oaDemands.find((d) => d.oaRequestNo === initialOaDemandNo);
    }
    return oaDemands.find((d) => d.status === '待产品发起申请') || oaDemands[0];
  }, [editingRequest, initialOaDemandNo, oaDemands]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [oaRequestNo, setOaRequestNo] = useState(
    editingRequest?.oaRequestNo || initialOaDemandNo || initialMatchedOa?.oaRequestNo || ''
  );
  const [title, setTitle] = useState(
    editingRequest?.title ||
      (initialOaDemandNo && initialMatchedOa ? initialMatchedOa.demandTitle : '')
  );
  const [projectName, setProjectName] = useState(
    editingRequest?.projectName || initialMatchedOa?.projectName || PROJECT_OPTIONS[0]
  );
  const [platformName, setPlatformName] = useState(
    editingRequest?.platformName || initialMatchedOa?.platformName || PROJECT_OPTIONS[0]
  );
  const [relatedCa, setRelatedCa] = useState(
    editingRequest?.relatedCa || initialMatchedOa?.relatedCa || '国信CA、江苏CA'
  );
  const [requestType, setRequestType] = useState<ApprovalRequest['requestType']>(
    editingRequest?.requestType || '普通配置变更'
  );
  const [workflowTemplateId, setWorkflowTemplateId] = useState<string>(
    editingRequest?.workflowTemplateId ||
      workflowTemplates.find((t) => t.status === '启用')?.id ||
      workflowTemplates[0]?.id ||
      ''
  );
  const [involvesPricingOrBusiness, setInvolvesPricingOrBusiness] = useState<boolean>(
    editingRequest?.involvesPricingOrBusiness ??
      (initialOaDemandNo ? Boolean(initialMatchedOa?.involvesPricingOrBusiness) : false)
  );
  const [involvesContractOrProfitShare, setInvolvesContractOrProfitShare] = useState<boolean>(
    editingRequest?.involvesContractOrProfitShare ?? false
  );
  const [businessScenario, setBusinessScenario] = useState<string>(
    editingRequest?.businessScenario || '常规业务参数调整'
  );
  const [opsMatters, setOpsMatters] = useState({
    contract: editingRequest?.opsMatters?.contract ?? false,
    profitShare: editingRequest?.opsMatters?.profitShare ?? false,
    payee: editingRequest?.opsMatters?.payee ?? false,
    settlement: editingRequest?.opsMatters?.settlement ?? false,
    verifyContent: editingRequest?.opsMatters?.verifyContent || '',
  });
  const [designatedVerifierName, setDesignatedVerifierName] = useState(
    editingRequest?.designatedVerifierName ||
      initialMatchedOa?.pmName ||
      DEFAULT_ROLE_ASSIGNEE.project_manager
  );
  const [designatedVerifierPhone, setDesignatedVerifierPhone] = useState(
    editingRequest?.designatedVerifierPhone || initialMatchedOa?.pmPhone || '13812345678'
  );

  const [plannedTime, setPlannedTime] = useState(
    editingRequest?.plannedTime ||
      (initialMatchedOa?.expectedLaunchDate ? `${initialMatchedOa.expectedLaunchDate} 20:00` : '2026-12-18 20:00')
  );
  const [contact, setContact] = useState(editingRequest?.contact || currentUser.phone);
  const [background, setBackground] = useState(
    editingRequest?.background || (initialOaDemandNo && initialMatchedOa ? initialMatchedOa.demandSummary : '')
  );
  const [reason, setReason] = useState(
    editingRequest?.reason || (initialOaDemandNo && initialMatchedOa ? initialMatchedOa.demandSummary : '')
  );
  const [impactScope, setImpactScope] = useState(
    editingRequest?.impactScope || '客户端登录与CA业务办理'
  );

  const [selectedItems, setSelectedItems] = useState<RequestConfigChangeItem[]>(
    editingRequest?.items || []
  );

  const [impactAssessment, setImpactAssessment] = useState(
    editingRequest?.impactAssessment || {
      affectsClientBusiness: true,
      affectsCertHandling: false,
      affectsSealAndCa: false,
      affectsFinanceOrContract: false,
      affectsOtherSystems: false,
      needsNotification: true,
      riskDescription: '变更配置前已评估客户端及现网运行兼容性。',
      rollbackPlan: '保留原配置值快照，如验证异常可发起回退操作。',
      testVerificationPlan: '执行后在测试环境按自测与PM 5项验证清单逐项核验。',
    }
  );

  const [attachments, setAttachments] = useState<RequestAttachmentItem[]>(
    editingRequest?.attachments || []
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [showOpsGuardNotice, setShowOpsGuardNotice] = useState(false);

  const highestRisk: RiskLevel = useMemo(
    () => computeHighestRiskLevel(selectedItems),
    [selectedItems]
  );

  const matchedTemplate = useMemo(
    () =>
      matchWorkflowTemplate({
        templates: workflowTemplates,
        preferredTemplateId: workflowTemplateId,
        involvesPricingOrBusiness,
        requestType,
      }),
    [workflowTemplates, workflowTemplateId, involvesPricingOrBusiness, requestType]
  );

  const resolvedPlan = useMemo(
    () =>
      resolveWorkflowPlan({
        template: matchedTemplate,
        involvesPricingOrBusiness,
        involvesContractOrProfitShare,
        highestRiskLevel: highestRisk,
      }),
    [matchedTemplate, involvesPricingOrBusiness, involvesContractOrProfitShare, highestRisk]
  );

  const matchedFlow = useMemo(
    () => buildApprovalFlow(highestRisk, resolvedPlan, levelRules),
    [highestRisk, resolvedPlan, levelRules]
  );

  const previewTimeline = useMemo(
    () =>
      buildInitialStageTimeline({
        plan: resolvedPlan,
        pmName: designatedVerifierName || DEFAULT_ROLE_ASSIGNEE.project_manager,
        oaRequestNo,
        applicant: editingRequest?.applicant || currentUser.name,
        developerName: DEFAULT_ROLE_ASSIGNEE.developer,
        designatedVerifierName: designatedVerifierName || DEFAULT_ROLE_ASSIGNEE.project_manager,
        submittedAt: nowTimestamp(),
        submitted: true,
      }),
    [resolvedPlan, oaRequestNo, editingRequest, currentUser.name, designatedVerifierName]
  );

  const applySelectedOaDemand = (selectedNo: string) => {
    setOaRequestNo(selectedNo);
    const matched = oaDemands.find((d) => d.oaRequestNo === selectedNo);
    if (matched) {
      setProjectName(matched.projectName);
      setPlatformName(matched.platformName);
      setRelatedCa(matched.relatedCa);
      setDesignatedVerifierName(matched.pmName);
      setDesignatedVerifierPhone(matched.pmPhone);
      setInvolvesPricingOrBusiness(matched.involvesPricingOrBusiness);
      if (!title.trim()) setTitle(matched.demandTitle);
      if (!reason.trim()) setReason(matched.demandSummary);
      if (!background.trim()) setBackground(matched.demandSummary);
      if (matched.expectedLaunchDate) setPlannedTime(`${matched.expectedLaunchDate} 20:00`);
    }
  };

  const toggleConfigItem = (cfg: ConfigItem) => {
    if (cfg.dataSource === '运营对账平台' || !cfg.allowChangeRequest) {
      setShowOpsGuardNotice(true);
      return;
    }
    const exists = selectedItems.some((i) => i.configId === cfg.id);
    if (exists) {
      setSelectedItems((prev) => prev.filter((i) => i.configId !== cfg.id));
    } else {
      const nextVal =
        cfg.options && cfg.options.length > 1
          ? cfg.options.find((o) => o !== cfg.currentValue) || cfg.defaultValue
          : cfg.currentValue;
      setSelectedItems((prev) => [
        ...prev,
        {
          configId: cfg.id,
          configCode: cfg.code,
          configName: cfg.name,
          categoryName: cfg.categoryName,
          riskLevel: cfg.riskLevel,
          affectsClient: cfg.affectsClient,
          dataSource: cfg.dataSource,
          beforeValue: cfg.currentValue,
          afterValue: nextVal,
          changeReason: reason || '按项目需求进行参数优化调整',
          impactNote: cfg.affectsClient ? '影响客户端功能，须经测试验证' : '管理端参数调整',
        },
      ]);
      if (cfg.categoryId === 'cat-finance') {
        setInvolvesPricingOrBusiness(true);
      }
    }
    setErrorMsg('');
  };

  const updateItemField = (
    configId: string,
    field: 'afterValue' | 'changeReason' | 'impactNote',
    val: string
  ) => {
    setSelectedItems((prev) =>
      prev.map((it) => (it.configId === configId ? { ...it, [field]: val } : it))
    );
    setErrorMsg('');
  };

  const addMockAttachment = (category: RequestAttachmentItem['category']) => {
    const sampleNames: Record<RequestAttachmentItem['category'], string> = {
      '项目接入信息确认表V4.3': `${projectName}_项目接入信息确认表V4.3.docx`,
      需求说明: `${projectName}_配置变更需求说明.docx`,
      测试报告: `${projectName}_功能联调与测试报告.pdf`,
      商务确认材料: `${projectName}_三方商务确认函.pdf`,
      价格依据材料: `${projectName}_收费标准物价依据说明.pdf`,
      普通附件: '补充说明截图.png',
    };
    setAttachments((prev) => [
      ...prev,
      {
        id: `att-${Date.now()}`,
        category,
        fileName: sampleNames[category],
        fileSize: '512 KB',
        uploaderName: currentUser.name,
        uploadedAt: nowTimestamp(),
        note: '普通附件（仅保留文件留痕，无AI解析）',
      },
    ]);
  };

  const buildPayload = (isDraft: boolean): ApprovalRequest => {
    const ts = nowTimestamp();
    const anyOps =
      opsMatters.contract ||
      opsMatters.profitShare ||
      opsMatters.payee ||
      opsMatters.settlement ||
      involvesContractOrProfitShare;
    return {
      id: editingRequest?.id || `CFG-${Date.now().toString().slice(-6)}`,
      oaRequestNo: oaRequestNo.trim() || `OA-REQ-${Date.now().toString().slice(-6)}`,
      title: title.trim() || `${projectName} - 配置变更申请`,
      projectName,
      platformName: platformName.trim() || projectName,
      relatedCa: relatedCa.trim() || '国信CA',
      businessScenario: businessScenario.trim() || '常规业务参数调整',
      applicant: editingRequest?.applicant || currentUser.name,
      applicantAccount: editingRequest?.applicantAccount || currentUser.account,
      contact,
      requestType,
      involvesPricingOrBusiness,
      involvesContractOrProfitShare: anyOps,
      opsMatters: anyOps ? { ...opsMatters } : undefined,
      contractValidationStatus: anyOps ? '待运营核实' : '不涉及运营核实事项',
      workflowTemplateId: matchedTemplate.id,
      workflowTemplateName: matchedTemplate.name,
      designatedVerifierName: designatedVerifierName.trim() || DEFAULT_ROLE_ASSIGNEE.project_manager,
      designatedVerifierPhone: designatedVerifierPhone.trim() || '13812345678',
      plannedTime,
      background: background.trim() || '按业务与项目运行需要申请调整配置参数。',
      reason: reason.trim() || '优化客户端使用体验及业务合规性。',
      impactScope,
      source: editingRequest?.source || '手动新建',
      sourceVersionId: editingRequest?.sourceVersionId,
      items: selectedItems,
      highestRiskLevel: highestRisk,
      categorySummary:
        Array.from(new Set(selectedItems.map((i) => i.categoryName))).join('、') ||
        '客户端业务影响类',
      status: isDraft ? '待提交' : '开发配置自测中',
      currentNodeName: isDraft ? '待提交（草稿）' : '开发配置自测（测试环境实施与自测）',
      approvalFlow: matchedFlow,
      stageTimeline: buildInitialStageTimeline({
        plan: resolvedPlan,
        pmName: designatedVerifierName.trim() || DEFAULT_ROLE_ASSIGNEE.project_manager,
        oaRequestNo: oaRequestNo.trim(),
        applicant: editingRequest?.applicant || currentUser.name,
        developerName: DEFAULT_ROLE_ASSIGNEE.developer,
        designatedVerifierName: designatedVerifierName.trim() || DEFAULT_ROLE_ASSIGNEE.project_manager,
        submittedAt: ts,
        submitted: !isDraft,
      }),
      impactAssessment,
      attachments,
      submittedAt: ts,
      updatedAt: ts,
      opsSyncStatus: anyOps ? '待提交后通过OA通知运营中心对账专员' : '不涉及运营核实事项',
    };
  };

  const handleNext = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!oaRequestNo.trim()) {
        setErrorMsg('请关联或输入有效的 OA需求单号（需先在OA完成需求登记）');
        return;
      }
      if (!title.trim()) {
        setErrorMsg('请填写配置申请标题');
        return;
      }
      if (!designatedVerifierName.trim() || !designatedVerifierPhone.trim()) {
        setErrorMsg('请填写指定项目经理验证人姓名与绑定手机号');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const check = validateNewRequestItems(selectedItems);
      if (!check.valid) {
        setErrorMsg(check.error || '请完善配置项变更信息');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!impactAssessment.rollbackPlan.trim()) {
        setErrorMsg('请填写回退方案');
        return;
      }
      setStep(4);
    }
  };

  const handleSaveDraftClick = () => {
    const payload = buildPayload(true);
    onSaveDraft(payload, editingRequest?.id);
  };

  const handleSubmitClick = () => {
    if (!oaRequestNo.trim()) {
      setErrorMsg('请关联或输入有效的 OA需求单号');
      setStep(1);
      return;
    }
    if (!title.trim()) {
      setErrorMsg('请填写配置申请标题');
      setStep(1);
      return;
    }
    if (!designatedVerifierPhone.trim()) {
      setErrorMsg('请填写指定验证人绑定手机号');
      setStep(1);
      return;
    }
    const check = validateNewRequestItems(selectedItems);
    if (!check.valid) {
      setErrorMsg(check.error || '请完善配置项信息');
      setStep(2);
      return;
    }
    const payload = buildPayload(false);
    onSubmitRequest(payload, editingRequest?.id);
  };

  const stepLabels = [
    { num: 1 as const, label: '1. 基本信息与工作流策略' },
    { num: 2 as const, label: '2. 配置项与目标值' },
    { num: 3 as const, label: '3. 影响评估与验证计划' },
    { num: 4 as const, label: '4. 佐证附件与路线确认' },
  ];

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#dce4ec] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="epoint-btn-default"
            aria-label="返回申请列表"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <div>
            <h1 className="text-sm font-bold text-[#222222]">
              {editingRequest ? `编辑配置申请（${editingRequest.id}）` : '新建配置申请'}
            </h1>
            <p className="text-xs text-[#64748b]">
              按所选工作流与是否涉及价格/商务事项自动编排流程节点 · 运营平台合同数据仅支持只读核验
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <RiskTag level={highestRisk} />
          <span className="text-xs text-[#64748b]">
            已选 <strong className="text-[#222222]">{selectedItems.length}</strong> 项
          </span>
        </div>
      </div>

      <div className="bg-white border border-[#dce4ec] px-3.5 py-2.5 grid grid-cols-2 md:grid-cols-4 gap-2">
        {stepLabels.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`px-3 py-2 rounded-[2px] text-xs font-medium text-left border transition-colors ${
              step === s.num
                ? 'bg-[#eff6ff] border-[#2d8cf0] text-[#1d4ed8]'
                : step > s.num
                  ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#15803d]'
                  : 'bg-[#f8fafc] border-[#dce4ec] text-[#475569]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-[#fef2f2] border border-[#fecaca] text-[#c93632] text-xs flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {showOpsGuardNotice && (
        <div className="px-4 py-2.5 bg-[#fffbeb] border border-[#fde68a] text-[#b45309] text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              该配置项来源于「运营对账平台」（合同、分润比例、收款方等财务结算信息），在标证通管理端仅支持只读展示，禁止发起修改申请。
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowOpsGuardNotice(false)}
            className="text-xs underline shrink-0"
          >
            知道了
          </button>
        </div>
      )}

      <div className="bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="md:col-span-2 p-3 bg-[#f0f7ff] border border-[#bfdbfe] rounded-[2px] grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium text-[#1e3a8a]">
                    关联OA需求单（选择后自动回填项目与PM信息） <span className="text-[#e04844]">*</span>
                  </label>
                  <select
                    aria-label="选择OA需求单"
                    value={oaDemands.some((d) => d.oaRequestNo === oaRequestNo) ? oaRequestNo : ''}
                    onChange={(e) => {
                      if (e.target.value) applySelectedOaDemand(e.target.value);
                    }}
                    className="w-full h-8 px-2.5 border border-[#93c5fd] rounded-[2px] bg-white"
                  >
                    <option value="">-- 手动输入或选择已登记的OA需求 --</option>
                    {oaDemands.map((d) => (
                      <option key={d.id} value={d.oaRequestNo}>
                        {d.oaRequestNo} | {d.demandTitle}（{d.status}）
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-[#1e3a8a]">
                    OA需求单号 <span className="text-[#e04844]">*</span>
                  </label>
                  <input
                    type="text"
                    value={oaRequestNo}
                    onChange={(e) => setOaRequestNo(e.target.value)}
                    placeholder="如：OA-REQ-20260412-001"
                    className="w-full h-8 px-2.5 border border-[#93c5fd] rounded-[2px] bg-white font-mono-tabular"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="font-medium text-[#222222]">
                  申请标题 <span className="text-[#e04844]">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例：南通市公共资源交易平台（新系统） - 扫码登录与互认策略调整"
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">所属项目 *</label>
                <select
                  value={projectName}
                  onChange={(e) => {
                    setProjectName(e.target.value);
                    setPlatformName(e.target.value);
                  }}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  {PROJECT_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">所属平台名称 *</label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">申请类型 *</label>
                <select
                  value={requestType}
                  onChange={(e) => {
                    const nextType = e.target.value as ApprovalRequest['requestType'];
                    setRequestType(nextType);
                    if (nextType === '价格/收费配置变更') {
                      setInvolvesPricingOrBusiness(true);
                    }
                  }}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  <option value="普通配置变更">普通配置变更</option>
                  <option value="新项目接入">新项目接入</option>
                  <option value="价格/收费配置变更">价格/收费配置变更</option>
                  <option value="历史版本恢复">历史版本恢复</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">关联 CA 机构</label>
                <input
                  type="text"
                  value={relatedCa}
                  onChange={(e) => setRelatedCa(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">适用工作流模板 *</label>
                <select
                  value={workflowTemplateId}
                  onChange={(e) => setWorkflowTemplateId(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  {workflowTemplates
                    .filter((t) => t.status === '启用')
                    .map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">期望生效时间</label>
                <input
                  type="text"
                  value={plannedTime}
                  onChange={(e) => setPlannedTime(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#2d8cf0]" />
                  <span>指定项目经理验证人 *</span>
                </label>
                <input
                  type="text"
                  value={designatedVerifierName}
                  onChange={(e) => setDesignatedVerifierName(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#222222]">指定验证人绑定手机号 *</label>
                <input
                  type="text"
                  value={designatedVerifierPhone}
                  onChange={(e) => setDesignatedVerifierPhone(e.target.value)}
                  placeholder="用于项目经理验证任务绑定校验"
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="font-medium text-[#222222]">业务场景</label>
                <input
                  type="text"
                  value={businessScenario}
                  onChange={(e) => setBusinessScenario(e.target.value)}
                  placeholder="如：年度收费政策调整、新项目首次接入、登录页扫码入口优化"
                  className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>

              <div className="md:col-span-2 space-y-2.5 pt-1">
                <label className="flex items-center gap-2 p-2.5 border border-[#dce4ec] bg-[#f8fafd] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={involvesPricingOrBusiness}
                    onChange={(e) => setInvolvesPricingOrBusiness(e.target.checked)}
                    className="accent-[#2d8cf0]"
                  />
                  <span>
                    <strong className="text-[#222222]">是否涉及价格、收费标准或其他商务约定</strong>
                    <div className="text-[11px] text-[#64748b]">
                      勾选后系统自动触发「商务审核」条件节点；无论是否勾选，「BU总审核」均为固定必经
                    </div>
                  </span>
                </label>

                <div className="p-3 border border-[#dce4ec] bg-[#f8fafd] space-y-2">
                  <div className="font-medium text-[#222222]">
                    涉及运营核实事项（勾选后提交申请时将通过OA通知运营中心对账专员，不建设/不直连运营对账平台）
                  </div>
                  <div className="flex flex-wrap gap-4">
                    {[
                      { k: 'contract' as const, label: '合同' },
                      { k: 'profitShare' as const, label: '分润' },
                      { k: 'payee' as const, label: '收款方' },
                      { k: 'settlement' as const, label: '结算' },
                    ].map((it) => (
                      <label key={it.k} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={opsMatters[it.k]}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setOpsMatters((prev) => {
                              const next = { ...prev, [it.k]: checked };
                              setInvolvesContractOrProfitShare(
                                next.contract || next.profitShare || next.payee || next.settlement
                              );
                              return next;
                            });
                          }}
                          className="accent-[#2d8cf0]"
                        />
                        <span>{it.label}</span>
                      </label>
                    ))}
                  </div>
                  {(opsMatters.contract ||
                    opsMatters.profitShare ||
                    opsMatters.payee ||
                    opsMatters.settlement) && (
                    <div className="pt-1">
                      <label className="block text-[11px] text-[#475569] mb-1">
                        需运营核实内容
                      </label>
                      <textarea
                        rows={2}
                        value={opsMatters.verifyContent}
                        onChange={(e) =>
                          setOpsMatters((prev) => ({ ...prev, verifyContent: e.target.value }))
                        }
                        placeholder="请填写需要运营中心对账专员线下核实的合同/分润/收款方/结算事项说明..."
                        className="w-full p-2 border border-[#cfd8e3] bg-white rounded-[2px]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="font-medium text-[#222222]">变更背景与业务原因 *</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="请说明配置变更背景、业务诉求及对应合同依据..."
                  className="w-full p-2.5 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
            </div>

            {/* Live Workflow Path Preview */}
            <div className="p-3 bg-[#eff6ff] border border-[#bfdbfe] space-y-2">
              <div className="font-semibold text-[#1e3a8a]">
                当前匹配工作流（{matchedTemplate.name}）实时流转路线预览：
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {previewTimeline.map((st, idx) => (
                  <React.Fragment key={st.stageKey}>
                    <div
                      className={`px-2.5 py-1 border rounded-[2px] text-[11px] ${
                        st.status === 'skipped'
                          ? 'bg-[#f8fafc] border-dashed border-[#cbd5e1] text-[#64748b]'
                          : 'bg-white border-[#93c5fd] text-[#222222] font-medium'
                      }`}
                    >
                      {st.stageName}
                      {st.status === 'skipped' ? '（自动跳过）' : ''}
                    </div>
                    {idx < previewTimeline.length - 1 && (
                      <span className="text-[#2d8cf0] font-bold">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#222222] mb-2">
                选择变更配置项（点击勾选可编辑配置；「运营对账平台」数据仅限只读核验）
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {configItems
                  .filter((c) => c.status === '启用')
                  .map((cfg) => {
                    const isSelected = selectedItems.some((s) => s.configId === cfg.id);
                    const isReadOnlyExternal =
                      cfg.dataSource === '运营对账平台' || !cfg.allowChangeRequest;
                    return (
                      <button
                        key={cfg.id}
                        type="button"
                        onClick={() => toggleConfigItem(cfg)}
                        className={`p-3 rounded-[2px] border text-left transition-colors ${
                          isReadOnlyExternal
                            ? 'bg-[#f8fafc] border-[#dce4ec] opacity-80 cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#eff6ff] border-[#2d8cf0]'
                              : 'bg-white border-[#dce4ec] hover:bg-[#f8fafd]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#222222] truncate">{cfg.name}</span>
                          <RiskTag level={cfg.riskLevel} />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#64748b]">
                          <span className="font-mono-tabular">{cfg.code}</span>
                          <DataSourceTag source={cfg.dataSource} />
                        </div>
                        <div className="mt-1 text-[11px] text-[#475569] truncate">
                          当前值：{cfg.currentValue}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {selectedItems.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#dce4ec]">
                <h3 className="text-sm font-semibold text-[#222222]">
                  已选配置项目标值填报（{selectedItems.length} 项）
                </h3>
                {selectedItems.map((it) => {
                  const meta = configItems.find((c) => c.id === it.configId);
                  return (
                    <div
                      key={it.configId}
                      className="p-3 border border-[#cfd8e3] bg-[#f8fafd] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#222222]">{it.configName}</span>
                          <RiskTag level={it.riskLevel} />
                          <span className="text-[11px] text-[#64748b]">{it.categoryName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedItems((prev) =>
                              prev.filter((x) => x.configId !== it.configId)
                            )
                          }
                          className="text-[#c93632] hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>移除</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#64748b] mb-1">
                            修改前值（当前生效）
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={it.beforeValue}
                            className="w-full h-7 px-2 bg-white border border-[#dce4ec] text-[#475569]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#222222] font-medium mb-1">
                            申请修改值 <span className="text-[#e04844]">*</span>
                          </label>
                          {meta?.valueType === 'select' && meta.options ? (
                            <select
                              value={it.afterValue}
                              onChange={(e) =>
                                updateItemField(it.configId, 'afterValue', e.target.value)
                              }
                              className="w-full h-7 px-2 bg-white border border-[#cfd8e3]"
                            >
                              {meta.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={it.afterValue}
                              onChange={(e) =>
                                updateItemField(it.configId, 'afterValue', e.target.value)
                              }
                              className="w-full h-7 px-2 bg-white border border-[#cfd8e3]"
                            />
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#222222] font-medium mb-1">
                            变更原因 <span className="text-[#e04844]">*</span>
                          </label>
                          <input
                            type="text"
                            value={it.changeReason}
                            onChange={(e) =>
                              updateItemField(it.configId, 'changeReason', e.target.value)
                            }
                            className="w-full h-7 px-2 bg-white border border-[#cfd8e3]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {[
                { key: 'affectsClientBusiness', label: '是否影响客户端业务' },
                { key: 'affectsCertHandling', label: '是否影响办证流程' },
                { key: 'affectsSealAndCa', label: '是否影响签章及CA' },
                { key: 'affectsFinanceOrContract', label: '是否涉及财务/合同核对' },
                { key: 'affectsOtherSystems', label: '是否影响其他关联系统' },
                { key: 'needsNotification', label: '是否需要通知运营/客服' },
              ].map((item) => {
                const k = item.key as keyof typeof impactAssessment;
                const checked = Boolean(impactAssessment[k]);
                return (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 p-2.5 border border-[#dce4ec] bg-[#f8fafd] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setImpactAssessment((prev) => ({ ...prev, [k]: e.target.checked }))
                      }
                      className="accent-[#2d8cf0]"
                    />
                    <span className="text-[#222222]">{item.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="space-y-1">
              <label className="font-medium text-[#222222]">风险说明</label>
              <textarea
                rows={2}
                value={impactAssessment.riskDescription}
                onChange={(e) =>
                  setImpactAssessment((prev) => ({ ...prev, riskDescription: e.target.value }))
                }
                className="w-full p-2 border border-[#cfd8e3]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-medium text-[#222222]">
                  回退方案 <span className="text-[#e04844]">*</span>
                </label>
                <textarea
                  rows={2}
                  value={impactAssessment.rollbackPlan}
                  onChange={(e) =>
                    setImpactAssessment((prev) => ({ ...prev, rollbackPlan: e.target.value }))
                  }
                  className="w-full p-2 border border-[#cfd8e3]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-[#222222]">测试验证方案</label>
                <textarea
                  rows={2}
                  value={impactAssessment.testVerificationPlan}
                  onChange={(e) =>
                    setImpactAssessment((prev) => ({
                      ...prev,
                      testVerificationPlan: e.target.value,
                    }))
                  }
                  className="w-full p-2 border border-[#cfd8e3]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#dce4ec]">
              <div>
                <h2 className="text-sm font-semibold text-[#222222]">佐证材料与最终流转路线确认</h2>
                <p className="text-[#64748b] mt-0.5">
                  提交后绝不直接修改生产环境，将按工作流配置依次进入审核/测试/验证/审批与正式发布。
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    '项目接入信息确认表V4.3',
                    '需求说明',
                    '测试报告',
                    '商务确认材料',
                    '价格依据材料',
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => addMockAttachment(cat)}
                    className="epoint-btn-default"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#2d8cf0]" />
                    <span>上传{cat}</span>
                  </button>
                ))}
              </div>
            </div>

            {attachments.length > 0 && (
              <div className="space-y-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="px-3 py-2 bg-[#f8fafd] border border-[#dce4ec] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-[#2d8cf0]" />
                      <span className="font-medium text-[#222222]">{att.fileName}</span>
                      <span className="text-[#64748b]">
                        [{att.category}] · {att.fileSize}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((x) => x.id !== att.id))
                      }
                      className="text-[#c93632] hover:underline"
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 bg-[#eff6ff] border border-[#bfdbfe] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[#1e3a8a]">
                  工作流「{matchedTemplate.name}」最终执行路线确认
                </div>
                <RiskTag level={highestRisk} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {previewTimeline.map((st, idx) => (
                  <div
                    key={st.stageKey}
                    className={`p-2 border rounded-[2px] ${
                      st.status === 'skipped'
                        ? 'bg-[#f8fafc] border-dashed border-[#cbd5e1] text-[#64748b]'
                        : 'bg-white border-[#93c5fd]'
                    }`}
                  >
                    <div className="font-semibold text-[#222222]">
                      {idx + 1}. {st.stageName}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {st.status === 'skipped' ? `跳过：${st.skipReason}` : `负责：${st.assigneeName}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-[#dce4ec] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="epoint-btn-default"
              >
                上一步
              </button>
            )}
            <button type="button" onClick={handleSaveDraftClick} className="epoint-btn-default">
              保存草稿
            </button>
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button type="button" onClick={handleNext} className="epoint-btn-primary">
                下一步
              </button>
            ) : (
              <button type="button" onClick={handleSubmitClick} className="epoint-btn-primary">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>提交配置申请</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RequestDetailView({
  request,
  auditLogs,
  roleDef,
  onBack,
  onEdit,
  onWithdraw,
  onNavigateStage,
}: {
  request: ApprovalRequest;
  auditLogs: AuditLogEntry[];
  roleDef: RoleDefinition;
  onBack: () => void;
  onEdit: (req: ApprovalRequest) => void;
  onWithdraw: (reqId: string) => void;
  onNavigateStage?: (page: PageKey) => void;
}) {
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showFlowModal, setShowFlowModal] = useState(false);

  const relatedLogs = auditLogs.filter(
    (l) => l.relatedId === request.id || l.actionContent.includes(request.id)
  );

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="epoint-btn-default"
            aria-label="返回列表"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tabular text-xs text-[#64748b]">{request.id}</span>
              <h1 className="text-sm font-bold text-[#222222]">{request.title}</h1>
            </div>
            <div className="text-xs text-[#64748b] mt-0.5">
              OA需求单号：<span className="font-mono-tabular">{request.oaRequestNo}</span> · 所属项目：{request.projectName} · 工作流：{request.workflowTemplateName} · 提交时间：
              <span className="font-mono-tabular">{request.submittedAt}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RiskTag level={request.highestRiskLevel} />
          <StatusTag status={request.status} />
          <button
            type="button"
            onClick={() => setShowFlowModal(true)}
            className="epoint-btn-primary"
          >
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>查看流程</span>
          </button>
          {roleDef.canApply && (request.status === '待提交' || request.status === '已驳回') && (
            <button type="button" onClick={() => onEdit(request)} className="epoint-btn-primary">
              编辑并提交
            </button>
          )}
          {roleDef.canApply && request.status === '开发配置自测中' && (
            <button
              type="button"
              onClick={() => setShowWithdrawModal(true)}
              className="epoint-btn-danger"
            >
              撤回申请
            </button>
          )}
          {onNavigateStage &&
            request.status === '开发配置自测中' &&
            roleDef.canDevConfig && (
              <button
                type="button"
                onClick={() => onNavigateStage('dev-config')}
                className="epoint-btn-primary"
              >
                前往开发配置自测
              </button>
            )}
          {onNavigateStage &&
            request.status === '待项目经理验证' &&
            roleDef.canPmVerify && (
              <button
                type="button"
                onClick={() => onNavigateStage('pm-verify')}
                className="epoint-btn-primary"
              >
                前往项目经理审核验证
              </button>
            )}
          {onNavigateStage &&
            request.status === '待商务审核' &&
            roleDef.canCommercialReview && (
              <button
                type="button"
                onClick={() => onNavigateStage('commercial-review')}
                className="epoint-btn-primary"
              >
                前往商务审核
              </button>
            )}
          {onNavigateStage &&
            request.status === '待GM审核' &&
            roleDef.canGmApprove && (
              <button
                type="button"
                onClick={() => onNavigateStage('gm-approval')}
                className="epoint-btn-primary"
              >
                前往GM审核
              </button>
            )}
          {onNavigateStage &&
            request.status === '待BU总审核' &&
            roleDef.canBuApprove && (
              <button
                type="button"
                onClick={() => onNavigateStage('bu-approval')}
                className="epoint-btn-primary"
              >
                前往BU总审核
              </button>
            )}
          {onNavigateStage &&
            (request.status === '待正式发布' || request.status === '发布失败') &&
            roleDef.canFormalRelease && (
              <button
                type="button"
                onClick={() => onNavigateStage('formal-release')}
                className="epoint-btn-primary"
              >
                前往正式发布
              </button>
            )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-8 space-y-3">
          <div className="bg-white border border-[#dce4ec] p-4 text-xs">
            <EpointSectionHeader index="01" title="申请基本信息与运营对账校验" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-[#f8fafd] border border-[#e6ecf2] p-3">
              <div>
                <div className="text-[#64748b]">申请人 / 类型</div>
                <div className="font-medium text-[#222222] mt-0.5">
                  {request.applicant} · {request.requestType}
                </div>
              </div>
              <div>
                <div className="text-[#64748b]">关联平台 / CA</div>
                <div className="font-medium text-[#222222] mt-0.5">
                  {request.platformName} · {request.relatedCa}
                </div>
              </div>
              <div>
                <div className="text-[#64748b]">指定项目经理验证人</div>
                <div className="font-medium text-[#222222] mt-0.5">
                  {request.designatedVerifierName}（{request.designatedVerifierPhone}）
                </div>
              </div>
              <div>
                <div className="text-[#64748b]">是否涉及价格/商务</div>
                <div className="font-medium text-[#222222] mt-0.5">
                  {request.involvesPricingOrBusiness ? '是（必经商务审核）' : '否'}
                </div>
              </div>
              <div>
                <div className="text-[#64748b]">关联合同信息（只读）</div>
                <div className="text-[#222222] mt-0.5">{request.relatedContractInfo}</div>
              </div>
              <div>
                <div className="text-[#64748b]">合同校验状态</div>
                <div className="text-[#15803d] font-medium mt-0.5">
                  {request.contractValidationStatus}
                </div>
              </div>
              <div className="col-span-2 md:col-span-3">
                <div className="text-[#64748b]">变更背景与原因</div>
                <div className="text-[#222222] mt-0.5 leading-relaxed">
                  {request.background} {request.reason}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#dce4ec] p-4">
            <EpointSectionHeader
              index="02"
              title="变更配置项对比表"
              rightExtra={<span className="text-xs text-[#64748b]">{request.items.length} 项配置</span>}
            />
            <div className="overflow-x-auto border border-[#dce4ec]">
              <table className="epoint-table">
                <thead>
                  <tr>
                    <th className="w-11 text-center">序</th>
                    <th>配置名称 / 编码</th>
                    <th>风险等级</th>
                    <th>修改前值</th>
                    <th>申请修改值</th>
                    <th>变更原因</th>
                  </tr>
                </thead>
                <tbody>
                  {request.items.map((it, idx) => (
                    <tr key={it.configId}>
                      <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                      <td>
                        <div className="font-medium text-[#222222]">{it.configName}</div>
                        <div className="text-[11px] font-mono-tabular text-[#64748b]">
                          {it.configCode}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <RiskTag level={it.riskLevel} />
                      </td>
                      <td className="text-[#64748b]">{it.beforeValue}</td>
                      <td className="font-semibold text-[#2d8cf0]">{it.afterValue}</td>
                      <td className="text-[#334155]">{it.changeReason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#dce4ec] p-4 text-xs space-y-2.5">
            <EpointSectionHeader index="03" title="影响评估与回退预案" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                <div className="text-[#64748b]">风险评估描述</div>
                <div className="text-[#222222] mt-1">{request.impactAssessment.riskDescription}</div>
              </div>
              <div className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                <div className="text-[#64748b]">异常回退预案</div>
                <div className="text-[#222222] mt-1">{request.impactAssessment.rollbackPlan}</div>
              </div>
            </div>
            {request.attachments.length > 0 && (
              <div className="pt-2">
                <div className="font-medium text-[#222222] mb-1">佐证附件</div>
                <div className="flex flex-wrap gap-2">
                  {request.attachments.map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#f8fafd] border border-[#cfd8e3]"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#2d8cf0]" />
                      <span>
                        {a.fileName} [{a.category}]
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-4 space-y-3">
          <div className="bg-white border border-[#dce4ec] p-4 space-y-2.5 text-xs">
            <EpointSectionHeader index="04" title="多节点生命周期进度" />
            <div className="space-y-2">
              {request.stageTimeline.map((node, i) => (
                <div
                  key={node.stageKey}
                  className={`p-2.5 border rounded-[2px] ${
                    node.status === 'current'
                      ? 'bg-[#eff6ff] border-[#2d8cf0]'
                      : node.status === 'completed'
                        ? 'bg-[#ecfdf5] border-[#a7f3d0]'
                        : node.status === 'skipped'
                          ? 'bg-[#f8fafc] border-dashed border-[#cbd5e1] opacity-80'
                          : node.status === 'rejected' || node.status === 'failed'
                            ? 'bg-[#fef2f2] border-[#fecaca]'
                            : 'bg-[#f8fafd] border-[#dce4ec]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#222222]">
                      {i + 1}. {node.stageName}
                    </span>
                    <span className="text-[11px] font-medium">
                      {node.status === 'completed'
                        ? '已完成'
                        : node.status === 'rejected'
                          ? '已驳回'
                          : node.status === 'failed'
                            ? '失败'
                            : node.status === 'current'
                              ? '当前阶段'
                              : node.status === 'skipped'
                                ? '已跳过'
                                : '待流转'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] mt-1">
                    责任人：{node.assigneeName}（{node.roleLabel}）
                  </div>
                  {node.handledAt && (
                    <div className="text-[11px] font-mono-tabular text-[#64748b] mt-0.5">
                      处理时间：{node.handledAt}
                    </div>
                  )}
                  {node.skipReason && (
                    <div className="mt-1 text-[11px] text-[#64748b]">跳过原因：{node.skipReason}</div>
                  )}
                  {node.comment && (
                    <div className="mt-1.5 p-2 bg-white/80 border border-black/10 text-[#222222]">
                      意见：{node.comment}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#dce4ec] p-4 space-y-2.5 text-xs">
            <EpointSectionHeader index="05" title="关联操作日志" />
            {relatedLogs.length === 0 ? (
              <div className="text-[#64748b]">暂无记录</div>
            ) : (
              <div className="space-y-2">
                {relatedLogs.map((l) => (
                  <div key={l.id} className="p-2.5 bg-[#f8fafd] border border-[#dce4ec]">
                    <div className="text-[#222222]">{l.actionContent}</div>
                    <div className="text-[11px] text-[#64748b] mt-1 font-mono-tabular">
                      {l.operator} · {l.operatedAt}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showWithdrawModal}
        title="确认撤回配置申请"
        message={`确认撤回申请单 ${request.id} 吗？`}
        confirmText="确认撤回"
        confirmTone="danger"
        onConfirm={() => {
          onWithdraw(request.id);
          setShowWithdrawModal(false);
        }}
        onCancel={() => setShowWithdrawModal(false)}
      />

      <EpointFlowModal
        open={showFlowModal}
        request={request}
        onClose={() => setShowFlowModal(false)}
      />
    </div>
  );
}

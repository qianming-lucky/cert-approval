import type {
  ApprovalActionRecord,
  ApprovalLevelRule,
  ApprovalRequest,
  ApprovalStepNode,
  AuditLogEntry,
  ConfigChangeRecord,
  ConfigItem,
  ConfigVersionRecord,
  EmergencyChangeRecord,
  ExecutionTask,
  OaDemandRecord,
  ReleaseRecord,
  RequestConfigChangeItem,
  RiskLevel,
  RoleDefinition,
  RoleKey,
  SupportQuickLookupItem,
  SystemNotification,
  WorkflowStageEvent,
  WorkflowTemplate,
} from '../types/prototype';

export function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function riskRank(level: RiskLevel): number {
  if (level === '三级') return 3;
  if (level === '二级') return 2;
  return 1;
}

export function computeHighestRiskLevel(items: Array<{ riskLevel: RiskLevel }>): RiskLevel {
  if (items.length === 0) return '一级';
  let maxRank = 1;
  for (const item of items) {
    const r = riskRank(item.riskLevel);
    if (r > maxRank) maxRank = r;
  }
  return maxRank === 3 ? '三级' : maxRank === 2 ? '二级' : '一级';
}

export const DEFAULT_ROLE_ASSIGNEE: Record<RoleKey, string> = {
  admin: '陈志远',
  project_manager: '赵建国',
  product: '钱铭',
  developer: '张敏',
  business_reviewer: '周婷',
  gm: '周明远',
  bu_head: '郑浩然',
  ops: '林海燕',
  support: '苏晓雯',
};

export interface ResolvedWorkflowPlan {
  template: WorkflowTemplate;
  needCommercialReview: boolean;
  commercialSkipReason?: string;
  needGmApproval: boolean;
  gmLevelType: '分公司GM' | '无需GM审核';
  gmSkipReason?: string;
  needBuApproval: true;
}

export function matchWorkflowTemplate(params: {
  templates: WorkflowTemplate[];
  preferredTemplateId?: string;
  involvesPricingOrBusiness: boolean;
  requestType: ApprovalRequest['requestType'];
}): WorkflowTemplate {
  const enabledTemplates = params.templates.filter((t) => t.status === '启用');
  const pool = enabledTemplates.length > 0 ? enabledTemplates : params.templates;

  if (params.preferredTemplateId) {
    const exact = pool.find((t) => t.id === params.preferredTemplateId);
    if (exact) return exact;
  }

  if (
    params.requestType === '平台上线申请' ||
    params.requestType === '新项目接入'
  ) {
    const launchTpl = pool.find(
      (t) =>
        t.commercialReview.enabled &&
        t.applicableScenarios.some((s) => s.includes('新项目') || s.includes('上线'))
    );
    if (launchTpl) return launchTpl;
    const anyNewProjTpl = pool.find((t) =>
      t.applicableScenarios.some((s) => s.includes('新项目') || s.includes('上线'))
    );
    if (anyNewProjTpl) return anyNewProjTpl;
  }

  if (params.involvesPricingOrBusiness || params.requestType === '价格/收费配置变更') {
    const enabledCommercialTpl = pool.find((t) => t.commercialReview.enabled);
    if (enabledCommercialTpl) return enabledCommercialTpl;
    const pricingTpl = pool.find((t) => t.commercialReview.mandatoryForPricing);
    if (pricingTpl) return pricingTpl;
  }

  return pool[0];
}

export function resolveWorkflowPlan(params: {
  template: WorkflowTemplate;
  involvesPricingOrBusiness: boolean;
  involvesContractOrProfitShare: boolean;
  highestRiskLevel: RiskLevel;
  requestType?: ApprovalRequest['requestType'];
}): ResolvedWorkflowPlan {
  const {
    template,
    involvesPricingOrBusiness,
    involvesContractOrProfitShare,
    highestRiskLevel,
    requestType,
  } = params;

  // Charter 定稿：平台上线申请中项目经理与商务审核均为必经节点
  const isPlatformLaunch = requestType === '平台上线申请';
  const needCommercialReview =
    isPlatformLaunch ||
    Boolean(template.commercialReview.enabled) ||
    (Boolean(template.commercialReview.mandatoryForPricing) &&
      (involvesPricingOrBusiness || involvesContractOrProfitShare)) ||
    involvesPricingOrBusiness;

  const commercialSkipReason = needCommercialReview
    ? undefined
    : '不涉及价格、收费标准及其他商务约定，商务审核自动跳过';

  const needGmApproval =
    Boolean(template.gmApproval.enabled) ||
    highestRiskLevel === '三级' ||
    (involvesPricingOrBusiness && Boolean(template.commercialReview.mandatoryForPricing));

  const gmLevelType: ResolvedWorkflowPlan['gmLevelType'] = needGmApproval
    ? '分公司GM'
    : '无需GM审核';

  const gmSkipReason = needGmApproval
    ? undefined
    : `当前工作流「${template.name}」未启用GM审核（低/中风险常规变更），自动跳过并直转BU总审核`;

  // V1.1 强制规定：BU总审核是所有配置变更的固定必经节点，不允许跳过，也不能由GM审核替代
  return {
    template,
    needCommercialReview,
    commercialSkipReason,
    needGmApproval,
    gmLevelType,
    gmSkipReason,
    needBuApproval: true,
  };
}

export function buildApprovalFlow(
  highestRisk: RiskLevel,
  plan: ResolvedWorkflowPlan,
  _levelRules: ApprovalLevelRule[]
): ApprovalStepNode[] {
  const nodes: ApprovalStepNode[] = [];
  const commAssignee =
    plan.template.commercialReview.assignees.join('、') ||
    DEFAULT_ROLE_ASSIGNEE.business_reviewer;
  const gmAssignee =
    plan.template.gmApproval.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.gm;
  const buAssignee =
    plan.template.buApproval?.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.bu_head;

  if (plan.needCommercialReview) {
    nodes.push({
      id: 'node-commercial',
      level: highestRisk,
      stepName: '商务审核',
      approverRole: 'business_reviewer',
      approverRoleLabel: '商务审核人员',
      assigneeName: commAssignee,
      status: 'pending',
    });
  } else {
    nodes.push({
      id: 'node-commercial-skip',
      level: highestRisk,
      stepName: '商务审核',
      approverRole: 'business_reviewer',
      approverRoleLabel: '商务审核人员',
      assigneeName: '系统策略跳过',
      status: 'skipped',
      skipReason: plan.commercialSkipReason,
    });
  }

  if (plan.needGmApproval) {
    nodes.push({
      id: 'node-gm',
      level: highestRisk,
      stepName: 'GM审核（分公司GM）',
      approverRole: 'gm',
      approverRoleLabel: '分公司GM',
      assigneeName: gmAssignee,
      status: 'pending',
    });
  } else {
    nodes.push({
      id: 'node-gm-skip',
      level: highestRisk,
      stepName: 'GM审核',
      approverRole: 'gm',
      approverRoleLabel: '分公司GM',
      assigneeName: '系统策略跳过',
      status: 'skipped',
      skipReason: plan.gmSkipReason,
    });
  }

  // V1.1 固定必经节点：BU总审核
  nodes.push({
    id: 'node-bu',
    level: highestRisk,
    stepName: 'BU总审核（固定必经）',
    approverRole: 'bu_head',
    approverRoleLabel: 'BU总',
    assigneeName: buAssignee,
    status: 'pending',
  });

  return nodes;
}

export function buildInitialStageTimeline(params: {
  plan: ResolvedWorkflowPlan;
  pmName: string;
  oaRequestNo?: string;
  demandSource?: ApprovalRequest['demandSource'];
  infoSource?: string;
  applicant: string;
  developerName: string;
  designatedVerifierName: string;
  submittedAt: string;
  submitted: boolean;
}): WorkflowStageEvent[] {
  const { plan } = params;
  const isDailyInfo = params.demandSource === '日常信息变更';
  const commAssignee =
    plan.template.commercialReview.assignees.join('、') ||
    DEFAULT_ROLE_ASSIGNEE.business_reviewer;
  const gmAssignee =
    plan.template.gmApproval.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.gm;
  const buAssignee =
    plan.template.buApproval?.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.bu_head;

  return [
    {
      stageKey: 'oa_register',
      stageName: 'OA需求登记',
      roleLabel: '项目经理/交付人员',
      assigneeName: isDailyInfo ? '免OA需求单' : params.pmName,
      status: isDailyInfo ? 'skipped' : 'completed',
      handledAt: isDailyInfo ? undefined : params.submittedAt,
      skipReason: isDailyInfo
        ? `日常信息变更免登记OA需求单（来源：${params.infoSource || '客服/交付反馈'}），由产品经理核实责任方确认材料后直接发起`
        : undefined,
      comment: isDailyInfo
        ? undefined
        : params.oaRequestNo
          ? `已关联 OA需求单号 ${params.oaRequestNo}`
          : 'OA系统需求已登记建档',
    },
    {
      stageKey: 'request_submit',
      stageName: '配置申请',
      roleLabel: '产品经理',
      assigneeName: params.applicant,
      status: params.submitted ? 'completed' : 'current',
      handledAt: params.submitted ? params.submittedAt : undefined,
      comment: params.submitted
        ? '结构化配置申请已提交，直通开发配置自测节点'
        : '待提交配置申请',
    },
    {
      stageKey: 'dev_config_self_test',
      stageName: '开发配置自测',
      roleLabel: '配置开发人员',
      assigneeName: params.developerName,
      status: params.submitted ? 'current' : 'pending',
      comment: params.submitted
        ? '测试环境执行参数调整并提交自测结果'
        : undefined,
    },
    {
      stageKey: 'pm_verify',
      stageName: '项目经理审核验证',
      roleLabel: '项目经理/交付人员',
      assigneeName: params.designatedVerifierName,
      status: 'pending',
    },
    {
      stageKey: 'commercial_review',
      stageName: '商务审核',
      roleLabel: '商务审核人员',
      assigneeName: plan.needCommercialReview ? commAssignee : '无需审核',
      status: plan.needCommercialReview ? 'pending' : 'skipped',
      skipReason: plan.commercialSkipReason,
    },
    {
      stageKey: 'gm_approval',
      stageName: 'GM审核',
      roleLabel: '分公司GM',
      assigneeName: plan.needGmApproval ? gmAssignee : '无需审核',
      status: plan.needGmApproval ? 'pending' : 'skipped',
      skipReason: plan.gmSkipReason,
    },
    {
      stageKey: 'bu_approval',
      stageName: 'BU总审核',
      roleLabel: 'BU总（固定必经）',
      assigneeName: buAssignee,
      status: 'pending',
    },
    {
      stageKey: 'formal_release',
      stageName: '正式发布',
      roleLabel: '配置开发人员',
      assigneeName: params.developerName,
      status: 'pending',
    },
    {
      stageKey: 'release_notify',
      stageName: '发布结果通知',
      roleLabel: 'OA系统自动通知',
      assigneeName: '项目经理/产品经理/客服',
      status: 'pending',
    },
  ];
}

function updateTimelineStage(
  timeline: WorkflowStageEvent[],
  stageKey: WorkflowStageEvent['stageKey'],
  patch: Partial<WorkflowStageEvent>
): WorkflowStageEvent[] {
  return timeline.map((ev) => (ev.stageKey === stageKey ? { ...ev, ...patch } : ev));
}

function hasOpsMatterChecked(req: ApprovalRequest): boolean {
  if (!req.opsMatters) return req.involvesContractOrProfitShare;
  return (
    req.opsMatters.contract ||
    req.opsMatters.profitShare ||
    req.opsMatters.payee ||
    req.opsMatters.settlement ||
    req.involvesContractOrProfitShare
  );
}

/**
 * 1. OA需求登记
 */
export function createOaDemand(params: {
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  payload: {
    projectName: string;
    platformName: string;
    relatedCa: string;
    demandTitle: string;
    demandSummary: string;
    expectedLaunchDate: string;
    pmName: string;
    pmPhone: string;
    involvesPricingOrBusiness: boolean;
  };
  operator: string;
  operatorRole: string;
}): {
  demand: OaDemandRecord;
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
} {
  const ts = nowTimestamp();
  const datePart = ts.slice(0, 10).replace(/-/g, '');
  const seq = String(params.oaDemands.length + 1).padStart(3, '0');
  const oaRequestNo = `OA-REQ-${datePart}-${seq}`;

  const demand: OaDemandRecord = {
    id: `OAD-${Date.now().toString().slice(-5)}`,
    oaRequestNo,
    ...params.payload,
    status: '待产品发起申请',
    createdAt: ts,
  };

  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-OA`,
    title: `OA待办：新配置需求已登记（${oaRequestNo}）`,
    content: `${params.payload.pmName}已在OA登记「${params.payload.demandTitle}」，请产品经理关联该OA单号并在标证通管理端发起配置申请（注：OA需求登记不等同于配置审批）。`,
    targetRoles: ['product', 'admin'],
    targetPage: 'new-request',
    relatedId: oaRequestNo,
    createdAt: ts,
    read: false,
    channel: 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: 'OA需求登记',
    actionContent: `登记OA需求单 ${oaRequestNo}（${params.payload.projectName} - ${params.payload.demandTitle}），已通过OA推送至产品经理`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.18.66',
    relatedId: oaRequestNo,
  };

  return {
    demand,
    oaDemands: [demand, ...params.oaDemands],
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
  };
}

export function validateNewRequestItems(items: RequestConfigChangeItem[]): {
  valid: boolean;
  error?: string;
} {
  if (items.length === 0) {
    return { valid: false, error: '请至少选择一项可变更配置项' };
  }
  for (const item of items) {
    if (item.dataSource === '运营对账平台') {
      return {
        valid: false,
        error: `配置项「${item.configName}」属于运营核实事项范围，本系统不直接修改运营对账平台数据`,
      };
    }
    if (!item.afterValue.trim()) {
      return { valid: false, error: `请填写「${item.configName}」的变更后目标值` };
    }
    if (!item.changeReason.trim()) {
      return { valid: false, error: `请填写「${item.configName}」的变更原因` };
    }
  }
  return { valid: true };
}

export function createExecutionTaskForRequest(
  req: ApprovalRequest,
  developerName = DEFAULT_ROLE_ASSIGNEE.developer
): ExecutionTask {
  const ts = nowTimestamp();
  return {
    id: `TSK-${Date.now().toString().slice(-5)}`,
    requestId: req.id,
    oaRequestNo: req.oaRequestNo,
    requestTitle: req.title,
    projectName: req.projectName,
    platformName: req.platformName,
    relatedCa: req.relatedCa,
    categorySummary: req.categorySummary,
    developerName,
    plannedExecTime: req.plannedTime || ts,
    devStatus: '开发配置自测中',
    testEnvConfiguredValues: req.items.map((it) => ({
      configId: it.configId,
      configName: it.configName,
      testEnvValue: it.afterValue,
    })),
    pmVerify: {
      status: '未开始',
      designatedVerifierName:
        req.designatedVerifierName || DEFAULT_ROLE_ASSIGNEE.project_manager,
      designatedVerifierPhone: req.designatedVerifierPhone || '13812345678',
      boundPhoneVerified: false,
      testEnvActualValues: req.items.map((it) => ({
        configId: it.configId,
        configName: it.configName,
        expectedValue: it.afterValue,
        actualTestValue: '',
        matched: false,
      })),
    },
    createdAt: ts,
  };
}

/**
 * 2. 提交配置申请 -> 直通「开发配置自测」合并节点
 * 如勾选运营事项（合同/分润/收款方/结算），仅记录通知对象、通知时间并推送OA通知，不接入运营对账平台。
 */
export function submitConfigRequest(params: {
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  changeRecords: ConfigChangeRecord[];
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  request: ApprovalRequest;
  replaceId?: string;
  operator: string;
  operatorRole: string;
}): {
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  changeRecords: ConfigChangeRecord[];
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
} {
  const ts = nowTimestamp();
  const involvesOps = hasOpsMatterChecked(params.request);
  const notifiedOpsMatters = involvesOps
    ? {
        contract: Boolean(params.request.opsMatters?.contract),
        profitShare: Boolean(params.request.opsMatters?.profitShare),
        payee: Boolean(params.request.opsMatters?.payee),
        settlement: Boolean(params.request.opsMatters?.settlement),
        verifyContent:
          params.request.opsMatters?.verifyContent?.trim() ||
          '请运营中心核实本单关联的合同/分润/收款方/结算约定',
        notifiedTarget: '运营中心对账专员（林海燕）',
        notifiedAt: ts,
        feedback: params.request.opsMatters?.feedback || '已随OA通知发送，运营自行前往营收对账平台处理（无需在管理端反馈）',
      }
    : params.request.opsMatters;

  const submittedReq: ApprovalRequest = {
    ...params.request,
    status: '开发配置自测中',
    currentNodeName: '开发配置自测（测试环境实施与自测）',
    opsMatters: notifiedOpsMatters,
    contractValidationStatus: involvesOps
      ? '已通过OA通知运营核实'
      : '不涉及运营核实事项',
    opsSyncStatus: involvesOps
      ? `已于 ${ts} 随OA通知运营中心对账专员，请自行前往营收对账平台操作（无需在管理端反馈）`
      : '不涉及运营核实事项',
    stageTimeline: updateTimelineStage(
      updateTimelineStage(params.request.stageTimeline, 'request_submit', {
        status: 'completed',
        handledAt: ts,
        comment: '配置申请已提交，进入开发配置自测阶段',
      }),
      'dev_config_self_test',
      {
        status: 'current',
        assigneeName: DEFAULT_ROLE_ASSIGNEE.developer,
        comment: '待配置开发人员在测试环境调整参数并提交自测结果',
      }
    ),
    updatedAt: ts,
  };

  const exists = params.replaceId
    ? params.requests.some((r) => r.id === params.replaceId)
    : false;
  const nextRequests = exists
    ? params.requests.map((r) => (r.id === params.replaceId ? submittedReq : r))
    : [submittedReq, ...params.requests];

  const hasTask = params.tasks.some((t) => t.requestId === submittedReq.id);
  const nextTasks = hasTask
    ? params.tasks.map((t) =>
        t.requestId === submittedReq.id
          ? {
              ...t,
              devStatus: '开发配置自测中' as const,
              mustRetestAfterReject: false,
            }
          : t
      )
    : [createExecutionTaskForRequest(submittedReq), ...params.tasks];

  const newChangeRows: ConfigChangeRecord[] = submittedReq.items.map((item, idx) => ({
    id: `CHG-${Date.now().toString().slice(-5)}-${idx}`,
    requestId: submittedReq.id,
    oaRequestNo: submittedReq.oaRequestNo,
    configId: item.configId,
    configName: item.configName,
    projectName: submittedReq.projectName,
    changer: params.operator,
    changedAt: ts,
    changeType:
      submittedReq.source === '版本恢复'
        ? '版本恢复'
        : submittedReq.requestType === '新项目接入'
          ? '新项目接入'
          : '参数修改',
    releaseStatus: '未发布',
    beforeValue: item.beforeValue,
    afterValue: item.afterValue,
  }));

  const nextOaDemands = params.oaDemands.map((d) =>
    d.oaRequestNo === submittedReq.oaRequestNo
      ? { ...d, status: '已关联配置申请' as const, linkedRequestId: submittedReq.id }
      : d
  );

  const newNotifs: SystemNotification[] = [
    {
      id: `NTF-${Date.now()}-DEV`,
      title: `待开发配置自测：${submittedReq.projectName}（${submittedReq.id}）`,
      content: `产品经理${submittedReq.applicant}已提交配置申请（OA单号：${submittedReq.oaRequestNo}），请在测试环境完成参数配置并提交自测结果。`,
      targetRoles: ['developer', 'admin'],
      targetPage: 'dev-config',
      relatedId: submittedReq.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    },
  ];

  if (involvesOps) {
    newNotifs.push({
      id: `NTF-${Date.now()}-OPS`,
      title: `运营事项OA通知：${submittedReq.projectName}（${submittedReq.id}）`,
      content: `申请单涉及合同/分润/收款方/结算事项：「${notifiedOpsMatters?.verifyContent}」。请运营中心对账专员自行前往营收对账平台按既有流程操作，无需在标证通管理端做反馈。`,
      targetRoles: ['ops', 'admin'],
      targetPage: 'requests',
      relatedId: submittedReq.id,
      createdAt: ts,
      read: false,
      channel: '运营事项通知',
    });
  }

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '配置申请',
    actionContent: `提交配置申请 ${submittedReq.id}（关联 ${submittedReq.oaRequestNo}），进入【开发配置自测】节点${involvesOps ? '，并同步通过OA通知运营中心核实' : ''}`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.18.104',
    relatedId: submittedReq.id,
  };

  return {
    requests: nextRequests,
    tasks: nextTasks,
    changeRecords: [...newChangeRows, ...params.changeRecords],
    oaDemands: nextOaDemands,
    notifications: [...newNotifs, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
  };
}

/**
 * 3. 开发配置自测（V1.1 合并节点：配置开发人员在测试环境执行参数调整并提交自测结果）
 */
export function submitDevConfigAndSelfTest(params: {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  taskId: string;
  operator: string;
  operatorRole: string;
  operatorAccount?: string;
  devConfigNote: string;
  testEnvConfiguredValues: Array<{
    configId: string;
    configName: string;
    testEnvValue: string;
  }>;
  selfTestResult: '通过' | '不通过';
  selfTestNote: string;
  selfTestAttachment?: string;
}): {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  error?: string;
} {
  const targetTask = params.tasks.find((t) => t.id === params.taskId);
  if (!targetTask) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到开发配置自测任务',
    };
  }
  if (!params.devConfigNote.trim()) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '请填写测试环境配置调整说明',
    };
  }
  if (!params.selfTestNote.trim()) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '请填写自测结果说明及验证情况',
    };
  }

  const ts = nowTimestamp();
  const passed = params.selfTestResult === '通过';

  const nextTasks = params.tasks.map((t) => {
    if (t.id !== params.taskId) return t;
    const updatedActuals = t.pmVerify.testEnvActualValues.map((av) => {
      const cfg = params.testEnvConfiguredValues.find((c) => c.configId === av.configId);
      const val = cfg?.testEnvValue ?? av.actualTestValue;
      return {
        ...av,
        actualTestValue: val,
        matched: Boolean(val) && val.trim() === av.expectedValue.trim(),
      };
    });
    return {
      ...t,
      actualConfiguredAt: ts,
      devConfigNote: params.devConfigNote.trim(),
      testEnvConfiguredValues: params.testEnvConfiguredValues,
      devStatus: passed ? ('自测通过' as const) : ('自测不通过' as const),
      mustRetestAfterReject: passed ? false : true,
      selfTest: {
        testerName: params.operator,
        testedAt: ts,
        result: params.selfTestResult,
        note: params.selfTestNote.trim(),
        attachment: params.selfTestAttachment,
      },
      pmVerify: {
        ...t.pmVerify,
        status: passed ? ('待验证' as const) : ('未开始' as const),
        testEnvActualValues: updatedActuals,
      },
    };
  });

  const targetReq = params.requests.find((r) => r.id === targetTask.requestId);
  const nextRequests = params.requests.map((r) => {
    if (r.id !== targetTask.requestId) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'dev_config_self_test', {
      status: passed ? 'completed' : 'failed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: `【${params.selfTestResult}】配置：${params.devConfigNote.trim()} | 自测：${params.selfTestNote.trim()}`,
    });
    if (passed) {
      timeline = updateTimelineStage(timeline, 'pm_verify', {
        status: 'current',
        assigneeName: r.designatedVerifierName,
        comment: '待项目经理独立审核验证测试环境实际结果',
      });
    }
    return {
      ...r,
      status: passed ? ('待项目经理验证' as const) : ('开发配置自测中' as const),
      currentNodeName: passed
        ? `待项目经理验证（${r.designatedVerifierName}）`
        : '开发配置自测中（自测不通过，需调整后重测）',
      stageTimeline: timeline,
      updatedAt: ts,
    };
  });

  const actionRec: ApprovalActionRecord = {
    id: `APR-${Date.now()}`,
    requestId: targetTask.requestId,
    oaRequestNo: targetTask.oaRequestNo,
    requestTitle: targetTask.requestTitle,
    projectName: targetTask.projectName,
    stageType: '开发配置自测',
    approverName: params.operator,
    approverAccount: params.operatorAccount || 'developer',
    approverRoleLabel: params.operatorRole,
    nodeName: '开发配置自测',
    level: targetReq?.highestRiskLevel || '二级',
    result: passed ? '自测通过' : '自测不通过',
    comment: `${params.devConfigNote.trim()} / ${params.selfTestNote.trim()}`,
    handledAt: ts,
  };

  const nextNotifs = [...params.notifications];
  if (passed) {
    nextNotifs.unshift({
      id: `NTF-${Date.now()}-PM`,
      title: `待项目经理审核验证：${targetTask.projectName}（${targetTask.requestId}）`,
      content: `配置开发人员${params.operator}已完成测试环境配置并自测通过，请项目经理${targetTask.pmVerify.designatedVerifierName}核验测试环境实际配置结果。`,
      targetRoles: ['project_manager', 'admin'],
      targetPage: 'pm-verify',
      relatedId: targetTask.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    });
  }

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '开发配置自测',
    actionContent: passed
      ? `完成任务 ${targetTask.id} 测试环境配置并自测通过，流转至【待项目经理验证】`
      : `任务 ${targetTask.id} 开发自测不通过，已阻断进入项目经理验证并保留整改记录`,
    operatedAt: ts,
    result: passed ? '成功' : '拦截',
    ipAddress: '10.32.19.12',
    relatedId: targetTask.id,
  };

  return {
    tasks: nextTasks,
    requests: nextRequests,
    approvalRecords: [actionRec, ...params.approvalRecords],
    notifications: nextNotifs,
    auditLogs: [log, ...params.auditLogs],
  };
}

/**
 * 权限校验：开发与项目经理验证严格分离，配置开发人员禁止执行项目经理审核验证
 */
export function canUserExecutePmVerify(params: {
  roleDef: RoleDefinition;
  task: ExecutionTask;
}): { allowed: boolean; reason?: string } {
  const { roleDef, task } = params;
  if (!roleDef.canPmVerify) {
    return {
      allowed: false,
      reason: '当前角色无「项目经理审核验证」权限（开发配置自测与项目经理验证严格分离）',
    };
  }
  if (roleDef.key === 'developer') {
    return {
      allowed: false,
      reason: '配置开发人员不得自审测试结果，须由项目经理独立完成验证',
    };
  }
  if (task.devStatus !== '自测通过' || task.selfTest?.result !== '通过') {
    return {
      allowed: false,
      reason: '开发配置自测尚未通过，禁止进入项目经理审核验证',
    };
  }
  return { allowed: true };
}

/**
 * 4. 项目经理审核验证
 * - 不通过：退回开发配置自测中
 * - 通过：按规则进入「待商务审核」→「待GM审核」→「待BU总审核」（严禁跳过BU总审核）
 */
export function submitPmVerificationResult(params: {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  workflowTemplates: WorkflowTemplate[];
  taskId: string;
  operator: string;
  operatorRole: string;
  operatorAccount: string;
  roleDef: RoleDefinition;
  passed: boolean;
  note: string;
  attachment?: string;
  checklist: {
    configAccurate: boolean;
    matchesRequest: boolean;
    noImpactOnExisting: boolean;
    clientNormal: boolean;
    noException: boolean;
  };
  testEnvActualValues: Array<{
    configId: string;
    configName: string;
    expectedValue: string;
    actualTestValue: string;
    matched: boolean;
  }>;
}): {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  nextStageLabel?: string;
  error?: string;
} {
  const targetTask = params.tasks.find((t) => t.id === params.taskId);
  if (!targetTask) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到验证任务',
    };
  }

  const guard = canUserExecutePmVerify({ roleDef: params.roleDef, task: targetTask });
  if (!guard.allowed) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: guard.reason,
    };
  }

  if (!params.note.trim()) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: params.passed ? '请填写验证通过说明' : '验证不通过时必须填写退回原因及整改意见',
    };
  }

  if (params.passed) {
    const allChecked = Object.values(params.checklist).every(Boolean);
    if (!allChecked) {
      return {
        tasks: params.tasks,
        requests: params.requests,
        releases: params.releases,
        approvalRecords: params.approvalRecords,
        notifications: params.notifications,
        auditLogs: params.auditLogs,
        error: '验证通过前须完成全部 5 项核查确认',
      };
    }
  }

  const targetReq = params.requests.find((r) => r.id === targetTask.requestId);
  if (!targetReq) {
    return {
      tasks: params.tasks,
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到关联的配置申请单',
    };
  }

  const ts = nowTimestamp();
  const nextTasks = params.tasks.map((t) => {
    if (t.id !== params.taskId) return t;
    if (!params.passed) {
      return {
        ...t,
        devStatus: '开发配置自测中' as const,
        mustRetestAfterReject: true,
        pmVerify: {
          ...t.pmVerify,
          status: '验证不通过' as const,
          boundPhoneVerified: true,
          verifierName: params.operator,
          verifierAccount: params.operatorAccount,
          verifiedAt: ts,
          result: '不通过' as const,
          note: params.note.trim(),
          attachment: params.attachment,
          checklist: params.checklist,
          testEnvActualValues: params.testEnvActualValues,
        },
      };
    }
    return {
      ...t,
      mustRetestAfterReject: false,
      pmVerify: {
        ...t.pmVerify,
        status: '验证通过' as const,
        boundPhoneVerified: true,
        verifierName: params.operator,
        verifierAccount: params.operatorAccount,
        verifiedAt: ts,
        result: '通过' as const,
        note: params.note.trim(),
        attachment: params.attachment,
        checklist: params.checklist,
        testEnvActualValues: params.testEnvActualValues,
      },
    };
  });

  const actionRec: ApprovalActionRecord = {
    id: `APR-${Date.now()}`,
    requestId: targetReq.id,
    oaRequestNo: targetReq.oaRequestNo,
    requestTitle: targetReq.title,
    projectName: targetReq.projectName,
    stageType: '项目经理审核验证',
    approverName: params.operator,
    approverAccount: params.operatorAccount,
    approverRoleLabel: params.operatorRole,
    nodeName: '项目经理审核验证',
    level: targetReq.highestRiskLevel,
    result: params.passed ? '验证通过' : '验证不通过',
    comment: params.note.trim(),
    handledAt: ts,
  };

  if (!params.passed) {
    const nextRequests = params.requests.map((r) => {
      if (r.id !== targetReq.id) return r;
      let timeline = updateTimelineStage(r.stageTimeline, 'pm_verify', {
        status: 'rejected',
        assigneeName: params.operator,
        handledAt: ts,
        comment: `验证不通过退回修改：${params.note.trim()}`,
      });
      timeline = updateTimelineStage(timeline, 'dev_config_self_test', {
        status: 'current',
        comment: `项目经理退回重改：${params.note.trim()}`,
      });
      return {
        ...r,
        status: '开发配置自测中' as const,
        currentNodeName: '开发配置自测中（项目经理验证退回）',
        stageTimeline: timeline,
        updatedAt: ts,
      };
    });

    const notif: SystemNotification = {
      id: `NTF-${Date.now()}-PM-REJ`,
      title: `项目经理验证退回：${targetReq.projectName}（${targetReq.id}）`,
      content: `${params.operator}验证不通过并退回开发配置自测：「${params.note.trim()}」。修改完成后请重新提交自测与验证。`,
      targetRoles: ['developer', 'product', 'admin'],
      targetPage: 'dev-config',
      relatedId: targetTask.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    };

    const log: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: '项目经理审核验证',
      actionContent: `验证不通过 ${targetTask.id}（${targetReq.id}），已退回开发配置自测重新修改：${params.note.trim()}`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.19.62',
      relatedId: targetTask.id,
    };

    return {
      tasks: nextTasks,
      requests: nextRequests,
      releases: params.releases,
      approvalRecords: [actionRec, ...params.approvalRecords],
      notifications: [notif, ...params.notifications],
      auditLogs: [log, ...params.auditLogs],
      nextStageLabel: '开发配置自测中',
    };
  }

  // 验证通过：计算下一节点（商务审核 -> GM审核 -> BU总审核 [必经]）
  const template = matchWorkflowTemplate({
    templates: params.workflowTemplates,
    preferredTemplateId: targetReq.workflowTemplateId,
    involvesPricingOrBusiness: targetReq.involvesPricingOrBusiness,
    requestType: targetReq.requestType,
  });
  const plan = resolveWorkflowPlan({
    template,
    involvesPricingOrBusiness: targetReq.involvesPricingOrBusiness,
    involvesContractOrProfitShare: hasOpsMatterChecked(targetReq),
    highestRiskLevel: targetReq.highestRiskLevel,
  });

  const nextStatus: ApprovalRequest['status'] = plan.needCommercialReview
    ? '待商务审核'
    : plan.needGmApproval
      ? '待GM审核'
      : '待BU总审核';

  const nextReleaseStatus: ReleaseRecord['status'] = nextStatus;
  const nextNodeName =
    nextStatus === '待商务审核'
      ? '待商务审核'
      : nextStatus === '待GM审核'
        ? '待GM审核（分公司GM）'
        : '待BU总审核（固定必经）';

  const buAssignee =
    plan.template.buApproval?.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.bu_head;
  const commAssignee =
    plan.template.commercialReview.assignees.join('、') ||
    DEFAULT_ROLE_ASSIGNEE.business_reviewer;
  const gmAssignee =
    plan.template.gmApproval.assignees.join('、') || DEFAULT_ROLE_ASSIGNEE.gm;

  const nextRequests = params.requests.map((r) => {
    if (r.id !== targetReq.id) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'pm_verify', {
      status: 'completed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: params.note.trim(),
    });
    if (plan.needCommercialReview) {
      timeline = updateTimelineStage(timeline, 'commercial_review', {
        status: 'current',
        assigneeName: commAssignee,
        skipReason: undefined,
      });
    } else {
      timeline = updateTimelineStage(timeline, 'commercial_review', {
        status: 'skipped',
        assigneeName: '无需审核',
        skipReason: plan.commercialSkipReason,
      });
    }

    if (plan.needGmApproval) {
      timeline = updateTimelineStage(timeline, 'gm_approval', {
        status: plan.needCommercialReview ? 'pending' : 'current',
        assigneeName: gmAssignee,
        skipReason: undefined,
      });
    } else {
      timeline = updateTimelineStage(timeline, 'gm_approval', {
        status: 'skipped',
        assigneeName: '无需审核',
        skipReason: plan.gmSkipReason,
      });
    }

    timeline = updateTimelineStage(timeline, 'bu_approval', {
      status: !plan.needCommercialReview && !plan.needGmApproval ? 'current' : 'pending',
      assigneeName: buAssignee,
      skipReason: undefined,
    });

    const nextFlow = r.approvalFlow.map((node) => {
      if (node.approverRole === 'business_reviewer') {
        if (plan.needCommercialReview) return { ...node, status: 'current' as const };
        return {
          ...node,
          status: 'skipped' as const,
          skipReason: plan.commercialSkipReason,
        };
      }
      if (node.approverRole === 'gm') {
        if (plan.needGmApproval) {
          return {
            ...node,
            status: plan.needCommercialReview ? ('pending' as const) : ('current' as const),
          };
        }
        return { ...node, status: 'skipped' as const, skipReason: plan.gmSkipReason };
      }
      if (node.approverRole === 'bu_head') {
        return {
          ...node,
          status:
            !plan.needCommercialReview && !plan.needGmApproval
              ? ('current' as const)
              : ('pending' as const),
        };
      }
      return node;
    });

    return {
      ...r,
      status: nextStatus,
      currentNodeName: nextNodeName,
      stageTimeline: timeline,
      approvalFlow: nextFlow,
      updatedAt: ts,
    };
  });

  const existingRel = params.releases.find((rel) => rel.requestId === targetReq.id);
  const newRelease: ReleaseRecord = existingRel
    ? {
        ...existingRel,
        status: nextReleaseStatus,
        commercialReview: {
          ...existingRel.commercialReview,
          required: plan.needCommercialReview,
          status: plan.needCommercialReview ? '待商务审核' : '已跳过',
          skipReason: plan.commercialSkipReason,
        },
        gmApproval: {
          ...existingRel.gmApproval,
          required: plan.needGmApproval,
          levelType: plan.gmLevelType,
          status: plan.needGmApproval ? '待GM审核' : '已跳过',
          skipReason: plan.gmSkipReason,
        },
        buApproval: {
          required: true,
          status: '待BU总审核',
        },
        verifySummary: `5项核查全部通过（${params.operator} 于 ${ts} 验证通过）`,
      }
    : {
        id: `REL-${Date.now().toString().slice(-5)}`,
        requestId: targetReq.id,
        oaRequestNo: targetReq.oaRequestNo,
        taskId: targetTask.id,
        configNameSummary: targetReq.items.map((i) => i.configName).join('、'),
        projectName: targetReq.projectName,
        platformName: targetReq.platformName,
        requestType: targetReq.requestType,
        platformReleaseResults: targetReq.batchDetails,
        platformLaunchResults: targetReq.platformLaunchDetails,
        releaseVersion: `v${(1 + Math.floor(Math.random() * 2)).toString()}.${Math.floor(Math.random() * 8 + 1)}`,
        status: nextReleaseStatus,
        commercialReview: {
          required: plan.needCommercialReview,
          status: plan.needCommercialReview ? '待商务审核' : '已跳过',
          skipReason: plan.commercialSkipReason,
        },
        gmApproval: {
          required: plan.needGmApproval,
          levelType: plan.gmLevelType,
          status: plan.needGmApproval ? '待GM审核' : '已跳过',
          skipReason: plan.gmSkipReason,
        },
        buApproval: {
          required: true,
          status: '待BU总审核',
        },
        verifySummary: `5项核查全部通过（${params.operator} 于 ${ts} 验证通过）`,
      };

  const nextReleases = existingRel
    ? params.releases.map((rel) => (rel.requestId === targetReq.id ? newRelease : rel))
    : [newRelease, ...params.releases];

  const notifTargetRole: RoleKey =
    nextStatus === '待商务审核'
      ? 'business_reviewer'
      : nextStatus === '待GM审核'
        ? 'gm'
        : 'bu_head';
  const notifTargetPage =
    nextStatus === '待商务审核'
      ? 'commercial-review'
      : nextStatus === '待GM审核'
        ? 'gm-approval'
        : 'bu-approval';

  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-NEXT`,
    title: `${nextStatus}：${targetReq.projectName}（${targetReq.id}）`,
    content: `项目经理${params.operator}已完成测试环境验证，本单已流转至【${nextNodeName}】${!plan.needCommercialReview && !plan.needGmApproval ? '（商务与GM按规则自动跳过，BU总审核为固定必经节点）' : ''}。`,
    targetRoles: [notifTargetRole, 'admin'],
    targetPage: notifTargetPage,
    relatedId: targetReq.id,
    createdAt: ts,
    read: false,
    channel: 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '项目经理审核验证',
    actionContent: `验证通过 ${targetTask.id}（${targetReq.id}），流转至【${nextNodeName}】`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.19.62',
    relatedId: targetTask.id,
  };

  return {
    tasks: nextTasks,
    requests: nextRequests,
    releases: nextReleases,
    approvalRecords: [actionRec, ...params.approvalRecords],
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
    nextStageLabel: nextNodeName,
  };
}

/**
 * 5. 商务审核（条件触发）
 * 通过 -> GM审核（如启用）-> 否则 BU总审核（固定必经）
 */
export function applyCommercialReviewDecision(params: {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  requestId: string;
  decision: 'approve' | 'reject';
  comment: string;
  pricingBasisMaterial?: string;
  businessConfirmMaterial?: string;
  operator: string;
  operatorAccount: string;
  operatorRole: string;
}): {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  nextStageLabel?: string;
  error?: string;
} {
  const req = params.requests.find((r) => r.id === params.requestId);
  const rel = params.releases.find((r) => r.requestId === params.requestId);
  if (!req || !rel) {
    return {
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到待商务审核的配置申请记录',
    };
  }
  if (!params.comment.trim()) {
    return {
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '请填写商务审核意见',
    };
  }

  const ts = nowTimestamp();
  const approved = params.decision === 'approve';
  const needGm = rel.gmApproval.required;

  const actionRec: ApprovalActionRecord = {
    id: `APR-${Date.now()}`,
    requestId: req.id,
    oaRequestNo: req.oaRequestNo,
    requestTitle: req.title,
    projectName: req.projectName,
    stageType: '商务审核',
    approverName: params.operator,
    approverAccount: params.operatorAccount,
    approverRoleLabel: params.operatorRole,
    nodeName: '商务审核',
    level: req.highestRiskLevel,
    result: approved ? '审批通过' : '审批驳回',
    comment: params.comment.trim(),
    handledAt: ts,
  };

  if (!approved) {
    const nextRequests = params.requests.map((r) =>
      r.id === req.id
        ? {
            ...r,
            status: '已驳回' as const,
            currentNodeName: '商务审核已驳回',
            stageTimeline: updateTimelineStage(r.stageTimeline, 'commercial_review', {
              status: 'rejected',
              assigneeName: params.operator,
              handledAt: ts,
              comment: params.comment.trim(),
            }),
            approvalFlow: r.approvalFlow.map((n) =>
              n.approverRole === 'business_reviewer'
                ? { ...n, status: 'rejected' as const, handledAt: ts, comment: params.comment.trim() }
                : n
            ),
            updatedAt: ts,
          }
        : r
    );
    const nextReleases = params.releases.map((item) =>
      item.requestId === req.id
        ? {
            ...item,
            status: '已驳回' as const,
            commercialReview: {
              ...item.commercialReview,
              status: '已驳回' as const,
              reviewerName: params.operator,
              reviewedAt: ts,
              comment: params.comment.trim(),
            },
          }
        : item
    );
    const notif: SystemNotification = {
      id: `NTF-${Date.now()}-COMM-REJ`,
      title: `商务审核驳回：${req.projectName}（${req.id}）`,
      content: `商务审核人员${params.operator}已驳回本单：「${params.comment.trim()}」。`,
      targetRoles: ['product', 'project_manager', 'admin'],
      targetPage: 'requests',
      relatedId: req.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    };
    const log: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: '商务审核',
      actionContent: `驳回配置申请 ${req.id}：${params.comment.trim()}`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.18.92',
      relatedId: req.id,
    };
    return {
      requests: nextRequests,
      releases: nextReleases,
      approvalRecords: [actionRec, ...params.approvalRecords],
      notifications: [notif, ...params.notifications],
      auditLogs: [log, ...params.auditLogs],
      nextStageLabel: '已驳回',
    };
  }

  const nextStatus: ApprovalRequest['status'] = needGm ? '待GM审核' : '待BU总审核';
  const nextNodeName = needGm ? '待GM审核（分公司GM）' : '待BU总审核（固定必经）';

  const nextRequests = params.requests.map((r) => {
    if (r.id !== req.id) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'commercial_review', {
      status: 'completed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: params.comment.trim(),
    });
    if (needGm) {
      timeline = updateTimelineStage(timeline, 'gm_approval', { status: 'current' });
    } else {
      timeline = updateTimelineStage(timeline, 'bu_approval', { status: 'current' });
    }
    return {
      ...r,
      status: nextStatus,
      currentNodeName: nextNodeName,
      stageTimeline: timeline,
      approvalFlow: r.approvalFlow.map((n) => {
        if (n.approverRole === 'business_reviewer') {
          return { ...n, status: 'approved' as const, handledAt: ts, comment: params.comment.trim() };
        }
        if (needGm && n.approverRole === 'gm') return { ...n, status: 'current' as const };
        if (!needGm && n.approverRole === 'bu_head') return { ...n, status: 'current' as const };
        return n;
      }),
      updatedAt: ts,
    };
  });

  const nextReleases = params.releases.map((item) =>
    item.requestId === req.id
      ? {
          ...item,
          status: nextStatus,
          commercialReview: {
            ...item.commercialReview,
            status: '商务审核通过' as const,
            reviewerName: params.operator,
            reviewedAt: ts,
            pricingBasisMaterial:
              params.pricingBasisMaterial || item.commercialReview.pricingBasisMaterial,
            businessConfirmMaterial:
              params.businessConfirmMaterial || item.commercialReview.businessConfirmMaterial,
            comment: params.comment.trim(),
          },
        }
      : item
  );

  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-COMM-OK`,
    title: `${nextStatus}：${req.projectName}（${req.id}）`,
    content: `商务审核已通过，本单已流转至【${nextNodeName}】。`,
    targetRoles: [needGm ? 'gm' : 'bu_head', 'admin'],
    targetPage: needGm ? 'gm-approval' : 'bu-approval',
    relatedId: req.id,
    createdAt: ts,
    read: false,
    channel: 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '商务审核',
    actionContent: `商务审核通过 ${req.id}，流转至【${nextNodeName}】`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.18.92',
    relatedId: req.id,
  };

  return {
    requests: nextRequests,
    releases: nextReleases,
    approvalRecords: [actionRec, ...params.approvalRecords],
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
    nextStageLabel: nextNodeName,
  };
}

/**
 * 6. GM审核（条件触发，分公司GM）
 * V1.1 强制规则：GM审核通过后必须继续进入「BU总审核」，绝不直接进入「待正式发布」，绝不代表已生效！
 */
export function applyGmApprovalDecision(params: {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  requestId: string;
  decision: 'approve' | 'reject';
  comment: string;
  operator: string;
  operatorAccount: string;
  operatorRole: string;
}): {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  nextStageLabel?: string;
  error?: string;
} {
  const req = params.requests.find((r) => r.id === params.requestId);
  const rel = params.releases.find((r) => r.requestId === params.requestId);
  if (!req || !rel) {
    return {
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到待GM审核记录',
    };
  }
  if (!params.comment.trim()) {
    return {
      requests: params.requests,
      releases: params.releases,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '请填写GM审核意见',
    };
  }

  const ts = nowTimestamp();
  const approved = params.decision === 'approve';

  const actionRec: ApprovalActionRecord = {
    id: `APR-${Date.now()}`,
    requestId: req.id,
    oaRequestNo: req.oaRequestNo,
    requestTitle: req.title,
    projectName: req.projectName,
    stageType: 'GM审核',
    approverName: params.operator,
    approverAccount: params.operatorAccount,
    approverRoleLabel: params.operatorRole,
    nodeName: 'GM审核（分公司GM）',
    level: req.highestRiskLevel,
    result: approved ? '审批通过' : '审批驳回',
    comment: params.comment.trim(),
    handledAt: ts,
  };

  if (!approved) {
    const nextRequests = params.requests.map((r) =>
      r.id === req.id
        ? {
            ...r,
            status: '已驳回' as const,
            currentNodeName: 'GM审核已驳回',
            stageTimeline: updateTimelineStage(r.stageTimeline, 'gm_approval', {
              status: 'rejected',
              assigneeName: params.operator,
              handledAt: ts,
              comment: params.comment.trim(),
            }),
            approvalFlow: r.approvalFlow.map((n) =>
              n.approverRole === 'gm'
                ? { ...n, status: 'rejected' as const, handledAt: ts, comment: params.comment.trim() }
                : n
            ),
            updatedAt: ts,
          }
        : r
    );
    const nextReleases = params.releases.map((item) =>
      item.requestId === req.id
        ? {
            ...item,
            status: '已驳回' as const,
            gmApproval: {
              ...item.gmApproval,
              status: '已驳回' as const,
              gmApprovedBy: params.operator,
              gmApprovedAt: ts,
              gmComment: params.comment.trim(),
            },
          }
        : item
    );
    const notif: SystemNotification = {
      id: `NTF-${Date.now()}-GM-REJ`,
      title: `GM审核驳回：${req.projectName}（${req.id}）`,
      content: `分公司GM ${params.operator} 驳回了配置申请：「${params.comment.trim()}」。`,
      targetRoles: ['product', 'project_manager', 'admin'],
      targetPage: 'requests',
      relatedId: req.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    };
    const log: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: 'GM审核',
      actionContent: `分公司GM驳回 ${req.id}：${params.comment.trim()}`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.18.88',
      relatedId: req.id,
    };
    return {
      requests: nextRequests,
      releases: nextReleases,
      approvalRecords: [actionRec, ...params.approvalRecords],
      notifications: [notif, ...params.notifications],
      auditLogs: [log, ...params.auditLogs],
      nextStageLabel: '已驳回',
    };
  }

  // 严格流转至 BU总审核（固定必经）
  const nextRequests = params.requests.map((r) => {
    if (r.id !== req.id) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'gm_approval', {
      status: 'completed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: `${params.comment.trim()}（已转交BU总审核，尚未正式生效）`,
    });
    timeline = updateTimelineStage(timeline, 'bu_approval', {
      status: 'current',
      comment: '待BU总执行最终必经审批',
    });
    return {
      ...r,
      status: '待BU总审核' as const,
      currentNodeName: '待BU总审核（固定必经）',
      stageTimeline: timeline,
      approvalFlow: r.approvalFlow.map((n) => {
        if (n.approverRole === 'gm') {
          return { ...n, status: 'approved' as const, handledAt: ts, comment: params.comment.trim() };
        }
        if (n.approverRole === 'bu_head') return { ...n, status: 'current' as const };
        return n;
      }),
      updatedAt: ts,
    };
  });

  const nextReleases = params.releases.map((item) =>
    item.requestId === req.id
      ? {
          ...item,
          status: '待BU总审核' as const,
          gmApproval: {
            ...item.gmApproval,
            status: 'GM审核通过' as const,
            gmApprovedBy: params.operator,
            gmApprovedAt: ts,
            gmComment: params.comment.trim(),
          },
          buApproval: {
            required: true as const,
            status: '待BU总审核' as const,
          },
        }
      : item
  );

  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-TO-BU`,
    title: `待BU总审核（固定必经）：${req.projectName}（${req.id}）`,
    content: `分公司GM ${params.operator} 已审核通过（尚未正式生效），请BU总审批。只有BU总审核通过后方可进入待正式发布队列。`,
    targetRoles: ['bu_head', 'admin'],
    targetPage: 'bu-approval',
    relatedId: req.id,
    createdAt: ts,
    read: false,
    channel: 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: 'GM审核',
    actionContent: `分公司GM审核通过 ${req.id}，继续流转至固定必经节点【BU总审核】（尚未正式发布生效）`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.18.88',
    relatedId: req.id,
  };

  return {
    requests: nextRequests,
    releases: nextReleases,
    approvalRecords: [actionRec, ...params.approvalRecords],
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
    nextStageLabel: '待BU总审核（固定必经）',
  };
}

/**
 * 7. BU总审核（V1.1 固定必经独立节点）
 * - 只有 BU总 或 系统管理员 可审批
 * - 驳回 -> 已驳回，严禁进入正式发布
 * - 通过 -> 待正式发布（仍未正式生效，严禁提前发送“配置已生效”通知！）
 */
export function applyBuApprovalDecision(params: {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  changeRecords: ConfigChangeRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  requestId: string;
  decision: 'approve' | 'reject';
  comment: string;
  operator: string;
  operatorAccount: string;
  operatorRole: string;
  roleDef: RoleDefinition;
}): {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  changeRecords: ConfigChangeRecord[];
  approvalRecords: ApprovalActionRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  nextStageLabel?: string;
  error?: string;
} {
  if (!params.roleDef.canBuApprove) {
    return {
      requests: params.requests,
      releases: params.releases,
      changeRecords: params.changeRecords,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '仅「BU总」角色可执行BU总审核，其他角色无权审批或跳过',
    };
  }
  const req = params.requests.find((r) => r.id === params.requestId);
  const rel = params.releases.find((r) => r.requestId === params.requestId);
  if (!req || !rel) {
    return {
      requests: params.requests,
      releases: params.releases,
      changeRecords: params.changeRecords,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '未找到待BU总审核的配置申请记录',
    };
  }
  if (!params.comment.trim()) {
    return {
      requests: params.requests,
      releases: params.releases,
      changeRecords: params.changeRecords,
      approvalRecords: params.approvalRecords,
      notifications: params.notifications,
      auditLogs: params.auditLogs,
      error: '请填写BU总审核意见',
    };
  }

  const ts = nowTimestamp();
  const approved = params.decision === 'approve';

  const actionRec: ApprovalActionRecord = {
    id: `APR-${Date.now()}`,
    requestId: req.id,
    oaRequestNo: req.oaRequestNo,
    requestTitle: req.title,
    projectName: req.projectName,
    stageType: 'BU总审核',
    approverName: params.operator,
    approverAccount: params.operatorAccount,
    approverRoleLabel: params.operatorRole,
    nodeName: 'BU总审核（固定必经）',
    level: req.highestRiskLevel,
    result: approved ? '审批通过' : '审批驳回',
    comment: params.comment.trim(),
    handledAt: ts,
  };

  if (!approved) {
    const nextRequests = params.requests.map((r) =>
      r.id === req.id
        ? {
            ...r,
            status: '已驳回' as const,
            currentNodeName: 'BU总审核已驳回（禁止正式发布）',
            stageTimeline: updateTimelineStage(r.stageTimeline, 'bu_approval', {
              status: 'rejected',
              assigneeName: params.operator,
              handledAt: ts,
              comment: params.comment.trim(),
            }),
            approvalFlow: r.approvalFlow.map((n) =>
              n.approverRole === 'bu_head'
                ? { ...n, status: 'rejected' as const, handledAt: ts, comment: params.comment.trim() }
                : n
            ),
            updatedAt: ts,
          }
        : r
    );
    const nextReleases = params.releases.map((item) =>
      item.requestId === req.id
        ? {
            ...item,
            status: '已驳回' as const,
            buApproval: {
              required: true as const,
              status: '已驳回' as const,
              approverName: params.operator,
              approvedAt: ts,
              comment: params.comment.trim(),
            },
          }
        : item
    );
    const notif: SystemNotification = {
      id: `NTF-${Date.now()}-BU-REJ`,
      title: `BU总审核驳回：${req.projectName}（${req.id}）`,
      content: `BU总 ${params.operator} 已驳回本单，不允许进入正式发布：「${params.comment.trim()}」。`,
      targetRoles: ['product', 'project_manager', 'developer', 'admin'],
      targetPage: 'requests',
      relatedId: req.id,
      createdAt: ts,
      read: false,
      channel: 'OA待办通知',
    };
    const log: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: 'BU总审核',
      actionContent: `BU总驳回 ${req.id}（不允许进入正式发布）：${params.comment.trim()}`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.18.99',
      relatedId: req.id,
    };
    return {
      requests: nextRequests,
      releases: nextReleases,
      changeRecords: params.changeRecords,
      approvalRecords: [actionRec, ...params.approvalRecords],
      notifications: [notif, ...params.notifications],
      auditLogs: [log, ...params.auditLogs],
      nextStageLabel: '已驳回',
    };
  }

  // BU总审核通过 -> 待正式发布（重要：不发送“已生效通知”！）
  const nextRequests = params.requests.map((r) => {
    if (r.id !== req.id) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'bu_approval', {
      status: 'completed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: `${params.comment.trim()}（待配置开发人员正式发布后生效）`,
    });
    timeline = updateTimelineStage(timeline, 'formal_release', {
      status: 'current',
      comment: '全部前置审批（含BU总审核）已通过，待执行生产正式发布',
    });
    return {
      ...r,
      status: '待正式发布' as const,
      currentNodeName: '待正式发布（BU总已审，尚未生效）',
      stageTimeline: timeline,
      approvalFlow: r.approvalFlow.map((n) =>
        n.approverRole === 'bu_head'
          ? { ...n, status: 'approved' as const, handledAt: ts, comment: params.comment.trim() }
          : n
      ),
      updatedAt: ts,
    };
  });

  const nextReleases = params.releases.map((item) =>
    item.requestId === req.id
      ? {
          ...item,
          status: '待正式发布' as const,
          buApproval: {
            required: true as const,
            status: 'BU总审核通过' as const,
            approverName: params.operator,
            approvedAt: ts,
            comment: params.comment.trim(),
          },
          releaseReadyNotifiedAt: ts,
        }
      : item
  );

  const nextChanges = params.changeRecords.map((chg) =>
    chg.requestId === req.id
      ? { ...chg, releaseStatus: '待正式发布' as const }
      : chg
  );

  // 仅通知开发人员可执行正式发布，绝不发送“已生效”通知
  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-READY-REL`,
    title: `待正式发布通知：${req.projectName}（${req.id}）`,
    content: `BU总 ${params.operator} 已审核通过（当前尚未正式生效），请配置开发人员前往「正式发布」执行生产发布。`,
    targetRoles: ['developer', 'admin'],
    targetPage: 'formal-release',
    relatedId: rel.id,
    createdAt: ts,
    read: false,
    channel: 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: 'BU总审核',
    actionContent: `BU总审核通过 ${req.id}，进入【待正式发布】队列（未正式发布前不标记已生效、不发送生效通知）`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.18.99',
    relatedId: req.id,
  };

  return {
    requests: nextRequests,
    releases: nextReleases,
    changeRecords: nextChanges,
    approvalRecords: [actionRec, ...params.approvalRecords],
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
    nextStageLabel: '待正式发布',
  };
}

/**
 * 正式发布硬性门禁校验
 * V1.1 强制校验：BU总审核必须通过，否则一律拦截！
 */
export function validateReleasePreconditions(params: {
  request: ApprovalRequest;
  task?: ExecutionTask;
  release: ReleaseRecord;
  roleDef: RoleDefinition;
}): { allowed: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!params.roleDef.canFormalRelease) {
    reasons.push('当前角色无「正式发布」执行权限（须由配置开发人员执行）');
  }
  if (!params.task || params.task.devStatus !== '自测通过') {
    reasons.push('开发配置自测尚未通过');
  }
  if (!params.task || params.task.pmVerify.status !== '验证通过') {
    reasons.push('项目经理审核验证尚未通过');
  }
  if (
    params.release.commercialReview.required &&
    params.release.commercialReview.status !== '商务审核通过'
  ) {
    reasons.push('必需的「商务审核」尚未通过');
  }
  if (
    params.release.gmApproval.required &&
    params.release.gmApproval.status !== 'GM审核通过'
  ) {
    reasons.push('必需的「GM审核」尚未通过');
  }
  // V1.1 硬性门禁：BU总审核不允许跳过
  if (!params.release.buApproval || params.release.buApproval.status !== 'BU总审核通过') {
    reasons.push('固定必经节点「BU总审核」尚未通过，严禁正式发布');
  }

  return { allowed: reasons.length === 0, reasons };
}

/**
 * 8. 正式发布 + 9. 发布结果通知
 * - 失败：状态标记为「发布失败」，记录原因，绝不标记已生效，绝不发送生效成功通知，绝不同步客服速查表
 * - 成功：状态标记为「已发布/已生效」，更新配置当前值，归档版本记录，同步客服速查表公开信息，并通过 OA 发送「发布结果通知」
 */
export function executeFormalRelease(params: {
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  releases: ReleaseRecord[];
  configItems: ConfigItem[];
  versionRecords: ConfigVersionRecord[];
  changeRecords: ConfigChangeRecord[];
  supportLookups: SupportQuickLookupItem[];
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  releaseId: string;
  simulateOutcome: 'success' | 'failure';
  releaseNote: string;
  failureReason?: string;
  operator: string;
  operatorRole: string;
  roleDef: RoleDefinition;
}): {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  configItems: ConfigItem[];
  versionRecords: ConfigVersionRecord[];
  changeRecords: ConfigChangeRecord[];
  supportLookups: SupportQuickLookupItem[];
  oaDemands: OaDemandRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  error?: string;
  outcome?: 'success' | 'failure';
} {
  const release = params.releases.find((r) => r.id === params.releaseId);
  if (!release) {
    return {
      ...params,
      error: '未找到待正式发布记录',
    };
  }
  const request = params.requests.find((r) => r.id === release.requestId);
  const task = params.tasks.find((t) => t.requestId === release.requestId);
  if (!request) {
    return {
      ...params,
      error: '未找到关联申请单',
    };
  }

  const guard = validateReleasePreconditions({
    request,
    task,
    release,
    roleDef: params.roleDef,
  });
  if (!guard.allowed) {
    const ts = nowTimestamp();
    const blockLog: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: '正式发布门禁',
      actionContent: `拦截违规发布 ${release.id}（${request.id}）：${guard.reasons.join('；')}`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.19.12',
      relatedId: release.id,
    };
    return {
      ...params,
      auditLogs: [blockLog, ...params.auditLogs],
      error: `发布被门禁拦截：${guard.reasons.join('；')}`,
    };
  }

  const ts = nowTimestamp();

  if (params.simulateOutcome === 'failure') {
    const reason =
      params.failureReason?.trim() || '生产网关节点同步超时（HTTP 504），已自动回滚保持旧配置';
    const nextReleases = params.releases.map((r) =>
      r.id === release.id
        ? {
            ...r,
            status: '发布失败' as const,
            publisherName: params.operator,
            failureReason: reason,
            releaseNote: params.releaseNote.trim(),
            retryCount: (r.retryCount || 0) + 1,
            releasedAt: ts,
          }
        : r
    );
    const nextRequests = params.requests.map((r) =>
      r.id === request.id
        ? {
            ...r,
            status: '发布失败' as const,
            currentNodeName: '正式发布失败（未生效，待重试）',
            stageTimeline: updateTimelineStage(r.stageTimeline, 'formal_release', {
              status: 'failed',
              assigneeName: params.operator,
              handledAt: ts,
              comment: `发布失败：${reason}`,
            }),
            updatedAt: ts,
          }
        : r
    );
    const nextChanges = params.changeRecords.map((chg) =>
      chg.requestId === request.id
        ? { ...chg, releaseStatus: '发布失败' as const }
        : chg
    );
    const log: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: '正式发布',
      actionContent: `正式发布失败 ${release.id}（${request.id}）：${reason}（未标记为已生效、未发送生效成功通知）`,
      operatedAt: ts,
      result: '失败',
      ipAddress: '10.32.19.12',
      relatedId: release.id,
    };
    return {
      ...params,
      requests: nextRequests,
      releases: nextReleases,
      changeRecords: nextChanges,
      auditLogs: [log, ...params.auditLogs],
      outcome: 'failure',
    };
  }

  // 发布成功：更新配置、归档版本、同步客服速查表、发送 OA「发布结果通知」
  const notifiedTargets = ['项目经理', '产品经理', '客服人员'];
  const nextReleases = params.releases.map((r) =>
    r.id === release.id
      ? {
          ...r,
          status: '已发布/已生效' as const,
          publisherName: params.operator,
          releaseNote: params.releaseNote.trim() || '生产环境配置已正式发布并生效',
          failureReason: undefined,
          releasedAt: ts,
          releaseNotifiedAt: ts,
          releaseNotifiedTargets: notifiedTargets,
        }
      : r
  );

  const nextRequests = params.requests.map((r) => {
    if (r.id !== request.id) return r;
    let timeline = updateTimelineStage(r.stageTimeline, 'formal_release', {
      status: 'completed',
      assigneeName: params.operator,
      handledAt: ts,
      comment: params.releaseNote.trim() || '正式环境发布成功，配置已正式生效',
    });
    timeline = updateTimelineStage(timeline, 'release_notify', {
      status: 'completed',
      assigneeName: notifiedTargets.join('、'),
      handledAt: ts,
      comment: `已通过OA向${notifiedTargets.join('、')}发送正式发布结果通知（生效时间：${ts}）`,
    });
    return {
      ...r,
      status: '已发布/已生效' as const,
      currentNodeName: '已发布/已生效',
      stageTimeline: timeline,
      updatedAt: ts,
    };
  });

  const nextConfigItems = params.configItems.map((cfg) => {
    const matched = request.items.find((i) => i.configId === cfg.id);
    if (!matched) return cfg;
    return {
      ...cfg,
      currentValue: matched.afterValue,
      version: release.releaseVersion,
      updatedAt: ts,
    };
  });

  const newVersions: ConfigVersionRecord[] = request.items.map((item, idx) => ({
    id: `VER-${Date.now().toString().slice(-5)}-${idx}`,
    configId: item.configId,
    configName: item.configName,
    configCode: item.configCode,
    projectName: request.projectName,
    version: release.releaseVersion,
    beforeValue: item.beforeValue,
    afterValue: item.afterValue,
    changeReason: item.changeReason,
    publisher: params.operator,
    publishedAt: ts,
    requestId: request.id,
  }));

  const nextChanges = params.changeRecords.map((chg) =>
    chg.requestId === request.id
      ? { ...chg, releaseStatus: '已发布/已生效' as const }
      : chg
  );

  // 同步客服速查表公开信息（仅公开已生效内容，不包含任何合同/分润/成本信息）
  const hasLookup = params.supportLookups.some(
    (s) => s.projectName.includes(request.projectName.slice(0, 4))
  );
  const nextLookups: SupportQuickLookupItem[] = hasLookup
    ? params.supportLookups.map((s) =>
        s.projectName.includes(request.projectName.slice(0, 4))
          ? {
              ...s,
              supportsBzt: true,
              isPubliclyPublished: true,
              sourceRequestId: request.id,
              publishedVersion: release.releaseVersion,
              updatedAt: ts,
            }
          : s
      )
    : [
        {
          id: `SUP-${Date.now().toString().slice(-4)}`,
          province: '江苏省',
          platformName: request.platformName,
          projectName: request.projectName,
          caName: request.relatedCa,
          supportsBzt: true,
          supportedCertTypes: ['企业证书', '个人证书'],
          sellingPrices: [{ certType: '企业证书', actionType: '新办/续期', priceText: '以最新公示为准' }],
          tenderPackageInfo: `${request.title}（已于 ${ts} 正式发布生效）`,
          caReviewPhone: '400-828-0777',
          invoicePhone: '400-828-0777 转 3',
          supportPhone: '400-928-0095',
          handlingGuide: '已正式发布生效，可按标证通标准流程引导用户办理。',
          standardReply: `您好，${request.projectName}已正式支持标证通最新配置服务，具体可登录标证通APP查询办理。`,
          sourceRequestId: request.id,
          publishedVersion: release.releaseVersion,
          isPubliclyPublished: true,
          updatedAt: ts,
        },
        ...params.supportLookups,
      ];

  const nextOaDemands = params.oaDemands.map((d) =>
    d.oaRequestNo === request.oaRequestNo
      ? { ...d, status: '已上线完结' as const }
      : d
  );

  // 仅发布成功后发送「发布结果通知」
  const releaseNotify: SystemNotification = {
    id: `NTF-${Date.now()}-REL-DONE`,
    title: `发布结果通知：${request.projectName}（${request.id}）已正式生效`,
    content: `申请单号：${request.id} | 变更内容：${release.configNameSummary} | 发布结果：发布成功 | 发布时间：${ts} | 当前状态：已发布/已生效（客服速查表已同步更新）。`,
    targetRoles: ['project_manager', 'product', 'support', 'admin'],
    targetPage: 'formal-release',
    relatedId: request.id,
    createdAt: ts,
    read: false,
    channel: '发布结果通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '正式发布',
    actionContent: `正式发布成功 ${release.id}（${request.id}），配置已生效、已同步客服速查表并发送OA发布结果通知`,
    operatedAt: ts,
    result: '成功',
    ipAddress: '10.32.19.12',
    relatedId: release.id,
  };

  return {
    requests: nextRequests,
    releases: nextReleases,
    configItems: nextConfigItems,
    versionRecords: [...newVersions, ...params.versionRecords],
    changeRecords: nextChanges,
    supportLookups: nextLookups,
    oaDemands: nextOaDemands,
    notifications: [releaseNotify, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
    outcome: 'success',
  };
}

/**
 * 历史版本回滚：只能发起新的配置变更申请草稿，严禁绕过审批与BU总审核
 */
export function createRollbackApprovalDraft(params: {
  version: ConfigVersionRecord;
  configItems: ConfigItem[];
  workflowTemplates: WorkflowTemplate[];
  levelRules: ApprovalLevelRule[];
  applicant: string;
  applicantAccount: string;
  contact: string;
}): ApprovalRequest {
  const ts = nowTimestamp();
  const cfg = params.configItems.find((c) => c.id === params.version.configId);
  const risk: RiskLevel = cfg?.riskLevel || '二级';
  const item: RequestConfigChangeItem = {
    configId: params.version.configId,
    configCode: params.version.configCode,
    configName: params.version.configName,
    categoryName: cfg?.categoryName || '影响客户端展示/流程类配置',
    riskLevel: risk,
    affectsClient: cfg?.affectsClient ?? true,
    dataSource: '标证通管理端',
    beforeValue: cfg?.currentValue || params.version.afterValue,
    afterValue: params.version.beforeValue,
    changeReason: `申请恢复至历史版本 ${params.version.version} 变更前状态（原申请单 ${params.version.requestId}）`,
    impactNote: '版本恢复同样须走完测试自测、PM验证及BU总审核，严禁绕过审批',
  };
  const tpl = matchWorkflowTemplate({
    templates: params.workflowTemplates,
    involvesPricingOrBusiness: cfg?.categoryId === 'cat-finance',
    requestType: '历史版本恢复',
  });
  const plan = resolveWorkflowPlan({
    template: tpl,
    involvesPricingOrBusiness: cfg?.categoryId === 'cat-finance',
    involvesContractOrProfitShare: false,
    highestRiskLevel: risk,
  });

  return {
    id: `CFG-RB-${Date.now().toString().slice(-5)}`,
    oaRequestNo: `OA-RB-${Date.now().toString().slice(-5)}`,
    title: `【版本恢复】${params.version.projectName} - ${params.version.configName} 回退至 ${params.version.version} 变更前`,
    projectName: params.version.projectName,
    platformName: params.version.projectName,
    relatedCa: '沿用当前平台CA',
    applicant: params.applicant,
    applicantAccount: params.applicantAccount,
    contact: params.contact,
    requestType: '历史版本恢复',
    involvesPricingOrBusiness: cfg?.categoryId === 'cat-finance',
    involvesContractOrProfitShare: false,
    contractValidationStatus: '不涉及运营核实事项',
    workflowTemplateId: tpl.id,
    workflowTemplateName: tpl.name,
    designatedVerifierName: DEFAULT_ROLE_ASSIGNEE.project_manager,
    designatedVerifierPhone: '13812345678',
    plannedTime: ts,
    background: `由版本管理台发起回滚草稿，目标恢复版本 ${params.version.version}。`,
    reason: item.changeReason,
    impactScope: cfg?.applicableScope || params.version.projectName,
    source: '版本恢复',
    sourceVersionId: params.version.id,
    items: [item],
    highestRiskLevel: risk,
    categorySummary: item.categoryName,
    status: '待提交',
    currentNodeName: '待提交（版本恢复草稿）',
    approvalFlow: buildApprovalFlow(risk, plan, params.levelRules),
    stageTimeline: buildInitialStageTimeline({
      plan,
      pmName: DEFAULT_ROLE_ASSIGNEE.project_manager,
      applicant: params.applicant,
      developerName: DEFAULT_ROLE_ASSIGNEE.developer,
      designatedVerifierName: DEFAULT_ROLE_ASSIGNEE.project_manager,
      submittedAt: ts,
      submitted: false,
    }),
    impactAssessment: {
      affectsClientBusiness: item.affectsClient,
      affectsCertHandling: false,
      affectsSealAndCa: false,
      affectsFinanceOrContract: cfg?.categoryId === 'cat-finance',
      affectsOtherSystems: false,
      needsNotification: true,
      riskDescription: '历史版本回滚前须在测试环境重新完成配置与自测验证',
      rollbackPlan: '如恢复后出现异常可再次回切至当前版本值',
      testVerificationPlan: '执行后按开发自测与项目经理验证清单逐项确认',
    },
    attachments: [],
    submittedAt: ts,
    updatedAt: ts,
  };
}

/**
 * 客服速查表筛选：严格仅返回已正式发布生效（isPubliclyPublished === true）的数据
 */
export function filterSupportQuickLookups(params: {
  items: SupportQuickLookupItem[];
  keyword?: string;
  province?: string;
  caName?: string;
  platformType?: string;
  businessType?: '' | 'bzt' | 'cert' | 'cloud' | 'tender';
}): SupportQuickLookupItem[] {
  const q = (params.keyword || '').trim().toLowerCase();
  return params.items.filter((item) => {
    if (!item.isPubliclyPublished) return false;
    if (params.province && item.province !== params.province) return false;
    if (params.caName && !item.caName.includes(params.caName)) return false;
    if (params.platformType && (item.platformType || '公共资源交易平台') !== params.platformType) {
      return false;
    }
    if (params.businessType === 'bzt' && !item.supportsBzt) return false;
    if (params.businessType === 'cert' && item.supportsCert === false) return false;
    if (params.businessType === 'cloud' && !item.supportsCloudCert) return false;
    if (params.businessType === 'tender' && !item.supportsTender) return false;
    if (q) {
      const hay = [
        item.platformName,
        item.projectName,
        item.caName,
        item.province,
        item.platformType || '',
        item.tenderPackageInfo,
        item.supportPhone,
        item.caReviewPhone,
        item.invoicePhone,
        item.handlingGuide,
        item.standardReply,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * 紧急变更绿色通道：包含紧急审批、执行、BU总补充审核（固定必经，不可跳过）、24h补齐证据
 */
export function applyEmergencyAction(params: {
  emergencies: EmergencyChangeRecord[];
  notifications?: SystemNotification[];
  auditLogs: AuditLogEntry[];
  emergencyId: string;
  action: 'approve' | 'reject' | 'execute' | 'supplement' | 'bu_approve' | 'bu_reject';
  operator: string;
  operatorRole: string;
  note?: string;
  execResult?: string;
  attachmentName?: string;
}): {
  emergencies: EmergencyChangeRecord[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
} {
  const ts = nowTimestamp();
  const target = params.emergencies.find((e) => e.id === params.emergencyId);
  const notifs = [...(params.notifications || [])];

  const nextEmergencies = params.emergencies.map((em) => {
    if (em.id !== params.emergencyId) return em;
    if (params.action === 'approve') {
      return {
        ...em,
        approvalStatus: '审批通过' as const,
        approver: params.operator,
        approvedAt: ts,
        approvalComment: params.note || '同意紧急变更先执行，并限24h补齐佐证材料及完成BU总补充审核',
      };
    }
    if (params.action === 'reject') {
      return {
        ...em,
        approvalStatus: '已驳回' as const,
        approver: params.operator,
        approvedAt: ts,
        approvalComment: params.note || '紧急依据不足，驳回并请改走常规变更流程',
      };
    }
    if (params.action === 'execute') {
      return {
        ...em,
        execStatus: '已执行' as const,
        executedBy: params.operator,
        executedAt: ts,
        execResult: params.execResult || '紧急生产参数切换成功，业务恢复正常（待BU总补充审核与24h材料补齐）',
      };
    }
    if (params.action === 'bu_approve') {
      return {
        ...em,
        buReviewStatus: 'BU总审核通过' as const,
        buReviewer: params.operator,
        buReviewedAt: ts,
        buReviewComment: params.note || '已核查紧急授权与实际执行结果，BU总补充审核通过',
      };
    }
    if (params.action === 'bu_reject') {
      return {
        ...em,
        buReviewStatus: 'BU总审核不通过' as const,
        buReviewer: params.operator,
        buReviewedAt: ts,
        buReviewComment: params.note || 'BU总补充审核未通过，请立即按整改意见回退或补救',
        rectificationNote: params.note || '需在24小时内回退至变更前配置并提交复盘报告',
      };
    }
    return {
      ...em,
      materialStatus: '已补齐' as const,
      remainingSeconds: 0,
      supplementedAt: ts,
      supplementNote: params.note || '已补齐关联故障单、执行前后参数快照及验证截图',
      attachments: params.attachmentName
        ? [...em.attachments, params.attachmentName]
        : em.attachments,
    };
  });

  if (target && (params.action === 'bu_reject' || params.action === 'approve' || params.action === 'execute')) {
    notifs.unshift({
      id: `NTF-${Date.now()}-EMG`,
      title: `【高优OA】紧急变更${params.action === 'bu_reject' ? 'BU总审核不通过（需整改回退）' : params.action === 'execute' ? '已执行待BU总补充审核' : '已授权执行'}：${target.id}`,
      content: `${params.operator} 对紧急变更「${target.title}」执行了操作：${params.note || params.execResult || params.action}`,
      targetRoles:
        params.action === 'execute'
          ? ['bu_head', 'admin']
          : ['developer', 'project_manager', 'bu_head', 'admin'],
      targetPage: 'emergency-changes',
      relatedId: target.id,
      createdAt: ts,
      read: false,
      priority: '高优',
      channel: 'OA待办通知',
    });
  }

  const actionLabel: Record<typeof params.action, string> = {
    approve: '紧急审批通过',
    reject: '紧急审批驳回',
    execute: '执行生产紧急变更',
    bu_approve: 'BU总补充审核通过',
    bu_reject: 'BU总补充审核不通过（记录整改/回退要求）',
    supplement: '补齐24小时紧急佐证材料',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '紧急变更',
    actionContent: `${actionLabel[params.action]}（${params.emergencyId}）${params.note ? `：${params.note}` : ''}`,
    operatedAt: ts,
    result: params.action === 'reject' || params.action === 'bu_reject' ? '拦截' : '成功',
    ipAddress: '10.32.19.12',
    relatedId: params.emergencyId,
  };

  return {
    emergencies: nextEmergencies,
    notifications: notifs,
    auditLogs: [log, ...params.auditLogs],
  };
}

/**
 * 多平台批量配置 & 平台上线申请：整单通过 BU总审核 后，按平台独立执行正式发布与记录结果。
 * 硬约束：
 * 1. 若主申请单 BU总审核未通过，严禁任何单个平台单独发布！
 * 2. 发布失败的平台不得标记为已生效或上线，不得同步客服速查表。
 * 3. 发布成功的平台独立记录生效时间、更新客服速查表与平台目录。
 */
export function executePerPlatformRelease(params: {
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  releases: ReleaseRecord[];
  supportLookups: SupportQuickLookupItem[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  releaseId: string;
  detailId: string;
  outcome: 'success' | 'failure';
  failureReason?: string;
  operator: string;
  operatorRole: string;
  roleDef: RoleDefinition;
}): {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  supportLookups: SupportQuickLookupItem[];
  notifications: SystemNotification[];
  auditLogs: AuditLogEntry[];
  error?: string;
} {
  const release = params.releases.find((r) => r.id === params.releaseId);
  if (!release) {
    return { ...params, error: '未找到对应发布单' };
  }
  const request = params.requests.find((r) => r.id === release.requestId);
  if (!request) {
    return { ...params, error: '未找到关联主申请单' };
  }
  if (!params.roleDef.canFormalRelease) {
    return { ...params, error: '当前角色无「正式发布」权限' };
  }
  if (release.buApproval.status !== 'BU总审核通过') {
    const ts = nowTimestamp();
    const blockLog: AuditLogEntry = {
      id: `LOG-${Date.now()}`,
      operator: params.operator,
      operatorRole: params.operatorRole,
      module: '正式发布门禁',
      actionContent: `拦截违规分平台发布 ${release.id}（${request.id}）：主申请单尚未通过BU总审核，严禁单个平台绕过整单审批发布`,
      operatedAt: ts,
      result: '拦截',
      ipAddress: '10.32.19.12',
      relatedId: release.id,
    };
    return {
      ...params,
      auditLogs: [blockLog, ...params.auditLogs],
      error: '整单「BU总审核」尚未通过，不允许任何平台单独发布！',
    };
  }

  const ts = nowTimestamp();
  const isSuccess = params.outcome === 'success';
  const failMsg = params.failureReason?.trim() || '目标平台回调校验超时（HTTP 504），已保持原配置未生效';

  let targetPlatformName = '';
  let nextBatchResults = release.platformReleaseResults;
  let nextLaunchResults = release.platformLaunchResults;

  if (nextBatchResults && nextBatchResults.some((d) => d.id === params.detailId)) {
    nextBatchResults = nextBatchResults.map((d) => {
      if (d.id !== params.detailId) return d;
      targetPlatformName = d.platformName;
      return {
        ...d,
        releaseStatus: isSuccess ? '发布成功' : '发布失败',
        changeStatus: isSuccess ? '已生效' : '未生效（发布失败）',
        releasedAt: ts,
        effectiveAt: isSuccess ? ts : undefined,
        publisherName: params.operator,
        failureReason: isSuccess ? undefined : failMsg,
      };
    });
  }

  if (nextLaunchResults && nextLaunchResults.some((d) => d.id === params.detailId)) {
    nextLaunchResults = nextLaunchResults.map((d) => {
      if (d.id !== params.detailId) return d;
      targetPlatformName = d.platformName;
      return {
        ...d,
        releaseStatus: isSuccess ? '发布成功' : '发布失败',
        releasedAt: ts,
        effectiveAt: isSuccess ? ts : undefined,
        publisherName: params.operator,
        failureReason: isSuccess ? undefined : failMsg,
      };
    });
  }

  if (!targetPlatformName) {
    return { ...params, error: '未找到目标平台发布明细' };
  }

  const allStatuses = [
    ...(nextBatchResults || []).map((d) => d.releaseStatus),
    ...(nextLaunchResults || []).map((d) => d.releaseStatus),
  ];
  const allSucceeded = allStatuses.length > 0 && allStatuses.every((s) => s === '发布成功');
  const anyFailed = allStatuses.some((s) => s === '发布失败');
  const overallReleaseStatus: ReleaseRecord['status'] = allSucceeded
    ? '已发布/已生效'
    : anyFailed
      ? '发布失败'
      : '发布中';
  const overallReqStatus: ApprovalRequest['status'] = allSucceeded
    ? '已发布/已生效'
    : anyFailed
      ? '发布失败'
      : '发布中';

  const successCount = allStatuses.filter((s) => s === '发布成功').length;
  const failCount = allStatuses.filter((s) => s === '发布失败').length;
  const pendingCount = allStatuses.length - successCount - failCount;

  const nextReleases = params.releases.map((r) =>
    r.id === release.id
      ? {
          ...r,
          status: overallReleaseStatus,
          publisherName: params.operator,
          releasedAt: ts,
          releaseNotifiedAt: allSucceeded ? ts : r.releaseNotifiedAt,
          releaseNotifiedTargets: allSucceeded
            ? ['项目经理', '产品经理', '客服人员']
            : r.releaseNotifiedTargets,
          failureReason: anyFailed
            ? `共 ${allStatuses.length} 个平台：成功 ${successCount}、失败 ${failCount}、待发布 ${pendingCount}`
            : undefined,
          platformReleaseResults: nextBatchResults,
          platformLaunchResults: nextLaunchResults,
        }
      : r
  );

  const nextRequests = params.requests.map((r) => {
    if (r.id !== request.id) return r;
    const summaryLabel = allSucceeded
      ? `全部 ${allStatuses.length} 个平台已发布生效`
      : `发布进度：成功 ${successCount} / 失败 ${failCount} / 待发布 ${pendingCount}`;
    let timeline = updateTimelineStage(r.stageTimeline, 'formal_release', {
      status: allSucceeded ? 'completed' : anyFailed ? 'failed' : 'current',
      assigneeName: params.operator,
      handledAt: ts,
      comment: summaryLabel,
    });
    if (allSucceeded) {
      timeline = updateTimelineStage(timeline, 'release_notify', {
        status: 'completed',
        assigneeName: '项目经理、产品经理、客服人员',
        handledAt: ts,
        comment: `全部平台发布成功，已发送OA发布结果通知`,
      });
    }
    return {
      ...r,
      status: overallReqStatus,
      currentNodeName: allSucceeded ? '已发布/已生效' : summaryLabel,
      batchDetails: nextBatchResults ?? r.batchDetails,
      platformLaunchDetails: nextLaunchResults ?? r.platformLaunchDetails,
      stageTimeline: timeline,
      updatedAt: ts,
    };
  });

  // 仅发布成功的平台同步更新客服速查表，发布失败严禁展示为已上线！
  let nextLookups = params.supportLookups;
  if (isSuccess) {
    const launchMatch = (nextLaunchResults || []).find((d) => d.id === params.detailId);
    if (launchMatch) {
      const exists = nextLookups.some((l) => l.platformName === launchMatch.platformName);
      if (exists) {
        nextLookups = nextLookups.map((l) =>
          l.platformName === launchMatch.platformName
            ? {
                ...l,
                supportsBzt: launchMatch.supportsBzt,
                supportsCert: launchMatch.supportsCert,
                supportsCloudCert: launchMatch.supportsCloudCert,
                supportsTender: launchMatch.supportsTender,
                tenderPackageInfo: launchMatch.tenderPackage,
                billingMode: launchMatch.billingMode,
                commercialNote: launchMatch.commercialNote,
                supportPhone: launchMatch.supportPhone,
                caReviewPhone: launchMatch.caReviewPhone,
                invoicePhone: launchMatch.invoicePhone,
                handlingGuide: launchMatch.handlingGuide,
                standardReply: launchMatch.standardReply,
                isPubliclyPublished: true,
                sourceRequestId: request.id,
                publishedVersion: release.releaseVersion,
                updatedAt: ts,
              }
            : l
        );
      } else {
        nextLookups = [
          {
            id: `SUP-${Date.now().toString().slice(-4)}`,
            province: launchMatch.province,
            platformType: launchMatch.platformType,
            accessUrl: launchMatch.accessUrl,
            platformName: launchMatch.platformName,
            projectName: launchMatch.projectName,
            caName: launchMatch.caName,
            supportsBzt: launchMatch.supportsBzt,
            supportsCert: launchMatch.supportsCert,
            supportsCloudCert: launchMatch.supportsCloudCert,
            supportsTender: launchMatch.supportsTender,
            supportedCertTypes: launchMatch.supportsCloudCert
              ? ['企业证书', '个人证书', '云证书']
              : ['企业证书', '个人证书'],
            sellingPrices: [
              { certType: '企业证书', actionType: '新办/续期', priceText: launchMatch.caPublicPrice },
            ],
            tenderPackageInfo: launchMatch.tenderPackage,
            billingMode: launchMatch.billingMode,
            commercialNote: launchMatch.commercialNote,
            caReviewPhone: launchMatch.caReviewPhone,
            invoicePhone: launchMatch.invoicePhone,
            supportPhone: launchMatch.supportPhone,
            handlingGuide: launchMatch.handlingGuide,
            standardReply: launchMatch.standardReply,
            sourceRequestId: request.id,
            publishedVersion: release.releaseVersion,
            isPubliclyPublished: true,
            updatedAt: ts,
          },
          ...nextLookups,
        ];
      }
    }
  }

  const notif: SystemNotification = {
    id: `NTF-${Date.now()}-PLAT-${isSuccess ? 'OK' : 'FAIL'}`,
    title: isSuccess
      ? `平台发布成功通知：${targetPlatformName}（${request.id}）`
      : `平台发布失败告警：${targetPlatformName}（${request.id}）`,
    content: isSuccess
      ? `主申请单 ${request.id} 下平台「${targetPlatformName}」已发布成功并正式生效，客服速查表已同步更新（当前进度：成功 ${successCount}/${allStatuses.length}）。`
      : `主申请单 ${request.id} 下平台「${targetPlatformName}」发布失败（原因：${failMsg}），该平台未标记上线或生效。`,
    targetRoles: isSuccess
      ? ['project_manager', 'product', 'support', 'admin']
      : ['developer', 'project_manager', 'product', 'admin'],
    targetPage: 'formal-release',
    relatedId: release.id,
    createdAt: ts,
    read: false,
    priority: isSuccess ? '普通' : '高优',
    channel: isSuccess ? '发布结果通知' : 'OA待办通知',
  };

  const log: AuditLogEntry = {
    id: `LOG-${Date.now()}`,
    operator: params.operator,
    operatorRole: params.operatorRole,
    module: '多平台正式发布',
    actionContent: isSuccess
      ? `主申请单 ${request.id}（整单已过BU总）下平台「${targetPlatformName}」发布成功并生效，已同步客服速查表`
      : `主申请单 ${request.id} 下平台「${targetPlatformName}」发布失败（未标记生效）：${failMsg}`,
    operatedAt: ts,
    result: isSuccess ? '成功' : '失败',
    ipAddress: '10.32.19.12',
    relatedId: request.id,
  };

  return {
    requests: nextRequests,
    releases: nextReleases,
    supportLookups: nextLookups,
    notifications: [notif, ...params.notifications],
    auditLogs: [log, ...params.auditLogs],
  };
}


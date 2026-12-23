import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_CONFIG_ITEMS,
  INITIAL_EMERGENCY_CHANGES,
  INITIAL_LEVEL_RULES,
  INITIAL_OA_DEMANDS,
  INITIAL_RELEASE_RECORDS,
  INITIAL_REQUESTS,
  INITIAL_ROLE_DEFINITIONS,
  INITIAL_SUPPORT_LOOKUPS,
  INITIAL_VERSION_RECORDS,
  INITIAL_WORKFLOW_TEMPLATES,
} from '../data/prototypeSeed';
import {
  applyBuApprovalDecision,
  applyCommercialReviewDecision,
  applyEmergencyAction,
  applyGmApprovalDecision,
  buildApprovalFlow,
  buildInitialStageTimeline,
  canUserExecutePmVerify,
  createRollbackApprovalDraft,
  executeFormalRelease,
  executePerPlatformRelease,
  filterSupportQuickLookups,
  resolveWorkflowPlan,
  submitConfigRequest,
  submitDevConfigAndSelfTest,
  submitPmVerificationResult,
  validateReleasePreconditions,
} from './workflowEngine';

const getRole = (key: string) => {
  const found = INITIAL_ROLE_DEFINITIONS.find((r) => r.key === key);
  assert.ok(found, `Missing role definition: ${key}`);
  return found;
};

test('resolveWorkflowPlan: BU总审核 is ALWAYS mandatory even when commercial and GM are disabled', () => {
  const regularTpl = INITIAL_WORKFLOW_TEMPLATES.find((t) => t.id === 'WF-TPL-01')!;
  const plan = resolveWorkflowPlan({
    template: regularTpl,
    involvesPricingOrBusiness: false,
    involvesContractOrProfitShare: false,
    highestRiskLevel: '一级',
  });
  assert.equal(plan.needCommercialReview, false);
  assert.equal(plan.needGmApproval, false);
  assert.equal(plan.needBuApproval, true);
  assert.ok(plan.commercialSkipReason?.length);
  assert.ok(plan.gmSkipReason?.length);

  const timeline = buildInitialStageTimeline({
    plan,
    pmName: '赵建国',
    oaRequestNo: 'OA-TEST-01',
    applicant: '钱铭',
    developerName: '张敏',
    designatedVerifierName: '赵建国',
    submittedAt: '2026-04-12 10:00',
    submitted: true,
  });
  assert.equal(timeline.length, 9);
  assert.equal(timeline[2].stageKey, 'dev_config_self_test');
  assert.equal(timeline[4].status, 'skipped');
  assert.equal(timeline[5].status, 'skipped');
  assert.equal(timeline[6].stageKey, 'bu_approval');
  assert.notEqual(timeline[6].status, 'skipped');

  const flow = buildApprovalFlow('一级', plan, INITIAL_LEVEL_RULES);
  assert.equal(flow[2].approverRole, 'bu_head');
  assert.notEqual(flow[2].status, 'skipped');
});

test('Full V1.1 lifecycle: submit -> merged dev_config_self_test -> PM verify -> Commercial -> GM -> BU总 -> Formal Release (fail then success)', () => {
  const draft = {
    ...INITIAL_REQUESTS.find((r) => r.id === 'CFG-20260409')!,
    id: 'CFG-TEST-LIFE',
    oaRequestNo: 'OA-TEST-LIFE',
    involvesPricingOrBusiness: true,
    involvesContractOrProfitShare: true,
    opsMatters: {
      contract: true,
      profitShare: true,
      payee: false,
      settlement: true,
      verifyContent: '核实新项目签约主体与分润口径',
    },
  };

  // 1. Submit config request -> 开发配置自测中 + notifies ops
  const s1 = submitConfigRequest({
    requests: [],
    tasks: [],
    changeRecords: [],
    oaDemands: INITIAL_OA_DEMANDS,
    notifications: [],
    auditLogs: [],
    request: draft,
    operator: '钱铭',
    operatorRole: '产品经理',
  });
  assert.equal(s1.requests[0].status, '开发配置自测中');
  assert.equal(s1.tasks[0].devStatus, '开发配置自测中');
  const opsNotif = s1.notifications.find((n) => n.channel === '运营事项通知');
  assert.ok(opsNotif);
  assert.ok(opsNotif.targetRoles.includes('ops'));
  assert.ok(opsNotif.targetRoles.includes('admin'));
  assert.ok(opsNotif.content.includes('营收对账平台'));
  assert.ok(opsNotif.content.includes('无需在标证通管理端做反馈'));
  assert.ok(s1.requests[0].opsMatters?.notifiedAt);

  const taskId = s1.tasks[0].id;

  // 2. Developer fails self-test first -> stays 开发配置自测中 and blocks PM verify
  const s2Fail = submitDevConfigAndSelfTest({
    tasks: s1.tasks,
    requests: s1.requests,
    approvalRecords: [],
    notifications: s1.notifications,
    auditLogs: s1.auditLogs,
    taskId,
    operator: '张敏',
    operatorRole: '配置开发人员',
    devConfigNote: '测试环境调整配置',
    testEnvConfiguredValues: s1.tasks[0].testEnvConfiguredValues,
    selfTestResult: '不通过',
    selfTestNote: '扫码回跳异常',
  });
  assert.equal(s2Fail.requests[0].status, '开发配置自测中');
  assert.equal(
    canUserExecutePmVerify({ roleDef: getRole('project_manager'), task: s2Fail.tasks[0] }).allowed,
    false
  );

  // 3. Developer fixes and passes merged dev_config_self_test -> 待项目经理验证
  const s2Pass = submitDevConfigAndSelfTest({
    tasks: s2Fail.tasks,
    requests: s2Fail.requests,
    approvalRecords: s2Fail.approvalRecords,
    notifications: s2Fail.notifications,
    auditLogs: s2Fail.auditLogs,
    taskId,
    operator: '张敏',
    operatorRole: '配置开发人员',
    devConfigNote: '修复回跳参数并完成测试环境配置',
    testEnvConfiguredValues: s1.tasks[0].testEnvConfiguredValues,
    selfTestResult: '通过',
    selfTestNote: '自测扫码登录和签章全流程正常',
  });
  assert.equal(s2Pass.requests[0].status, '待项目经理验证');

  // Developer is forbidden from running PM verification
  assert.equal(
    canUserExecutePmVerify({ roleDef: getRole('developer'), task: s2Pass.tasks[0] }).allowed,
    false
  );

  // 4. PM verification passes -> 待商务审核
  const s3Pm = submitPmVerificationResult({
    tasks: s2Pass.tasks,
    requests: s2Pass.requests,
    releases: [],
    approvalRecords: s2Pass.approvalRecords,
    notifications: s2Pass.notifications,
    auditLogs: s2Pass.auditLogs,
    workflowTemplates: INITIAL_WORKFLOW_TEMPLATES,
    taskId,
    operator: '赵建国',
    operatorRole: '项目经理/交付人员',
    operatorAccount: 'zhaojianguo',
    roleDef: getRole('project_manager'),
    passed: true,
    note: '核对测试环境实际配置无误',
    checklist: {
      configAccurate: true,
      matchesRequest: true,
      noImpactOnExisting: true,
      clientNormal: true,
      noException: true,
    },
    testEnvActualValues: s2Pass.tasks[0].pmVerify.testEnvActualValues,
  });
  assert.equal(s3Pm.requests[0].status, '待商务审核');

  // 5. Commercial approves -> 待GM审核
  const s4Comm = applyCommercialReviewDecision({
    requests: s3Pm.requests,
    releases: s3Pm.releases,
    approvalRecords: s3Pm.approvalRecords,
    notifications: s3Pm.notifications,
    auditLogs: s3Pm.auditLogs,
    requestId: 'CFG-TEST-LIFE',
    decision: 'approve',
    comment: '商务核验无误',
    operator: '周婷',
    operatorAccount: 'zhouting',
    operatorRole: '商务审核人员',
  });
  assert.equal(s4Comm.requests[0].status, '待GM审核');

  // 6. GM approves -> MUST go to 待BU总审核 (NEVER straight to 待正式发布)
  const s5Gm = applyGmApprovalDecision({
    requests: s4Comm.requests,
    releases: s4Comm.releases,
    approvalRecords: s4Comm.approvalRecords,
    notifications: s4Comm.notifications,
    auditLogs: s4Comm.auditLogs,
    requestId: 'CFG-TEST-LIFE',
    decision: 'approve',
    comment: '分公司GM同意，转BU总审核',
    operator: '周明远',
    operatorAccount: 'zhoumingyuan',
    operatorRole: '分公司GM',
  });
  assert.equal(s5Gm.requests[0].status, '待BU总审核');
  assert.equal(
    validateReleasePreconditions({
      request: s5Gm.requests[0],
      task: s3Pm.tasks[0],
      release: s5Gm.releases[0],
      roleDef: getRole('developer'),
    }).allowed,
    false
  );

  // Non-BU role cannot approve BU总审核
  const badBu = applyBuApprovalDecision({
    requests: s5Gm.requests,
    releases: s5Gm.releases,
    changeRecords: s1.changeRecords,
    approvalRecords: s5Gm.approvalRecords,
    notifications: s5Gm.notifications,
    auditLogs: s5Gm.auditLogs,
    requestId: 'CFG-TEST-LIFE',
    decision: 'approve',
    comment: '越权尝试',
    operator: '周明远',
    operatorAccount: 'zhoumingyuan',
    operatorRole: '分公司GM',
    roleDef: getRole('gm'),
  });
  assert.ok(badBu.error);

  // 7. BU总 approves -> 待正式发布 (NO 发布结果通知 yet!)
  const s6Bu = applyBuApprovalDecision({
    requests: s5Gm.requests,
    releases: s5Gm.releases,
    changeRecords: s1.changeRecords,
    approvalRecords: s5Gm.approvalRecords,
    notifications: s5Gm.notifications,
    auditLogs: s5Gm.auditLogs,
    requestId: 'CFG-TEST-LIFE',
    decision: 'approve',
    comment: 'BU总最终审批通过',
    operator: '郑浩然',
    operatorAccount: 'zhenghaoran',
    operatorRole: 'BU总',
    roleDef: getRole('bu_head'),
  });
  assert.equal(s6Bu.requests[0].status, '待正式发布');
  assert.equal(
    s6Bu.notifications.some((n) => n.channel === '发布结果通知'),
    false
  );

  // 8a. Formal release FAILURE -> 发布失败, NO effective notification, NO lookup sync
  const relId = s6Bu.releases[0].id;
  const s7Fail = executeFormalRelease({
    requests: s6Bu.requests,
    tasks: s3Pm.tasks,
    releases: s6Bu.releases,
    configItems: INITIAL_CONFIG_ITEMS,
    versionRecords: INITIAL_VERSION_RECORDS,
    changeRecords: s6Bu.changeRecords,
    supportLookups: INITIAL_SUPPORT_LOOKUPS,
    oaDemands: s1.oaDemands,
    notifications: s6Bu.notifications,
    auditLogs: s6Bu.auditLogs,
    releaseId: relId,
    simulateOutcome: 'failure',
    releaseNote: '首次发布尝试',
    failureReason: '节点超时回滚',
    operator: '张敏',
    operatorRole: '配置开发人员',
    roleDef: getRole('developer'),
  });
  assert.equal(s7Fail.requests[0].status, '发布失败');
  assert.equal(
    s7Fail.notifications.some((n) => n.channel === '发布结果通知'),
    false
  );
  assert.equal(s7Fail.releases[0].releaseNotifiedAt, undefined);

  // 8b. Formal release SUCCESS -> 已发布/已生效, sends OA 发布结果通知 & syncs lookup
  const s7Ok = executeFormalRelease({
    requests: s7Fail.requests,
    tasks: s3Pm.tasks,
    releases: s7Fail.releases,
    configItems: s7Fail.configItems,
    versionRecords: s7Fail.versionRecords,
    changeRecords: s7Fail.changeRecords,
    supportLookups: s7Fail.supportLookups,
    oaDemands: s7Fail.oaDemands,
    notifications: s7Fail.notifications,
    auditLogs: s7Fail.auditLogs,
    releaseId: relId,
    simulateOutcome: 'success',
    releaseNote: '重试发布成功',
    operator: '张敏',
    operatorRole: '配置开发人员',
    roleDef: getRole('developer'),
  });
  assert.equal(s7Ok.requests[0].status, '已发布/已生效');
  assert.ok(s7Ok.releases[0].releaseNotifiedAt);
  assert.ok(s7Ok.notifications.some((n) => n.channel === '发布结果通知'));
  assert.equal(
    s7Ok.requests[0].stageTimeline.find((s) => s.stageKey === 'release_notify')?.status,
    'completed'
  );
});

test('PM verification skips Commercial & GM for regular template but STILL requires BU总审核', () => {
  const req = INITIAL_REQUESTS.find((r) => r.id === 'CFG-20260404')!;
  const task = {
    id: 'TSK-REG',
    requestId: req.id,
    oaRequestNo: req.oaRequestNo,
    requestTitle: req.title,
    projectName: req.projectName,
    platformName: req.platformName,
    relatedCa: req.relatedCa,
    categorySummary: req.categorySummary,
    developerName: '张敏',
    plannedExecTime: req.plannedTime,
    devStatus: '自测通过' as const,
    testEnvConfiguredValues: [],
    selfTest: {
      testerName: '张敏',
      testedAt: '2026-04-11 15:00',
      result: '通过' as const,
      note: 'ok',
    },
    pmVerify: {
      status: '待验证' as const,
      designatedVerifierName: '赵建国',
      designatedVerifierPhone: '13812345678',
      boundPhoneVerified: true,
      testEnvActualValues: [],
    },
    createdAt: '2026-04-11 09:00',
  };

  const res = submitPmVerificationResult({
    tasks: [task],
    requests: [req],
    releases: [],
    approvalRecords: [],
    notifications: [],
    auditLogs: [],
    workflowTemplates: INITIAL_WORKFLOW_TEMPLATES,
    taskId: task.id,
    operator: '赵建国',
    operatorRole: '项目经理/交付人员',
    operatorAccount: 'zhaojianguo',
    roleDef: getRole('project_manager'),
    passed: true,
    note: '核对无误',
    checklist: {
      configAccurate: true,
      matchesRequest: true,
      noImpactOnExisting: true,
      clientNormal: true,
      noException: true,
    },
    testEnvActualValues: [],
  });
  assert.equal(res.requests[0].status, '待BU总审核');
  assert.equal(res.releases[0].commercialReview.status, '已跳过');
  assert.equal(res.releases[0].gmApproval.status, '已跳过');
  assert.equal(res.releases[0].buApproval.status, '待BU总审核');
});

test('Emergency change supports mandatory BU总补充审核 and high-priority OA notification', () => {
  const em = INITIAL_EMERGENCY_CHANGES.find((e) => e.id === 'EMG-20260412-02')!;
  const rej = applyEmergencyAction({
    emergencies: [em],
    notifications: [],
    auditLogs: [],
    emergencyId: em.id,
    action: 'bu_reject',
    operator: '郑浩然',
    operatorRole: 'BU总',
    note: '缺少回退验证截图，需整改回退',
  });
  assert.equal(rej.emergencies[0].buReviewStatus, 'BU总审核不通过');
  assert.ok(rej.emergencies[0].rectificationNote?.includes('缺少回退验证截图'));
  assert.equal(rej.notifications[0].priority, '高优');
});

test('Support lookup is readable by all roles, keeps support restricted to lookup only, and only returns published items', () => {
  for (const r of INITIAL_ROLE_DEFINITIONS) {
    assert.ok(
      r.allowedPages.includes('support-lookup'),
      `Role ${r.key} must have read-only support-lookup access`
    );
    if (r.key === 'support') {
      assert.deepEqual(r.allowedPages, ['support-lookup']);
    }
  }
  const visible = filterSupportQuickLookups({ items: INITIAL_SUPPORT_LOOKUPS });
  assert.ok(visible.length > 0);
  assert.ok(visible.every((x) => x.isPubliclyPublished));
});

test('Version rollback creates draft that must pass approval (not effective directly)', () => {
  const ver = INITIAL_VERSION_RECORDS[0];
  const draft = createRollbackApprovalDraft({
    version: ver,
    configItems: INITIAL_CONFIG_ITEMS,
    workflowTemplates: INITIAL_WORKFLOW_TEMPLATES,
    levelRules: INITIAL_LEVEL_RULES,
    applicant: '钱铭',
    applicantAccount: 'qianming',
    contact: '13800001004',
  });
  assert.equal(draft.status, '待提交');
  assert.equal(draft.source, '版本恢复');
  assert.equal(
    draft.stageTimeline.find((s) => s.stageKey === 'bu_approval')?.status,
    'pending'
  );
  assert.equal(INITIAL_RELEASE_RECORDS.some((r) => r.status === '发布失败'), true);
});

test('Platform launch request ALWAYS requires commercial review AND BU总审核', () => {
  const regularTpl = INITIAL_WORKFLOW_TEMPLATES.find((t) => t.id === 'WF-TPL-01')!;
  const plan = resolveWorkflowPlan({
    template: regularTpl,
    involvesPricingOrBusiness: false,
    involvesContractOrProfitShare: false,
    highestRiskLevel: '一级',
    requestType: '平台上线申请',
  });
  assert.equal(plan.needCommercialReview, true);
  assert.equal(plan.needBuApproval, true);
});

test('Daily info change exempts OA demand registration while keeping BU总审核 mandatory', () => {
  const regularTpl = INITIAL_WORKFLOW_TEMPLATES.find((t) => t.id === 'WF-TPL-01')!;
  const plan = resolveWorkflowPlan({
    template: regularTpl,
    involvesPricingOrBusiness: false,
    involvesContractOrProfitShare: false,
    highestRiskLevel: '一级',
    requestType: '日常信息变更',
  });
  const timeline = buildInitialStageTimeline({
    plan,
    pmName: '赵建国',
    demandSource: '日常信息变更',
    infoSource: '客服反馈',
    applicant: '钱铭',
    developerName: '张敏',
    designatedVerifierName: '赵建国',
    submittedAt: '2026-04-12 10:00',
    submitted: true,
  });
  assert.equal(timeline.find((s) => s.stageKey === 'oa_register')?.status, 'skipped');
  assert.equal(timeline.find((s) => s.stageKey === 'bu_approval')?.status, 'pending');
});

test('Per-platform release blocks before BU总 approval and tracks independent success/failure after', () => {
  const baseReq = INITIAL_REQUESTS[0];
  const reqId = 'CFG-BATCH-TEST';
  const relId = 'REL-BATCH-TEST';
  const p1 = {
    id: 'BP-1',
    platformId: 'PLAT-1',
    platformName: '盐城市公共资源交易平台',
    projectName: '盐城市公共资源交易中心',
    province: '江苏省',
    caName: '江苏CA',
    configId: 'cfg-1',
    configCode: 'TEST_KEY',
    configName: '登录页默认扫码',
    beforeValue: '否',
    afterValue: '是',
    changeStatus: '审批通过' as const,
    releaseStatus: '待发布' as const,
  };
  const p2 = {
    ...p1,
    id: 'BP-2',
    platformId: 'PLAT-2',
    platformName: '淮安市公共资源交易平台',
    projectName: '淮安市公共资源交易中心',
  };

  // Blocked when BU总 not approved yet
  const blocked = executePerPlatformRelease({
    requests: [{ ...baseReq, id: reqId, requestType: '多平台批量配置', batchDetails: [p1, p2] }],
    tasks: [],
    releases: [
      {
        ...INITIAL_RELEASE_RECORDS[0],
        id: relId,
        requestId: reqId,
        buApproval: { required: true, status: '待BU总审核' },
        platformReleaseResults: [p1, p2],
      },
    ],
    supportLookups: INITIAL_SUPPORT_LOOKUPS,
    notifications: [],
    auditLogs: [],
    releaseId: relId,
    detailId: 'BP-1',
    outcome: 'success',
    operator: '张敏',
    operatorRole: '配置开发人员',
    roleDef: getRole('developer'),
  });
  assert.ok(blocked.error);

  // After BU总 approved: p1 succeeds, p2 fails -> overall 发布失败, p1 已生效, p2 未生效
  const r1 = executePerPlatformRelease({
    requests: [{ ...baseReq, id: reqId, requestType: '多平台批量配置', batchDetails: [p1, p2] }],
    tasks: [],
    releases: [
      {
        ...INITIAL_RELEASE_RECORDS[0],
        id: relId,
        requestId: reqId,
        buApproval: { required: true, status: 'BU总审核通过' },
        platformReleaseResults: [p1, p2],
      },
    ],
    supportLookups: INITIAL_SUPPORT_LOOKUPS,
    notifications: [],
    auditLogs: [],
    releaseId: relId,
    detailId: 'BP-1',
    outcome: 'success',
    operator: '张敏',
    operatorRole: '配置开发人员',
    roleDef: getRole('developer'),
  });
  assert.equal(r1.error, undefined);
  assert.equal(r1.releases[0].status, '发布中');
  assert.equal(r1.releases[0].platformReleaseResults?.[0].releaseStatus, '发布成功');

  const r2 = executePerPlatformRelease({
    requests: r1.requests,
    tasks: [],
    releases: r1.releases,
    supportLookups: r1.supportLookups,
    notifications: r1.notifications,
    auditLogs: r1.auditLogs,
    releaseId: relId,
    detailId: 'BP-2',
    outcome: 'failure',
    failureReason: '节点超时',
    operator: '张敏',
    operatorRole: '配置开发人员',
    roleDef: getRole('developer'),
  });
  assert.equal(r2.releases[0].status, '发布失败');
  assert.equal(r2.releases[0].platformReleaseResults?.[0].changeStatus, '已生效');
  assert.equal(r2.releases[0].platformReleaseResults?.[1].changeStatus, '未生效（发布失败）');
});


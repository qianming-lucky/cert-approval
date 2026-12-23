export type RoleKey =
  | 'admin'
  | 'project_manager'
  | 'product'
  | 'developer'
  | 'business_reviewer'
  | 'gm'
  | 'bu_head'
  | 'ops'
  | 'support';

export type TopModuleKey =
  | 'dashboard'
  | 'approval'
  | 'config'
  | 'support'
  | 'audit'
  | 'system';

export type PageKey =
  | 'dashboard'
  | 'requests'
  | 'new-request'
  | 'my-todos'
  | 'request-detail'
  | 'dev-config'
  | 'exec-detail'
  | 'pm-verify'
  | 'commercial-review'
  | 'gm-approval'
  | 'bu-approval'
  | 'formal-release'
  | 'approval-records'
  | 'emergency-changes'
  | 'config-items'
  | 'config-categories'
  | 'workflow-config'
  | 'approval-levels'
  | 'support-lookup'
  | 'audit-changes'
  | 'release-records'
  | 'audit-versions'
  | 'audit-logs'
  | 'sys-users'
  | 'sys-permissions';

export type RiskLevel = '一级' | '二级' | '三级';

export type DataSourceType = '标证通管理端' | '运营对账平台';

export type ConfigCategoryId =
  | 'cat-client'
  | 'cat-finance'
  | 'cat-internal'
  | 'cat-system';

export type BusinessCatalogKey =
  | '平台基础信息'
  | '平台业务能力'
  | '产品展示'
  | '商务展示'
  | '系统规则';

export type DemandSourceType = '正式业务需求' | '日常信息变更';

export type PlatformReleaseStatus = '待发布' | '发布中' | '发布成功' | '发布失败';

export interface PlatformCatalogItem {
  id: string;
  platformName: string;
  projectName: string;
  province: string;
  platformType: string;
  accessUrl: string;
  caName: string;
  supportsBzt: boolean;
  supportsCert: boolean;
  supportsCloudCert: boolean;
  supportsTender: boolean;
  supportsScanLogin: boolean;
  onlineStatus: '已上线' | '待上线' | '灰度中';
  supportPhone: string;
  caReviewPhone: string;
  invoicePhone: string;
  updatedAt: string;
}

export interface BatchPlatformConfigDetail {
  id: string;
  platformId: string;
  platformName: string;
  projectName: string;
  province: string;
  caName: string;
  configId: string;
  configCode: string;
  configName: string;
  beforeValue: string;
  afterValue: string;
  changeStatus: '待审批' | '审批通过' | '已驳回' | '已生效' | '未生效（发布失败）';
  releaseStatus: PlatformReleaseStatus;
  releasedAt?: string;
  effectiveAt?: string;
  publisherName?: string;
  failureReason?: string;
}

export interface PlatformLaunchDetail {
  id: string;
  platformName: string;
  province: string;
  platformType: string;
  accessUrl: string;
  projectName: string;
  caName: string;
  supportsBzt: boolean;
  supportsCert: boolean;
  supportsCloudCert: boolean;
  supportsTender: boolean;
  capabilityDesc: string;
  caPublicPrice: string;
  tenderPackage: string;
  billingMode: string;
  commercialNote: string;
  supportPhone: string;
  caReviewPhone: string;
  invoicePhone: string;
  handlingGuide: string;
  standardReply: string;
  releaseStatus: PlatformReleaseStatus;
  releasedAt?: string;
  effectiveAt?: string;
  publisherName?: string;
  failureReason?: string;
}

export interface OpsNotificationRecord {
  id: string;
  requestId: string;
  projectName: string;
  caName: string;
  matters: string[];
  verifyContent: string;
  applicant: string;
  appliedAt: string;
  notifiedTarget: string;
  notifiedAt: string;
  feedbackStatus: '待反馈' | '已线下反馈';
  feedbackContent?: string;
  feedbackAt?: string;
}

/**
 * V1.1 全流程 9 阶段定义：
 * 1. OA需求登记 (oa_register)
 * 2. 配置申请 (request_submit)
 * 3. 开发配置自测 (dev_config_self_test) —— 合并原开发配置与开发自测
 * 4. 项目经理审核验证 (pm_verify)
 * 5. 商务审核 (commercial_review) —— 条件触发
 * 6. GM审核 (gm_approval) —— 条件触发（分公司GM）
 * 7. BU总审核 (bu_approval) —— 固定必经，不允许跳过
 * 8. 正式发布 (formal_release)
 * 9. 发布结果通知 (release_notify) —— 仅发布成功后触发
 */
export type WorkflowStageKey =
  | 'oa_register'
  | 'request_submit'
  | 'dev_config_self_test'
  | 'pm_verify'
  | 'commercial_review'
  | 'gm_approval'
  | 'bu_approval'
  | 'formal_release'
  | 'release_notify';

export type StageTimelineStatus =
  | 'completed'
  | 'current'
  | 'pending'
  | 'skipped'
  | 'rejected'
  | 'failed';

export interface WorkflowStageEvent {
  stageKey: WorkflowStageKey;
  stageName: string;
  roleLabel: string;
  assigneeName: string;
  status: StageTimelineStatus;
  handledAt?: string;
  comment?: string;
  skipReason?: string;
}

export type RequestStatus =
  | '待提交'
  | '审批中'
  | '开发配置自测中'
  | '待项目经理验证'
  | '待商务审核'
  | '待GM审核'
  | '待BU总审核'
  | '待正式发布'
  | '发布中'
  | '已发布/已生效'
  | '已驳回'
  | '发布失败'
  | '紧急变更处理中'
  | '已撤销';

export type DevTaskStatus =
  | '开发配置自测中'
  | '自测不通过'
  | '自测通过';

export type PmVerifyStatus = '未开始' | '待验证' | '验证通过' | '验证不通过';

export type CommercialReviewStatus =
  | '已跳过'
  | '待商务审核'
  | '商务审核通过'
  | '已驳回';

export type GmApprovalStatus =
  | '已跳过'
  | '待GM审核'
  | 'GM审核通过'
  | '已驳回';

export type BuApprovalStatus =
  | '待BU总审核'
  | 'BU总审核通过'
  | '已驳回';

export type ReleaseStatus =
  | '待商务审核'
  | '待GM审核'
  | '待BU总审核'
  | '已驳回'
  | '待正式发布'
  | '发布中'
  | '发布失败'
  | '已发布/已生效'
  | '发布拦截';

export interface RoleDefinition {
  key: RoleKey;
  name: string;
  description: string;
  allowedPages: PageKey[];
  canApply: boolean;
  canOaRegister: boolean;
  canDevConfig: boolean;
  canPmVerify: boolean;
  canCommercialReview: boolean;
  canGmApprove: boolean;
  canBuApprove: boolean;
  canFormalRelease: boolean;
  canApproveEmergency: boolean;
  canManageConfigMeta: boolean;
  canViewSupportLookupOnly: boolean;
  canManageSystem: boolean;
}

export interface SystemUser {
  id: string;
  name: string;
  account: string;
  dept: string;
  role: RoleKey;
  phone: string;
  status: '启用' | '停用';
  lastLoginAt: string;
}

export interface OaDemandRecord {
  id: string;
  oaRequestNo: string;
  projectName: string;
  platformName: string;
  relatedCa: string;
  demandTitle: string;
  demandSummary: string;
  expectedLaunchDate: string;
  pmName: string;
  pmPhone: string;
  involvesPricingOrBusiness: boolean;
  status: '待产品发起申请' | '已关联配置申请' | '已上线完结';
  linkedRequestId?: string;
  createdAt: string;
}

export interface ConfigCategory {
  id: ConfigCategoryId;
  name: string;
  code: string;
  description: string;
  defaultRiskLevel: RiskLevel;
  mustApprove: boolean;
  status: '启用' | '停用';
}

export interface ConfigItem {
  id: string;
  name: string;
  code: string;
  moduleName: string;
  categoryId: ConfigCategoryId;
  categoryName: string;
  riskLevel: RiskLevel;
  affectsClient: boolean;
  dataSource: DataSourceType;
  currentValue: string;
  defaultValue: string;
  valueType: 'text' | 'select' | 'boolean' | 'number';
  options?: string[];
  paramRule: string;
  applicableScope: string;
  allowChangeRequest: boolean;
  status: '启用' | '停用';
  updatedAt: string;
  description: string;
  version: string;
  businessCatalog?: BusinessCatalogKey;
  applicablePlatform?: string;
  required?: boolean;
  allowBatch?: boolean;
  reviewRequirement?: string;
}

export interface RequestConfigChangeItem {
  configId: string;
  configCode: string;
  configName: string;
  categoryName: string;
  riskLevel: RiskLevel;
  affectsClient: boolean;
  dataSource: DataSourceType;
  beforeValue: string;
  afterValue: string;
  changeReason: string;
  impactNote?: string;
}

export interface ImpactAssessment {
  affectsClientBusiness: boolean;
  affectsCertHandling: boolean;
  affectsSealAndCa: boolean;
  affectsFinanceOrContract: boolean;
  affectsOtherSystems: boolean;
  needsNotification: boolean;
  riskDescription: string;
  rollbackPlan: string;
  testVerificationPlan: string;
}

export interface RequestAttachmentItem {
  id: string;
  category:
    | '项目接入信息确认表V4.3'
    | '需求说明'
    | '测试报告'
    | '商务确认材料'
    | '价格依据材料'
    | '普通附件';
  fileName: string;
  fileSize: string;
  uploaderName?: string;
  uploadedAt: string;
  note?: string;
}

export interface OpsMattersInfo {
  contract: boolean;
  profitShare: boolean;
  payee: boolean;
  settlement: boolean;
  verifyContent: string;
  notifiedTarget?: string;
  notifiedAt?: string;
  feedback?: string;
}

export interface ApprovalStepNode {
  id: string;
  level: RiskLevel;
  stepName: string;
  approverRole: RoleKey;
  approverRoleLabel: string;
  assigneeName: string;
  status: 'pending' | 'current' | 'approved' | 'rejected' | 'skipped';
  handledAt?: string;
  comment?: string;
  skipReason?: string;
}

export interface ApprovalRequest {
  id: string;
  oaRequestNo: string;
  title: string;
  projectName: string;
  platformName: string;
  relatedCa: string;
  moduleName?: string;
  businessScenario?: string;
  applicant: string;
  applicantAccount: string;
  contact: string;
  requestType:
    | '普通配置变更'
    | '多平台批量配置'
    | '平台上线申请'
    | '日常信息变更'
    | '新项目接入'
    | '价格/收费配置变更'
    | '历史版本恢复';
  demandSource?: DemandSourceType;
  infoSource?: string;
  businessOwner?: '项目组' | '商务' | '项目组与商务';
  ownerConfirmMaterial?: string;
  involvesPricingOrBusiness: boolean;
  involvesContractOrProfitShare: boolean;
  opsMatters?: OpsMattersInfo;
  relatedContractInfo?: string;
  contractValidationStatus?: '已通过OA通知运营核实' | '不涉及运营核实事项' | '待运营核实';
  workflowTemplateId: string;
  workflowTemplateName: string;
  designatedVerifierName: string;
  designatedVerifierPhone: string;
  plannedTime: string;
  background: string;
  reason: string;
  impactScope: string;
  source: '手动新建' | '版本恢复' | '多平台批量' | '平台上线';
  sourceVersionId?: string;
  items: RequestConfigChangeItem[];
  batchDetails?: BatchPlatformConfigDetail[];
  platformLaunchDetails?: PlatformLaunchDetail[];
  highestRiskLevel: RiskLevel;
  categorySummary: string;
  status: RequestStatus;
  currentNodeName: string;
  approvalFlow: ApprovalStepNode[];
  stageTimeline: WorkflowStageEvent[];
  impactAssessment: ImpactAssessment;
  attachments: RequestAttachmentItem[];
  submittedAt: string;
  updatedAt: string;
  opsSyncStatus?: string;
}

export interface ApprovalActionRecord {
  id: string;
  requestId: string;
  oaRequestNo?: string;
  requestTitle: string;
  projectName: string;
  stageType: '开发配置自测' | '项目经理审核验证' | '商务审核' | 'GM审核' | 'BU总审核';
  approverName: string;
  approverAccount: string;
  approverRoleLabel: string;
  nodeName: string;
  level: RiskLevel;
  result: '审批通过' | '审批驳回' | '验证通过' | '验证不通过' | '自测通过' | '自测不通过';
  comment: string;
  handledAt: string;
}

export interface ExecutionTask {
  id: string;
  requestId: string;
  oaRequestNo?: string;
  requestTitle: string;
  projectName: string;
  platformName: string;
  relatedCa: string;
  categorySummary: string;
  developerName: string;
  plannedExecTime: string;
  actualConfiguredAt?: string;
  devStatus: DevTaskStatus;
  devConfigNote?: string;
  testEnvConfiguredValues: Array<{
    configId: string;
    configName: string;
    testEnvValue: string;
  }>;
  selfTest?: {
    testerName: string;
    testedAt: string;
    result: '通过' | '不通过';
    note: string;
    attachment?: string;
  };
  mustRetestAfterReject?: boolean;
  pmVerify: {
    status: PmVerifyStatus;
    designatedVerifierName: string;
    designatedVerifierPhone: string;
    boundPhoneVerified: boolean;
    verifierName?: string;
    verifierAccount?: string;
    verifiedAt?: string;
    result?: '通过' | '不通过';
    note?: string;
    attachment?: string;
    checklist?: {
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
  };
  createdAt: string;
}

export interface ReleaseRecord {
  id: string;
  requestId: string;
  oaRequestNo?: string;
  taskId: string;
  configNameSummary: string;
  projectName: string;
  platformName: string;
  releaseVersion: string;
  publisherName?: string;
  status: ReleaseStatus;
  commercialReview: {
    required: boolean;
    status: CommercialReviewStatus;
    reviewerName?: string;
    reviewedAt?: string;
    pricingBasisMaterial?: string;
    businessConfirmMaterial?: string;
    comment?: string;
    skipReason?: string;
  };
  gmApproval: {
    required: boolean;
    levelType: '分公司GM' | '无需GM审核';
    status: GmApprovalStatus;
    gmApprovedBy?: string;
    gmApprovedAt?: string;
    gmComment?: string;
    skipReason?: string;
  };
  buApproval: {
    required: true;
    status: BuApprovalStatus;
    approverName?: string;
    approvedAt?: string;
    comment?: string;
  };
  releaseReadyNotifiedAt?: string;
  releaseNotifiedAt?: string;
  releaseNotifiedTargets?: string[];
  releaseNote?: string;
  failureReason?: string;
  retryCount?: number;
  releasedAt?: string;
  verifySummary: string;
  requestType?: ApprovalRequest['requestType'];
  platformReleaseResults?: BatchPlatformConfigDetail[];
  platformLaunchResults?: PlatformLaunchDetail[];
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  applicableCategories: ConfigCategoryId[];
  applicableScenarios: string[];
  commercialReview: {
    enabled: boolean;
    mandatoryForPricing: boolean;
    assignees: string[];
    roleKeys: RoleKey[];
  };
  gmApproval: {
    enabled: boolean;
    levelType: '分公司GM';
    assignees: string[];
    roleKeys: RoleKey[];
  };
  buApproval: {
    enabled: true;
    fixedMandatory: true;
    assignees: string[];
    roleKeys: RoleKey[];
  };
  approvalOrder: string[];
  rejectRule: '退回申请人修改' | '退回开发重新配置自测' | '按节点逐级退回';
  releaseRoleKeys: RoleKey[];
  releaseAssignees: string[];
  status: '启用' | '停用';
  updatedAt: string;
}

export interface ApprovalLevelRule {
  level: RiskLevel;
  approverRoleKey: RoleKey;
  approverRoleName: string;
  approverScope: string;
  applicableCategories: string[];
  ruleDescription: string;
  status: '启用' | '停用';
}

export interface ConfigChangeRecord {
  id: string;
  requestId: string;
  oaRequestNo?: string;
  configId: string;
  configName: string;
  projectName: string;
  changer: string;
  changedAt: string;
  changeType: '参数修改' | '新项目接入' | '版本恢复' | '紧急变更';
  releaseStatus: '未发布' | '待正式发布' | '已发布/已生效' | '发布失败';
  beforeValue: string;
  afterValue: string;
}

export interface ConfigVersionRecord {
  id: string;
  configId: string;
  configName: string;
  configCode: string;
  projectName: string;
  version: string;
  beforeValue: string;
  afterValue: string;
  changeReason: string;
  publisher: string;
  publishedAt: string;
  requestId: string;
}

export interface AuditLogEntry {
  id: string;
  operator: string;
  operatorRole: string;
  module: string;
  actionContent: string;
  operatedAt: string;
  result: '成功' | '失败' | '拦截';
  ipAddress: string;
  relatedId?: string;
}

export interface EmergencyChangeRecord {
  id: string;
  title: string;
  projectName: string;
  faultTicketNo?: string;
  reason: string;
  urgencyLevel: '特急（阻断开标）' | '高优（业务异常）';
  impactScope: string;
  changeContent: string;
  actualBeforeParams?: string;
  actualAfterParams?: string;
  riskDescription: string;
  rollbackPlan: string;
  attachments: string[];
  applicant: string;
  createdAt: string;
  preExecuted?: boolean;
  preExecuteReason?: string;
  authInfo?: string;
  approvalStatus: '待应急审批' | '审批通过' | '已驳回';
  approver?: string;
  approvedAt?: string;
  approvalComment?: string;
  execStatus: '待执行' | '已执行';
  executedBy?: string;
  executedAt?: string;
  execResult?: string;
  buReviewStatus: '待BU总补充审核' | 'BU总审核通过' | 'BU总审核不通过';
  buReviewer?: string;
  buReviewedAt?: string;
  buReviewComment?: string;
  rectificationNote?: string;
  materialStatus: '待补齐' | '已补齐';
  deadlineAt: string;
  remainingSeconds: number;
  supplementedAt?: string;
  supplementNote?: string;
  highPriorityNotifiedAt?: string;
}

export interface SupportQuickLookupItem {
  id: string;
  province: string;
  platformType?: string;
  accessUrl?: string;
  platformName: string;
  projectName: string;
  caName: string;
  supportsBzt: boolean;
  supportsCert?: boolean;
  supportsCloudCert?: boolean;
  supportsTender?: boolean;
  supportedCertTypes: string[];
  sellingPrices: Array<{
    certType: string;
    actionType: string;
    priceText: string;
  }>;
  tenderPackageInfo: string;
  billingMode?: string;
  commercialNote?: string;
  caReviewPhone: string;
  invoicePhone: string;
  supportPhone: string;
  handlingGuide: string;
  standardReply: string;
  sourceRequestId: string;
  publishedVersion: string;
  isPubliclyPublished: boolean;
  updatedAt: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  content: string;
  targetRoles: RoleKey[];
  targetPage: PageKey;
  relatedId: string;
  createdAt: string;
  read: boolean;
  priority?: '普通' | '高优';
  channel?:
    | '站内通知'
    | 'OA待办通知'
    | '审批结果通知'
    | '发布结果通知'
    | '运营事项通知';
}

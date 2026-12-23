import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type {
  ApprovalActionRecord,
  ApprovalLevelRule,
  ApprovalRequest,
  AuditLogEntry,
  ConfigCategory,
  ConfigCategoryId,
  ConfigChangeRecord,
  ConfigItem,
  ConfigVersionRecord,
  EmergencyChangeRecord,
  ExecutionTask,
  OaDemandRecord,
  PageKey,
  PlatformCatalogItem,
  ReleaseRecord,
  RequestStatus,
  RoleDefinition,
  RoleKey,
  SupportQuickLookupItem,
  SystemNotification,
  SystemUser,
  WorkflowTemplate,
} from './types/prototype';
import {
  INITIAL_APPROVAL_RECORDS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CATEGORIES,
  INITIAL_CHANGE_RECORDS,
  INITIAL_CONFIG_ITEMS,
  INITIAL_EMERGENCY_CHANGES,
  INITIAL_EXECUTION_TASKS,
  INITIAL_LEVEL_RULES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OA_DEMANDS,
  INITIAL_RELEASE_RECORDS,
  INITIAL_REQUESTS,
  INITIAL_ROLE_DEFINITIONS,
  INITIAL_SUPPORT_LOOKUPS,
  INITIAL_USERS,
  INITIAL_VERSION_RECORDS,
  INITIAL_WORKFLOW_TEMPLATES,
} from './data/prototypeSeed';
import {
  CHARTER_EXTRA_RELEASES,
  CHARTER_EXTRA_REQUESTS,
  CHARTER_EXTRA_TASKS,
  INITIAL_PLATFORMS,
} from './data/charterSeed';
import {
  applyBuApprovalDecision,
  applyCommercialReviewDecision,
  applyEmergencyAction,
  applyGmApprovalDecision,
  buildApprovalFlow,
  buildInitialStageTimeline,
  createOaDemand,
  createRollbackApprovalDraft,
  DEFAULT_ROLE_ASSIGNEE,
  executeFormalRelease,
  executePerPlatformRelease,
  matchWorkflowTemplate,
  nowTimestamp,
  resolveWorkflowPlan,
  submitConfigRequest,
  submitDevConfigAndSelfTest,
  submitPmVerificationResult,
} from './utils/workflowEngine';
import {
  getModuleForPage,
  Sidebar,
  TOP_MODULES,
  type TopModuleKey,
} from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { BottomMdiTabs, type MdiTabItem } from './components/layout/BottomMdiTabs';
import {
  LoginPortalScreen,
  NotificationDrawer,
  PersonalCenterModal,
} from './components/common/SharedUI';
import {
  EpointRequestDetailModal,
  SimulatedOaModal,
} from './components/common/EpointModals';
import { DashboardView } from './components/views/DashboardView';
import {
  NewRequestWizardView,
  RequestDetailView,
  RequestListView,
} from './components/views/RequestsView';
import {
  ApprovalRecordsView,
  BuApprovalView,
  CommercialReviewView,
  GmApprovalView,
} from './components/views/ApprovalsView';
import {
  DevConfigListView,
  ExecTaskDetailView,
  FormalReleaseView,
  PmVerifyView,
} from './components/views/ExecutionReleaseView';
import {
  ApprovalLevelsView,
  ConfigCategoriesView,
  ConfigItemsView,
  WorkflowConfigView,
} from './components/views/ConfigMgmtView';
import { SupportLookupView } from './components/views/SupportLookupView';
import {
  AuditChangesView,
  AuditLogsView,
  AuditVersionsView,
  EmergencyChangesView,
} from './components/views/AuditAndEmergencyView';
import {
  type EditableRoleFlagKey,
  SysPermissionsView,
  SysUsersView,
} from './components/views/SystemMgmtView';
import {
  MyTodosView,
  ReleaseRecordsView,
} from './components/views/CharterExtraViews';

const STORAGE_KEY = 'bzt_workflow_v9_support_lookup_all';

interface PrototypeState {
  roleDefs: RoleDefinition[];
  users: SystemUser[];
  oaDemands: OaDemandRecord[];
  categories: ConfigCategory[];
  levelRules: ApprovalLevelRule[];
  workflowTemplates: WorkflowTemplate[];
  configItems: ConfigItem[];
  requests: ApprovalRequest[];
  approvalRecords: ApprovalActionRecord[];
  execTasks: ExecutionTask[];
  releaseRecords: ReleaseRecord[];
  changeRecords: ConfigChangeRecord[];
  versionRecords: ConfigVersionRecord[];
  auditLogs: AuditLogEntry[];
  emergencyChanges: EmergencyChangeRecord[];
  supportLookups: SupportQuickLookupItem[];
  notifications: SystemNotification[];
  platforms: PlatformCatalogItem[];
}

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: '工作台总览',
  requests: '我的申请',
  'new-request': '新建配置申请',
  'my-todos': '待我审批',
  'request-detail': '配置申请详情',
  'approval-records': '审批记录',
  'dev-config': '开发配置自测',
  'exec-detail': '开发配置自测详情',
  'pm-verify': '项目经理审核验证',
  'commercial-review': '商务审核',
  'gm-approval': 'GM审核',
  'bu-approval': 'BU总审核',
  'formal-release': '正式发布',
  'release-records': '发布记录',
  'emergency-changes': '紧急变更',
  'config-items': '配置项管理',
  'config-categories': '配置分类管理',
  'workflow-config': '审批流程配置',
  'approval-levels': '审批等级管理',
  'support-lookup': '客服速查表',
  'audit-changes': '配置变更记录',
  'audit-versions': '配置版本管理',
  'audit-logs': '操作日志',
  'sys-users': '用户与角色',
  'sys-permissions': '权限配置',
};

function createInitialState(): PrototypeState {
  return {
    roleDefs: INITIAL_ROLE_DEFINITIONS,
    users: INITIAL_USERS,
    oaDemands: INITIAL_OA_DEMANDS,
    categories: INITIAL_CATEGORIES,
    levelRules: INITIAL_LEVEL_RULES,
    workflowTemplates: INITIAL_WORKFLOW_TEMPLATES,
    configItems: INITIAL_CONFIG_ITEMS,
    requests: [...CHARTER_EXTRA_REQUESTS, ...INITIAL_REQUESTS],
    approvalRecords: INITIAL_APPROVAL_RECORDS,
    execTasks: [...CHARTER_EXTRA_TASKS, ...INITIAL_EXECUTION_TASKS],
    releaseRecords: [...CHARTER_EXTRA_RELEASES, ...INITIAL_RELEASE_RECORDS],
    changeRecords: INITIAL_CHANGE_RECORDS,
    versionRecords: INITIAL_VERSION_RECORDS,
    auditLogs: INITIAL_AUDIT_LOGS,
    emergencyChanges: INITIAL_EMERGENCY_CHANGES,
    supportLookups: INITIAL_SUPPORT_LOOKUPS,
    notifications: INITIAL_NOTIFICATIONS,
    platforms: INITIAL_PLATFORMS,
  };
}

export default function App() {
  const [state, setState] = useState<PrototypeState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PrototypeState>;
        if (
          parsed.requests &&
          parsed.configItems &&
          parsed.workflowTemplates &&
          parsed.supportLookups &&
          parsed.oaDemands
        ) {
          return {
            ...(createInitialState()),
            ...parsed,
            platforms: parsed.platforms || INITIAL_PLATFORMS,
          } as PrototypeState;
        }
      }
    } catch {
      // ignore storage read error
    }
    return createInitialState();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  const [loggedIn, setLoggedIn] = useState(true);
  const [currentRole, setCurrentRole] = useState<RoleKey>('admin');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [activePage, setActivePage] = useState<PageKey>('requests');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openTabs, setOpenTabs] = useState<MdiTabItem[]>([
    { page: 'dashboard', title: '我的首页', pinned: true },
    { page: 'requests', title: '配置申请' },
  ]);

  // Contextual sub-page selections
  const [requestStatusPreset, setRequestStatusPreset] = useState<RequestStatus | ''>('');
  const [editingRequest, setEditingRequest] = useState<ApprovalRequest | null>(null);
  const [preselectedOaDemandNo, setPreselectedOaDemandNo] = useState<string>('');
  const [selectedRequestId, setSelectedRequestId] = useState<string>(INITIAL_REQUESTS[0].id);
  const [modalRequestId, setModalRequestId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(INITIAL_EXECUTION_TASKS[0].id);
  const [selectedVerifyTaskId, setSelectedVerifyTaskId] = useState<string | null>(null);
  const [oaModalOpen, setOaModalOpen] = useState(false);

  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showPersonalCenter, setShowPersonalCenter] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const currentRoleDef = useMemo(
    () => state.roleDefs.find((r) => r.key === currentRole) || state.roleDefs[0],
    [state.roleDefs, currentRole]
  );

  const currentUser = useMemo(
    () =>
      state.users.find(
        (u) => u.id === selectedUserId && u.role === currentRole && u.status === '启用'
      ) ||
      state.users.find((u) => u.role === currentRole && u.status === '启用') ||
      state.users.find((u) => u.role === currentRole) ||
      state.users[0],
    [state.users, currentRole, selectedUserId]
  );

  const ensureTabOpen = (page: PageKey) => {
    setOpenTabs((prev) => {
      if (prev.some((t) => t.page === page)) return prev;
      return [...prev, { page, title: PAGE_TITLES[page] || page }];
    });
  };

  useEffect(() => {
    ensureTabOpen(activePage);
  }, [activePage]);

  const navigateTo = (page: PageKey, presetStatus?: RequestStatus) => {
    const targetPage = currentRoleDef.allowedPages.includes(page)
      ? page
      : currentRoleDef.allowedPages[0] || 'dashboard';
    if (targetPage === 'requests') {
      setRequestStatusPreset(presetStatus || '');
    }
    ensureTabOpen(targetPage);
    setActivePage(targetPage);
    setMobileMenuOpen(false);
  };

  const handleSelectTopModule = (modKey: TopModuleKey) => {
    const mod = TOP_MODULES.find((m) => m.key === modKey);
    if (!mod) return;
    const modPages = [
      ...mod.items.map((i) => i.key),
      ...(mod.subGroups?.flatMap((sg) => sg.items.map((i) => i.key)) || []),
    ];
    const allowedInMod = modPages.filter((p) => currentRoleDef.allowedPages.includes(p));
    const currentNorm = getModuleForPage(activePage);
    if (currentNorm === modKey) return;
    const nextPage = allowedInMod[0] || currentRoleDef.allowedPages[0] || 'dashboard';
    navigateTo(nextPage);
  };

  const handleCloseTab = (page: PageKey) => {
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t.page !== page);
      if (next.length === 0) return prev;
      if (activePage === page) {
        const fallback = next[next.length - 1].page;
        setActivePage(fallback);
      }
      return next;
    });
  };

  const switchRole = (nextRole: RoleKey, preferredUserId?: string) => {
    const nextDef = state.roleDefs.find((r) => r.key === nextRole) || state.roleDefs[0];
    const matchedUser = preferredUserId
      ? state.users.find((u) => u.id === preferredUserId && u.role === nextRole)
      : state.users.find((u) => u.role === nextRole && u.status === '启用');
    setCurrentRole(nextRole);
    setSelectedUserId(matchedUser?.id || '');
    setLoggedIn(true);
    setEditingRequest(null);
    setModalRequestId(null);
    if (nextRole === 'support' || nextDef.canViewSupportLookupOnly) {
      setOpenTabs([{ page: 'support-lookup', title: '客服速查表', pinned: true }]);
      setActivePage('support-lookup');
    } else {
      const target = nextDef.allowedPages.includes(activePage)
        ? activePage
        : nextDef.allowedPages[0] || 'dashboard';
      const baseHome: MdiTabItem = nextDef.allowedPages.includes('dashboard')
        ? { page: 'dashboard', title: '我的首页', pinned: true }
        : { page: target, title: PAGE_TITLES[target], pinned: true };
      setOpenTabs((prev) => {
        const filtered = prev.filter((t) => !t.pinned && nextDef.allowedPages.includes(t.page));
        const list = [baseHome, ...filtered.filter((t) => t.page !== baseHome.page)];
        if (!list.some((t) => t.page === target)) {
          list.push({ page: target, title: PAGE_TITLES[target] });
        }
        return list;
      });
      setActivePage(target);
    }
    showToast(`已切换演示角色：${nextDef.name}${matchedUser ? `（${matchedUser.name}）` : ''}`);
  };

  const handleSwitchUser = (userId: string) => {
    const targetUser = state.users.find((u) => u.id === userId);
    if (!targetUser) return;
    if (targetUser.role !== currentRole) {
      switchRole(targetUser.role, targetUser.id);
      return;
    }
    setSelectedUserId(targetUser.id);
    showToast(`已切换账号：${targetUser.name}`);
  };

  // Sidebar & Header badge counts
  const oaTodoCount = useMemo(
    () => state.oaDemands.filter((d) => d.status === '待产品发起申请').length,
    [state.oaDemands]
  );

  const devConfigCount = useMemo(
    () =>
      state.execTasks.filter(
        (t) =>
          t.devStatus === '开发配置自测中' ||
          t.devStatus === '自测不通过' ||
          t.pmVerify.status === '验证不通过'
      ).length,
    [state.execTasks]
  );

  const pmVerifyCount = useMemo(
    () =>
      state.execTasks.filter(
        (t) =>
          t.devStatus === '自测通过' &&
          !t.mustRetestAfterReject &&
          t.pmVerify.status === '待验证'
      ).length,
    [state.execTasks]
  );

  const commercialReviewCount = useMemo(
    () =>
      state.releaseRecords.filter(
        (r) =>
          r.status === '待商务审核' &&
          r.commercialReview.required &&
          r.commercialReview.status === '待商务审核'
      ).length,
    [state.releaseRecords]
  );

  const gmApprovalCount = useMemo(
    () =>
      state.releaseRecords.filter(
        (r) =>
          r.status === '待GM审核' &&
          r.gmApproval.required &&
          r.gmApproval.status === '待GM审核'
      ).length,
    [state.releaseRecords]
  );

  const buApprovalCount = useMemo(
    () =>
      state.releaseRecords.filter(
        (r) => r.status === '待BU总审核' && r.buApproval?.status === '待BU总审核'
      ).length,
    [state.releaseRecords]
  );

  const formalReleaseCount = useMemo(
    () =>
      state.releaseRecords.filter(
        (r) => r.status === '待正式发布' || r.status === '发布失败'
      ).length,
    [state.releaseRecords]
  );

  const emergencyPendingCount = useMemo(
    () =>
      state.emergencyChanges.filter(
        (e) =>
          e.approvalStatus === '待应急审批' ||
          e.buReviewStatus === '待BU总补充审核' ||
          e.materialStatus === '待补齐'
      ).length,
    [state.emergencyChanges]
  );

  const roleTodoSummary = useMemo(() => {
    if (currentRole === 'admin') {
      return {
        count:
          pmVerifyCount +
          commercialReviewCount +
          gmApprovalCount +
          buApprovalCount +
          formalReleaseCount,
        targetPage: 'requests' as PageKey,
      };
    }
    if (currentRoleDef.canApply && currentRole === 'product') {
      return { count: oaTodoCount, targetPage: 'new-request' as PageKey };
    }
    if (currentRoleDef.canDevConfig) {
      return {
        count: devConfigCount + formalReleaseCount,
        targetPage: (devConfigCount > 0 ? 'dev-config' : 'formal-release') as PageKey,
      };
    }
    if (currentRoleDef.canPmVerify) {
      return { count: pmVerifyCount, targetPage: 'pm-verify' as PageKey };
    }
    if (currentRoleDef.canCommercialReview) {
      return { count: commercialReviewCount, targetPage: 'commercial-review' as PageKey };
    }
    if (currentRoleDef.canGmApprove) {
      return { count: gmApprovalCount, targetPage: 'gm-approval' as PageKey };
    }
    if (currentRoleDef.canBuApprove) {
      return { count: buApprovalCount, targetPage: 'bu-approval' as PageKey };
    }
    return { count: 0, targetPage: currentRoleDef.allowedPages[0] || ('requests' as PageKey) };
  }, [
    currentRole,
    currentRoleDef,
    oaTodoCount,
    devConfigCount,
    pmVerifyCount,
    commercialReviewCount,
    gmApprovalCount,
    buApprovalCount,
    formalReleaseCount,
  ]);

  const unreadNotifCount = useMemo(
    () =>
      state.notifications.filter(
        (n) => !n.read && (currentRole === 'admin' || n.targetRoles.includes(currentRole))
      ).length,
    [state.notifications, currentRole]
  );

  // =========================================================
  // Domain Action Handlers
  // =========================================================
  const handleCreateOaDemand = (payload: {
    projectName: string;
    platformName: string;
    relatedCa: string;
    demandTitle: string;
    demandSummary: string;
    expectedLaunchDate: string;
    pmPhone: string;
    involvesPricingOrBusiness: boolean;
  }) => {
    const res = createOaDemand({
      oaDemands: state.oaDemands,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      payload: {
        ...payload,
        pmName: currentUser.name,
      },
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
    });
    setState((prev) => ({
      ...prev,
      oaDemands: res.oaDemands,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));
    showToast(
      `OA需求登记成功：已生成 ${res.demand.oaRequestNo}，并已通过OA通知产品经理发起配置申请`
    );
  };

  const handleSaveDraftRequest = (req: ApprovalRequest, replaceId?: string) => {
    setState((prev) => ({
      ...prev,
      requests: replaceId
        ? prev.requests.map((r) => (r.id === replaceId ? req : r))
        : [req, ...prev.requests],
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '配置申请管理',
          actionContent: `保存配置申请草稿 ${req.id}（${req.title}）`,
          operatedAt: nowTimestamp(),
          result: '成功',
          ipAddress: '10.32.18.104',
          relatedId: req.id,
        },
        ...prev.auditLogs,
      ],
    }));
    setEditingRequest(null);
    setPreselectedOaDemandNo('');
    navigateTo('requests');
    showToast(`已保存配置申请草稿 ${req.id}`);
  };

  const handleSubmitNewRequest = (req: ApprovalRequest, replaceId?: string) => {
    const res = submitConfigRequest({
      requests: state.requests,
      tasks: state.execTasks,
      changeRecords: state.changeRecords,
      oaDemands: state.oaDemands,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      request: req,
      replaceId,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
    });

    setState((prev) => ({
      ...prev,
      oaDemands: res.oaDemands,
      requests: res.requests,
      execTasks: res.tasks,
      changeRecords: res.changeRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));
    setEditingRequest(null);
    setPreselectedOaDemandNo('');
    setSelectedRequestId(req.id);
    navigateTo('request-detail');
    showToast(
      `申请单 ${req.id}${req.oaRequestNo ? `（关联 ${req.oaRequestNo}）` : '（免OA需求单）'}已提交，进入【开发配置自测】`
    );
  };

  const handleWithdrawRequest = (reqId: string) => {
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: '已撤销',
              currentNodeName: '申请人已主动撤销',
              updatedAt: ts,
              approvalFlow: r.approvalFlow.map((n) =>
                n.status === 'current'
                  ? { ...n, status: 'skipped', handledAt: ts, comment: '申请人主动撤销' }
                  : n
              ),
            }
          : r
      ),
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '配置申请管理',
          actionContent: `主动撤销配置申请 ${reqId}`,
          operatedAt: ts,
          result: '成功',
          ipAddress: '10.32.18.104',
          relatedId: reqId,
        },
        ...prev.auditLogs,
      ],
    }));
    showToast(`申请单 ${reqId} 已撤销`);
  };

  const handleDeleteDraft = (reqId: string) => {
    setState((prev) => ({
      ...prev,
      requests: prev.requests.filter((r) => r.id !== reqId),
    }));
    showToast(`已删除草稿 ${reqId}`);
  };

  const handleSubmitDevConfigAndSelfTest = (params: {
    taskId: string;
    testEnvConfiguredValues: ExecutionTask['testEnvConfiguredValues'];
    devConfigNote: string;
    selfTestResult: '通过' | '不通过';
    selfTestNote: string;
    selfTestAttachment: string;
  }): { ok: boolean; error?: string } => {
    const res = submitDevConfigAndSelfTest({
      tasks: state.execTasks,
      requests: state.requests,
      approvalRecords: state.approvalRecords,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      taskId: params.taskId,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
      operatorAccount: currentUser.account,
      devConfigNote: params.devConfigNote,
      testEnvConfiguredValues: params.testEnvConfiguredValues,
      selfTestResult: params.selfTestResult,
      selfTestNote: params.selfTestNote,
      selfTestAttachment: params.selfTestAttachment,
    });
    if (res.error) return { ok: false, error: res.error };

    setState((prev) => ({
      ...prev,
      execTasks: res.tasks,
      requests: res.requests,
      approvalRecords: res.approvalRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (params.selfTestResult === '通过') {
      setSelectedVerifyTaskId(params.taskId);
      showToast('开发配置自测通过！已流转至【项目经理审核验证】');
    } else {
      showToast('已记录自测不通过：单据停留在【开发配置自测中】整改');
    }
    return { ok: true };
  };

  const handleSubmitPmVerify = (params: {
    taskId: string;
    passed: boolean;
    checklist: NonNullable<ExecutionTask['pmVerify']['checklist']>;
    verifyNote: string;
    attachment: string;
    testEnvActualValues: ExecutionTask['pmVerify']['testEnvActualValues'];
  }): { ok: boolean; error?: string } => {
    const res = submitPmVerificationResult({
      tasks: state.execTasks,
      requests: state.requests,
      releases: state.releaseRecords,
      approvalRecords: state.approvalRecords,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      workflowTemplates: state.workflowTemplates,
      taskId: params.taskId,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
      operatorAccount: currentUser.account,
      roleDef: currentRoleDef,
      passed: params.passed,
      note: params.verifyNote,
      attachment: params.attachment,
      checklist: params.checklist,
      testEnvActualValues: params.testEnvActualValues,
    });

    if (res.error) {
      return { ok: false, error: res.error };
    }

    setState((prev) => ({
      ...prev,
      execTasks: res.tasks,
      requests: res.requests,
      releaseRecords: res.releases,
      approvalRecords: res.approvalRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (params.passed) {
      showToast(`项目经理审核验证通过！已流转至「${res.nextStageLabel}」`);
    } else {
      showToast('项目经理验证不通过，已退回开发配置自测中');
    }
    return { ok: true };
  };

  const handleCommercialDecision = (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
    pricingBasisMaterial: string;
    businessConfirmMaterial: string;
  }) => {
    const rel = state.releaseRecords.find((r) => r.id === params.releaseId);
    if (!rel) return;

    const res = applyCommercialReviewDecision({
      requests: state.requests,
      releases: state.releaseRecords,
      approvalRecords: state.approvalRecords,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      requestId: rel.requestId,
      decision: params.decision,
      comment: params.comment,
      pricingBasisMaterial: params.pricingBasisMaterial,
      businessConfirmMaterial: params.businessConfirmMaterial,
      operator: currentUser.name,
      operatorAccount: currentUser.account,
      operatorRole: currentRoleDef.name,
    });

    if (res.error) {
      showToast(res.error);
      return;
    }

    setState((prev) => ({
      ...prev,
      releaseRecords: res.releases,
      requests: res.requests,
      approvalRecords: res.approvalRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (params.decision === 'approve') {
      showToast(`商务审核通过！已流转至「${res.nextStageLabel}」`);
    } else {
      showToast('商务审核已驳回');
    }
  };

  const handleGmDecision = (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
  }) => {
    const rel = state.releaseRecords.find((r) => r.id === params.releaseId);
    if (!rel) return;

    const res = applyGmApprovalDecision({
      requests: state.requests,
      releases: state.releaseRecords,
      approvalRecords: state.approvalRecords,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      requestId: rel.requestId,
      decision: params.decision,
      comment: params.comment,
      operator: currentUser.name,
      operatorAccount: currentUser.account,
      operatorRole: currentRoleDef.name,
    });

    if (res.error) {
      showToast(res.error);
      return;
    }

    setState((prev) => ({
      ...prev,
      releaseRecords: res.releases,
      requests: res.requests,
      approvalRecords: res.approvalRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (params.decision === 'reject') {
      showToast(`GM审核已驳回 ${rel.requestId}`);
    } else {
      showToast(`分公司GM审核通过！已流转至固定必经节点【BU总审核】（尚未生效）`);
    }
  };

  const handleBuDecision = (params: {
    releaseId: string;
    decision: 'approve' | 'reject';
    comment: string;
  }) => {
    const rel = state.releaseRecords.find((r) => r.id === params.releaseId);
    if (!rel) return;

    const res = applyBuApprovalDecision({
      requests: state.requests,
      releases: state.releaseRecords,
      changeRecords: state.changeRecords,
      approvalRecords: state.approvalRecords,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      requestId: rel.requestId,
      decision: params.decision,
      comment: params.comment,
      operator: currentUser.name,
      operatorAccount: currentUser.account,
      operatorRole: currentRoleDef.name,
      roleDef: currentRoleDef,
    });

    if (res.error) {
      showToast(res.error);
      return;
    }

    setState((prev) => ({
      ...prev,
      releaseRecords: res.releases,
      requests: res.requests,
      changeRecords: res.changeRecords,
      approvalRecords: res.approvalRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (params.decision === 'reject') {
      showToast(`BU总审核已驳回 ${rel.requestId}，严禁正式发布`);
    } else {
      showToast(`BU总审核通过！已进入【待正式发布】（未正式发布前不发送已生效通知）`);
    }
  };

  const handleExecuteFormalRelease = (params: {
    releaseId: string;
    releaseNote: string;
    simulateFailure?: boolean;
    failureReason?: string;
  }) => {
    const res = executeFormalRelease({
      requests: state.requests,
      tasks: state.execTasks,
      releases: state.releaseRecords,
      configItems: state.configItems,
      versionRecords: state.versionRecords,
      changeRecords: state.changeRecords,
      supportLookups: state.supportLookups,
      oaDemands: state.oaDemands,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      releaseId: params.releaseId,
      simulateOutcome: params.simulateFailure ? 'failure' : 'success',
      releaseNote: params.releaseNote,
      failureReason: params.failureReason,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
      roleDef: currentRoleDef,
    });

    if (res.error) {
      showToast(res.error);
      return;
    }

    setState((prev) => ({
      ...prev,
      releaseRecords: res.releases,
      requests: res.requests,
      oaDemands: res.oaDemands,
      configItems: res.configItems,
      supportLookups: res.supportLookups,
      versionRecords: res.versionRecords,
      changeRecords: res.changeRecords,
      auditLogs: res.auditLogs,
      notifications: res.notifications,
    }));

    if (res.outcome === 'failure') {
      showToast('发布失败：未标记为已生效，未发送配置生效成功通知，已保留异常记录');
    } else {
      showToast(`正式发布成功！${params.releaseId} 已生效并发送OA「发布结果通知」`);
    }
  };

  const handleExecutePerPlatformRelease = (params: {
    releaseId: string;
    detailId: string;
    outcome: 'success' | 'failure';
    failureReason?: string;
  }) => {
    const res = executePerPlatformRelease({
      requests: state.requests,
      tasks: state.execTasks,
      releases: state.releaseRecords,
      supportLookups: state.supportLookups,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      releaseId: params.releaseId,
      detailId: params.detailId,
      outcome: params.outcome,
      failureReason: params.failureReason,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
      roleDef: currentRoleDef,
    });
    if (res.error) {
      showToast(res.error);
      return;
    }
    const targetRel = res.releases.find((r) => r.id === params.releaseId);
    const launchHit = targetRel?.platformLaunchResults?.find((p) => p.id === params.detailId);
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      requests: res.requests,
      releaseRecords: res.releases,
      supportLookups: res.supportLookups,
      notifications: res.notifications,
      auditLogs: res.auditLogs,
      platforms:
        params.outcome === 'success' && launchHit
          ? prev.platforms.some((p) => p.platformName === launchHit.platformName)
            ? prev.platforms.map((p) =>
                p.platformName === launchHit.platformName
                  ? { ...p, onlineStatus: '已上线', updatedAt: ts }
                  : p
              )
            : [
                {
                  id: `PLAT-${Date.now().toString().slice(-4)}`,
                  platformName: launchHit.platformName,
                  projectName: launchHit.projectName,
                  province: launchHit.province,
                  platformType: launchHit.platformType,
                  accessUrl: launchHit.accessUrl,
                  caName: launchHit.caName,
                  supportsBzt: launchHit.supportsBzt,
                  supportsCert: launchHit.supportsCert,
                  supportsCloudCert: launchHit.supportsCloudCert,
                  supportsTender: launchHit.supportsTender,
                  supportsScanLogin: true,
                  onlineStatus: '已上线',
                  supportPhone: launchHit.supportPhone,
                  caReviewPhone: launchHit.caReviewPhone,
                  invoicePhone: launchHit.invoicePhone,
                  updatedAt: ts,
                },
                ...prev.platforms,
              ]
          : prev.platforms,
    }));
    showToast(
      params.outcome === 'success'
        ? `分平台发布成功！已独立记录生效时间${launchHit ? '并同步上线及客服速查表' : ''}`
        : '已记录该平台发布失败：未生效、未同步客服速查表，不影响其他已成功平台'
    );
  };

  // Config & Workflow Template Handlers
  const handleSaveConfigItem = (item: ConfigItem, isNew: boolean) => {
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      configItems: isNew
        ? [item, ...prev.configItems]
        : prev.configItems.map((c) => (c.id === item.id ? item : c)),
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '配置管理',
          actionContent: `${isNew ? '新增' : '更新'}配置项档案 ${item.name}（${item.code}）`,
          operatedAt: ts,
          result: '成功',
          ipAddress: '10.32.18.104',
          relatedId: item.id,
        },
        ...prev.auditLogs,
      ],
    }));
    showToast(`${isNew ? '新增' : '更新'}配置项档案成功`);
  };

  const handleToggleConfigStatus = (configId: string) => {
    setState((prev) => ({
      ...prev,
      configItems: prev.configItems.map((c) =>
        c.id === configId && c.dataSource !== '运营对账平台'
          ? { ...c, status: c.status === '启用' ? '停用' : '启用', updatedAt: nowTimestamp() }
          : c
      ),
    }));
    showToast('已更新配置项状态');
  };

  const handleSaveWorkflowTemplate = (tpl: WorkflowTemplate, isNew: boolean) => {
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      workflowTemplates: isNew
        ? [tpl, ...prev.workflowTemplates]
        : prev.workflowTemplates.map((t) => (t.id === tpl.id ? tpl : t)),
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '工作流配置',
          actionContent: `${isNew ? '新增' : '调整'}工作流模板「${tpl.name}」`,
          operatedAt: ts,
          result: '成功',
          ipAddress: '10.32.18.104',
          relatedId: tpl.id,
        },
        ...prev.auditLogs,
      ],
    }));
    showToast(`${isNew ? '新增' : '更新'}工作流模板「${tpl.name}」成功`);
  };

  const handleToggleWorkflowTemplate = (tplId: string) => {
    setState((prev) => ({
      ...prev,
      workflowTemplates: prev.workflowTemplates.map((t) =>
        t.id === tplId
          ? { ...t, status: t.status === '启用' ? '停用' : '启用', updatedAt: nowTimestamp() }
          : t
      ),
    }));
    showToast('已切换工作流模板状态');
  };

  const handleRequestChangeForItem = (item: ConfigItem) => {
    if (item.dataSource === '运营对账平台') {
      showToast('运营对账平台字段仅限只读核验');
      return;
    }
    const ts = nowTimestamp();
    const tpl = matchWorkflowTemplate({
      templates: state.workflowTemplates,
      involvesPricingOrBusiness: item.categoryId === 'cat-finance',
      requestType: '普通配置变更',
    });
    const plan = resolveWorkflowPlan({
      template: tpl,
      involvesPricingOrBusiness: item.categoryId === 'cat-finance',
      involvesContractOrProfitShare: false,
      highestRiskLevel: item.riskLevel,
    });
    setEditingRequest({
      id: `CFG-${Date.now().toString().slice(-6)}`,
      oaRequestNo: '',
      title: `调整配置：${item.name}`,
      projectName: '南通市公共资源交易平台（新系统）',
      platformName: '南通市公共资源电子交易平台',
      relatedCa: '国信CA、CFCA（恒瑞）',
      applicant: currentUser.name,
      applicantAccount: currentUser.account,
      contact: currentUser.phone,
      requestType: item.categoryId === 'cat-finance' ? '价格/收费配置变更' : '普通配置变更',
      involvesPricingOrBusiness: item.categoryId === 'cat-finance',
      involvesContractOrProfitShare: false,
      relatedContractInfo: '不涉及运营核实事项',
      contractValidationStatus: '不涉及运营核实事项',
      workflowTemplateId: tpl.id,
      workflowTemplateName: tpl.name,
      designatedVerifierName: DEFAULT_ROLE_ASSIGNEE.project_manager,
      designatedVerifierPhone: '13812345678',
      plannedTime: ts,
      background: `针对配置项「${item.name}」发起调整申请。`,
      reason: '',
      impactScope: item.applicableScope,
      source: '手动新建',
      items: [
        {
          configId: item.id,
          configCode: item.code,
          configName: item.name,
          categoryName: item.categoryName,
          riskLevel: item.riskLevel,
          affectsClient: item.affectsClient,
          dataSource: item.dataSource,
          beforeValue: item.currentValue,
          afterValue: item.options?.find((o) => o !== item.currentValue) || item.currentValue,
          changeReason: '按业务运营需求申请参数调整',
          impactNote: item.affectsClient ? '涉及客户端行为' : '管理端配置',
        },
      ],
      highestRiskLevel: item.riskLevel,
      categorySummary: item.categoryName,
      status: '待提交',
      currentNodeName: '待提交',
      approvalFlow: buildApprovalFlow(item.riskLevel, plan, state.levelRules),
      stageTimeline: buildInitialStageTimeline({
        plan,
        pmName: DEFAULT_ROLE_ASSIGNEE.project_manager,
        oaRequestNo: '',
        applicant: currentUser.name,
        developerName: DEFAULT_ROLE_ASSIGNEE.developer,
        designatedVerifierName: DEFAULT_ROLE_ASSIGNEE.project_manager,
        submittedAt: ts,
        submitted: false,
      }),
      impactAssessment: {
        affectsClientBusiness: item.affectsClient,
        affectsCertHandling: false,
        affectsSealAndCa: false,
        affectsFinanceOrContract: false,
        affectsOtherSystems: false,
        needsNotification: true,
        riskDescription: '变更须经测试环境开发自测、项目经理审核验证与授权正式发布后生效',
        rollbackPlan: `恢复至原值：${item.currentValue}`,
        testVerificationPlan: '核查测试环境配置值及客户端行为正常',
      },
      attachments: [],
      submittedAt: ts,
      updatedAt: ts,
    });
    navigateTo('new-request');
  };

  // Rollback Version -> Creates Approval Request Draft
  const handleInitiateRollback = (ver: ConfigVersionRecord) => {
    const draft = createRollbackApprovalDraft({
      version: ver,
      configItems: state.configItems,
      workflowTemplates: state.workflowTemplates,
      levelRules: state.levelRules,
      applicant: currentUser.name,
      applicantAccount: currentUser.account,
      contact: currentUser.phone,
    });
    setState((prev) => ({
      ...prev,
      requests: [draft, ...prev.requests],
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '配置版本管理',
          actionContent: `发起版本 ${ver.version} 恢复申请草稿 ${draft.id}（须重新走开发配置自测、PM验证与BU总审核）`,
          operatedAt: nowTimestamp(),
          result: '成功',
          ipAddress: '10.32.18.104',
          relatedId: draft.id,
        },
        ...prev.auditLogs,
      ],
    }));
    setEditingRequest(draft);
    navigateTo('new-request');
    showToast(`已生成版本恢复审批草稿 ${draft.id}，请确认后提交`);
  };

  // Emergency Change Handlers
  const handleCreateEmergency = (rec: EmergencyChangeRecord) => {
    const highNotif: SystemNotification = {
      id: `NTF-${Date.now()}-EMG-NEW`,
      title: `【高优OA】紧急变更登记：${rec.id}（${rec.projectName}）`,
      content: `${rec.applicant}提交紧急变更「${rec.title}」${rec.preExecuted ? '（已先行执行，待BU总补充审核与24h材料补齐）' : '（待应急审批与BU总补充审核）'}。`,
      targetRoles: ['bu_head', 'gm', 'admin'],
      targetPage: 'emergency-changes',
      relatedId: rec.id,
      createdAt: rec.createdAt,
      read: false,
      priority: '高优',
      channel: 'OA待办通知',
    };
    setState((prev) => ({
      ...prev,
      emergencyChanges: [rec, ...prev.emergencyChanges],
      notifications: [highNotif, ...prev.notifications],
      auditLogs: [
        {
          id: `LOG-${Date.now()}`,
          operator: currentUser.name,
          operatorRole: currentRoleDef.name,
          module: '紧急变更',
          actionContent: `发起紧急变更 ${rec.id}（${rec.title}），已发送高优OA提醒`,
          operatedAt: nowTimestamp(),
          result: '成功',
          ipAddress: '10.32.20.19',
          relatedId: rec.id,
        },
        ...prev.auditLogs,
      ],
    }));
    showToast(`紧急变更 ${rec.id} 已登记并发送高优OA提醒`);
  };

  const handleEmergencyAction = (
    id: string,
    action: 'approve' | 'reject' | 'execute' | 'supplement' | 'bu_approve' | 'bu_reject',
    note: string
  ) => {
    const res = applyEmergencyAction({
      emergencies: state.emergencyChanges,
      notifications: state.notifications,
      auditLogs: state.auditLogs,
      emergencyId: id,
      action,
      operator: currentUser.name,
      operatorRole: currentRoleDef.name,
      note,
    });
    setState((prev) => ({
      ...prev,
      emergencyChanges: res.emergencies,
      notifications: res.notifications,
      auditLogs: res.auditLogs,
    }));
    showToast(`紧急变更 ${id} 处理完成`);
  };

  // System RBAC Handlers
  const handleToggleRolePage = (roleKey: RoleKey, page: PageKey) => {
    if (roleKey === 'admin') return;
    setState((prev) => ({
      ...prev,
      roleDefs: prev.roleDefs.map((rd) => {
        if (rd.key !== roleKey) return rd;
        const exists = rd.allowedPages.includes(page);
        return {
          ...rd,
          allowedPages: exists
            ? rd.allowedPages.filter((p) => p !== page)
            : [...rd.allowedPages, page],
        };
      }),
    }));
    showToast('已更新角色页面访问权限');
  };

  const handleToggleRoleFlag = (roleKey: RoleKey, flag: EditableRoleFlagKey) => {
    if (roleKey === 'admin' || roleKey === 'support') return;
    if (roleKey === 'bu_head' && flag === 'canBuApprove') {
      showToast('BU总审核为固定必经节点，不允许关闭权限');
      return;
    }
    if (roleKey === 'developer' && flag === 'canPmVerify') {
      showToast('配置开发人员禁止执行项目经理审核验证');
      return;
    }
    setState((prev) => ({
      ...prev,
      roleDefs: prev.roleDefs.map((rd) =>
        rd.key === roleKey ? { ...rd, [flag]: !rd[flag] } : rd
      ),
    }));
    showToast('已更新角色操作权限');
  };

  if (!loggedIn) {
    return (
      <LoginPortalScreen
        roleDefs={state.roleDefs}
        users={state.users}
        onLogin={(role) => {
          switchRole(role);
        }}
      />
    );
  }

  const activeDetailRequest =
    state.requests.find((r) => r.id === selectedRequestId) || state.requests[0];
  const modalRequest = modalRequestId
    ? state.requests.find((r) => r.id === modalRequestId) || null
    : null;
  const activeExecTask =
    state.execTasks.find((t) => t.id === selectedTaskId) || state.execTasks[0];
  const activeExecReq = activeExecTask
    ? state.requests.find((r) => r.id === activeExecTask.requestId)
    : undefined;

  const activeModule = getModuleForPage(activePage);

  return (
    <div className="h-screen overflow-hidden bg-[#f3f6fa] flex flex-col text-[#333333]">
      <TopHeader
        currentUser={currentUser}
        currentRoleDef={currentRoleDef}
        roleDefs={state.roleDefs}
        users={state.users}
        activeModule={activeModule}
        unreadNotifCount={unreadNotifCount}
        oaTodoCount={oaTodoCount}
        todoCount={roleTodoSummary.count}
        onSelectModule={handleSelectTopModule}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onSwitchRole={(role) => switchRole(role)}
        onSwitchUser={handleSwitchUser}
        onOpenOaModal={() => setOaModalOpen(true)}
        onOpenNotifications={() => setShowNotifDrawer(true)}
        onGoToTodos={() => navigateTo(roleTodoSummary.targetPage)}
        onOpenQuickSearch={() =>
          navigateTo(currentRole === 'support' ? 'support-lookup' : 'requests')
        }
        onOpenPersonalCenter={() => setShowPersonalCenter(true)}
        onLogout={() => setLoggedIn(false)}
      />

      <div className="flex-1 flex min-h-0">
        <Sidebar
          activeModule={activeModule}
          activePage={activePage}
          roleDef={currentRoleDef}
          counts={{
            devConfig: devConfigCount,
            pmVerify: pmVerifyCount,
            commercialReview: commercialReviewCount,
            gmApproval: gmApprovalCount,
            buApproval: buApprovalCount,
            formalRelease: formalReleaseCount,
            emergencyPending: emergencyPendingCount,
          }}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onSelectPage={(page) => {
            if (page === 'new-request') {
              setEditingRequest(null);
              setPreselectedOaDemandNo('');
            }
            navigateTo(page);
          }}
        />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <main className="flex-1 p-3 overflow-y-auto relative">
            {toastMsg && (
              <div
                role="status"
                className="fixed bottom-12 right-5 z-[80] flex items-center gap-2 px-4 py-2 bg-[#0f2942] text-white text-xs rounded-[2px] shadow-lg border border-[#2d8cf0]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#60a5fa] shrink-0" />
                <span>{toastMsg}</span>
                <button
                  type="button"
                  onClick={() => setToastMsg(null)}
                  aria-label="关闭提示"
                  className="ml-1 opacity-75 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {activePage === 'dashboard' && (
              <DashboardView
                roleDef={currentRoleDef}
                requests={state.requests}
                execTasks={state.execTasks}
                releaseRecords={state.releaseRecords}
                auditLogs={state.auditLogs}
                oaDemands={state.oaDemands}
                onNavigate={navigateTo}
                onOpenRequestDetail={(reqId) => setModalRequestId(reqId)}
                onOpenOaModal={() => setOaModalOpen(true)}
              />
            )}

            {activePage === 'requests' && (
              <RequestListView
                requests={state.requests}
                categories={state.categories}
                roleDef={currentRoleDef}
                initialStatusFilter={requestStatusPreset}
                onNewRequest={() => {
                  setEditingRequest(null);
                  setPreselectedOaDemandNo('');
                  navigateTo('new-request');
                }}
                onViewDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
                onOpenDetailModal={(reqId) => setModalRequestId(reqId)}
                onEditDraft={(req) => {
                  setEditingRequest(req);
                  navigateTo('new-request');
                }}
                onWithdraw={handleWithdrawRequest}
                onDeleteDraft={handleDeleteDraft}
              />
            )}

            {activePage === 'new-request' && (
              <NewRequestWizardView
                key={`${editingRequest?.id || 'blank-wizard'}-${preselectedOaDemandNo}`}
                editingRequest={editingRequest}
                platforms={state.platforms}
                configItems={state.configItems}
                workflowTemplates={state.workflowTemplates}
                levelRules={state.levelRules}
                oaDemands={state.oaDemands}
                initialOaDemandNo={preselectedOaDemandNo}
                currentUser={currentUser}
                onSaveDraft={handleSaveDraftRequest}
                onSubmitRequest={handleSubmitNewRequest}
                onCancel={() => {
                  setEditingRequest(null);
                  setPreselectedOaDemandNo('');
                  navigateTo('requests');
                }}
              />
            )}

            {activePage === 'my-todos' && (
              <MyTodosView
                requests={state.requests}
                releases={state.releaseRecords}
                roleDef={currentRoleDef}
                onNavigate={(pg) => navigateTo(pg)}
                onOpenRequest={(reqId) => setModalRequestId(reqId)}
              />
            )}

            {activePage === 'request-detail' && activeDetailRequest && (
              <RequestDetailView
                request={activeDetailRequest}
                auditLogs={state.auditLogs}
                roleDef={currentRoleDef}
                onBack={() => navigateTo('requests')}
                onEdit={(req) => {
                  setEditingRequest(req);
                  navigateTo('new-request');
                }}
                onWithdraw={handleWithdrawRequest}
                onNavigateStage={(pg) => navigateTo(pg)}
              />
            )}

            {activePage === 'approval-records' && (
              <ApprovalRecordsView
                records={state.approvalRecords}
                requests={state.requests}
                onOpenRequestDetail={(reqId) => setModalRequestId(reqId)}
              />
            )}

            {activePage === 'dev-config' && (
              <DevConfigListView
                tasks={state.execTasks}
                requests={state.requests}
                roleDef={currentRoleDef}
                onOpenTaskDetail={(taskId) => {
                  setSelectedTaskId(taskId);
                  navigateTo('exec-detail');
                }}
                onGoToPmVerify={(taskId) => {
                  setSelectedVerifyTaskId(taskId);
                  navigateTo('pm-verify');
                }}
              />
            )}

            {activePage === 'exec-detail' && activeExecTask && (
              <ExecTaskDetailView
                key={activeExecTask.id}
                task={activeExecTask}
                request={activeExecReq}
                roleDef={currentRoleDef}
                onBack={() => navigateTo('dev-config')}
                onSubmitDevConfigAndSelfTest={handleSubmitDevConfigAndSelfTest}
                onGoToPmVerify={(taskId) => {
                  setSelectedVerifyTaskId(taskId);
                  navigateTo('pm-verify');
                }}
              />
            )}

            {activePage === 'pm-verify' && (
              <PmVerifyView
                tasks={state.execTasks}
                requests={state.requests}
                roleDef={currentRoleDef}
                currentUser={currentUser}
                initialTaskId={selectedVerifyTaskId}
                onSubmitPmVerify={handleSubmitPmVerify}
                onNavigateNext={(nextStatus) => {
                  if (nextStatus === '待商务审核') navigateTo('commercial-review');
                  else if (nextStatus === '待GM审核') navigateTo('gm-approval');
                  else if (nextStatus === '待BU总审核') navigateTo('bu-approval');
                  else navigateTo('formal-release');
                }}
              />
            )}

            {activePage === 'commercial-review' && (
              <CommercialReviewView
                releases={state.releaseRecords}
                requests={state.requests}
                tasks={state.execTasks}
                roleDef={currentRoleDef}
                onCommercialDecision={handleCommercialDecision}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'gm-approval' && (
              <GmApprovalView
                releases={state.releaseRecords}
                requests={state.requests}
                tasks={state.execTasks}
                roleDef={currentRoleDef}
                currentUser={currentUser}
                onGmDecision={handleGmDecision}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'bu-approval' && (
              <BuApprovalView
                releases={state.releaseRecords}
                requests={state.requests}
                tasks={state.execTasks}
                roleDef={currentRoleDef}
                currentUser={currentUser}
                onBuDecision={handleBuDecision}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'formal-release' && (
              <FormalReleaseView
                releases={state.releaseRecords}
                requests={state.requests}
                tasks={state.execTasks}
                roleDef={currentRoleDef}
                onExecuteRelease={handleExecuteFormalRelease}
                onExecutePerPlatformRelease={handleExecutePerPlatformRelease}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'release-records' && (
              <ReleaseRecordsView
                releases={state.releaseRecords}
                onOpenRequest={(reqId) => setModalRequestId(reqId)}
              />
            )}

            {activePage === 'config-items' && (
              <ConfigItemsView
                configItems={state.configItems}
                categories={state.categories}
                versions={state.versionRecords}
                roleDef={currentRoleDef}
                onSaveConfigItem={handleSaveConfigItem}
                onToggleConfigStatus={handleToggleConfigStatus}
                onRequestChangeForItem={handleRequestChangeForItem}
              />
            )}

            {activePage === 'config-categories' && (
              <ConfigCategoriesView
                categories={state.categories}
                roleDef={currentRoleDef}
                onSaveCategory={(cat) => {
                  setState((prev) => ({
                    ...prev,
                    categories: prev.categories.map((c) => (c.id === cat.id ? cat : c)),
                  }));
                  showToast(`已更新配置分类「${cat.name}」`);
                }}
                onToggleCategory={(id: ConfigCategoryId) => {
                  setState((prev) => ({
                    ...prev,
                    categories: prev.categories.map((c) =>
                      c.id === id
                        ? { ...c, status: c.status === '启用' ? '停用' : '启用' }
                        : c
                    ),
                  }));
                  showToast('已更新配置分类状态');
                }}
              />
            )}

            {activePage === 'workflow-config' && (
              <WorkflowConfigView
                workflowTemplates={state.workflowTemplates}
                categories={state.categories}
                roleDef={currentRoleDef}
                onSaveTemplate={handleSaveWorkflowTemplate}
                onToggleTemplateStatus={handleToggleWorkflowTemplate}
              />
            )}

            {activePage === 'approval-levels' && (
              <ApprovalLevelsView
                levelRules={state.levelRules}
                roleDef={currentRoleDef}
                onSaveLevelRule={(rule) => {
                  setState((prev) => ({
                    ...prev,
                    levelRules: prev.levelRules.map((r) =>
                      r.level === rule.level ? rule : r
                    ),
                  }));
                  showToast(`已更新${rule.level}审批规则`);
                }}
              />
            )}

            {activePage === 'support-lookup' && (
              <SupportLookupView lookups={state.supportLookups} />
            )}

            {activePage === 'audit-changes' && (
              <AuditChangesView
                changeRecords={state.changeRecords}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'audit-versions' && (
              <AuditVersionsView
                versions={state.versionRecords}
                roleDef={currentRoleDef}
                onInitiateRollback={handleInitiateRollback}
                onOpenRequestDetail={(reqId) => {
                  setSelectedRequestId(reqId);
                  navigateTo('request-detail');
                }}
              />
            )}

            {activePage === 'audit-logs' && <AuditLogsView logs={state.auditLogs} />}

            {activePage === 'emergency-changes' && (
              <EmergencyChangesView
                records={state.emergencyChanges}
                roleDef={currentRoleDef}
                currentUser={currentUser}
                onCreateEmergency={handleCreateEmergency}
                onEmergencyAction={handleEmergencyAction}
              />
            )}

            {activePage === 'sys-users' && (
              <SysUsersView
                users={state.users}
                roleDefs={state.roleDefs}
                onSaveUser={(user, isNew) => {
                  setState((prev) => ({
                    ...prev,
                    users: isNew
                      ? [user, ...prev.users]
                      : prev.users.map((u) => (u.id === user.id ? user : u)),
                  }));
                  showToast(`${isNew ? '新增' : '更新'}用户 ${user.name} 成功`);
                }}
                onToggleUserStatus={(userId) => {
                  setState((prev) => ({
                    ...prev,
                    users: prev.users.map((u) =>
                      u.id === userId
                        ? { ...u, status: u.status === '启用' ? '停用' : '启用' }
                        : u
                    ),
                  }));
                  showToast('已切换用户状态');
                }}
              />
            )}

            {activePage === 'sys-permissions' && (
              <SysPermissionsView
                roleDefs={state.roleDefs}
                onToggleRolePage={handleToggleRolePage}
                onToggleRoleFlag={handleToggleRoleFlag}
              />
            )}
          </main>

          <BottomMdiTabs
            tabs={openTabs}
            activePage={activePage}
            onSelectTab={(p) => navigateTo(p)}
            onCloseTab={handleCloseTab}
            onRefreshActive={() => showToast(`已刷新「${PAGE_TITLES[activePage]}」最新数据`)}
          />
        </div>
      </div>

      <EpointRequestDetailModal
        open={Boolean(modalRequest)}
        request={modalRequest}
        auditLogs={state.auditLogs}
        roleDef={currentRoleDef}
        onClose={() => setModalRequestId(null)}
        onEdit={(req) => {
          setEditingRequest(req);
          navigateTo('new-request');
        }}
        onWithdraw={handleWithdrawRequest}
        onNavigateStagePage={(pg) => navigateTo(pg)}
        onDownloadSummary={(req) => {
          showToast(`已生成并导出《${req.id} 配置变更申请单》`);
        }}
      />

      <SimulatedOaModal
        open={oaModalOpen}
        currentUser={currentUser}
        roleDef={currentRoleDef}
        oaDemands={state.oaDemands}
        notifications={state.notifications}
        onClose={() => setOaModalOpen(false)}
        onCreateOaDemand={handleCreateOaDemand}
        onJumpToPage={(page, extra) => {
          if (extra?.notifId) {
            setState((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === extra.notifId ? { ...n, read: true } : n
              ),
            }));
          }
          if (extra?.oaRequestNo) {
            setEditingRequest(null);
            setPreselectedOaDemandNo(extra.oaRequestNo);
          }
          navigateTo(page);
        }}
        onMarkNotifRead={(notifId) => {
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === notifId ? { ...n, read: true } : n
            ),
          }));
        }}
      />

      <PersonalCenterModal
        open={showPersonalCenter}
        user={currentUser}
        roleDef={currentRoleDef}
        onClose={() => setShowPersonalCenter(false)}
      />

      <NotificationDrawer
        open={showNotifDrawer}
        notifications={state.notifications}
        currentRole={currentRole}
        onClose={() => setShowNotifDrawer(false)}
        onMarkAllRead={() => {
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }));
        }}
        onNavigate={(page, relatedId, notifId) => {
          if (notifId) {
            setState((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === notifId ? { ...n, read: true } : n
              ),
            }));
          }
          if (page === 'new-request' && relatedId?.startsWith('OA-REQ-')) {
            setEditingRequest(null);
            setPreselectedOaDemandNo(relatedId);
          } else if (page === 'dev-config' && relatedId) {
            setSelectedTaskId(relatedId);
          } else if (page === 'pm-verify' && relatedId) {
            setSelectedVerifyTaskId(relatedId);
          }
          setShowNotifDrawer(false);
          navigateTo(page);
        }}
      />
    </div>
  );
}

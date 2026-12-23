import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ListChecks,
  Lock,
  Rocket,
  ShieldAlert,
  Upload,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ApprovalRequest,
  DevTaskStatus,
  ExecutionTask,
  ReleaseRecord,
  RoleDefinition,
  SystemUser,
} from '../../types/prototype';
import {
  canUserExecutePmVerify,
  validateReleasePreconditions,
} from '../../utils/workflowEngine';
import {
  EpointSearchBar,
  EpointSectionHeader,
  PaginationBar,
  RiskTag,
  StatusTag,
} from '../common/SharedUI';

// =========================================================
// 1. 开发配置自测列表 (dev-config) — V1.1 合并节点
// =========================================================
export function DevConfigListView({
  tasks,
  requests,
  roleDef,
  onOpenTaskDetail,
  onGoToPmVerify,
}: {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  roleDef: RoleDefinition;
  onOpenTaskDetail: (taskId: string) => void;
  onGoToPmVerify: (taskId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter === 'reject') {
        if (!t.mustRetestAfterReject && t.pmVerify.status !== '验证不通过') return false;
      } else if (statusFilter && t.devStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hit =
          t.id.toLowerCase().includes(q) ||
          t.requestId.toLowerCase().includes(q) ||
          (t.oaRequestNo || '').toLowerCase().includes(q) ||
          t.requestTitle.toLowerCase().includes(q) ||
          t.projectName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tasks, keyword, statusFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const radioStatuses: Array<{ label: string; value: DevTaskStatus | 'reject' | '' }> = [
    { label: '全部', value: '' },
    { label: '开发配置自测中', value: '开发配置自测中' },
    { label: '自测不通过', value: '自测不通过' },
    { label: 'PM验证退回重改', value: 'reject' },
    { label: '自测通过', value: '自测通过' },
  ];

  const activeTask = tasks.find((t) => t.id === selectedId) || paged[0] || null;

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!activeTask}
            onClick={() => activeTask && onOpenTaskDetail(activeTask.id)}
            className="epoint-btn-primary"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>进入开发配置自测</span>
          </button>
          <span className="text-[#64748b]">
            V1.1 合并节点：配置开发人员在<strong>测试环境</strong>完成参数调整并同步提交自测结果；自测通过后独立交由<strong>项目经理审核验证</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label="开发配置自测状态筛选">
          {radioStatuses.map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="dev-config-status-radio"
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
            <span className="text-[#555555]">任务/申请单/OA单号/项目：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="输入任务号 / 申请编号 / OA单号 / 项目名称"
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
                <th>任务编号</th>
                <th>关联申请单 / OA单号</th>
                <th>变更内容 / 平台</th>
                <th>配置开发</th>
                <th>开发配置自测状态</th>
                <th>项目经理验证状态</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#64748b]">
                    暂无符合条件的开发配置自测任务
                  </td>
                </tr>
              ) : (
                paged.map((t, idx) => {
                  const req = requests.find((r) => r.id === t.requestId);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={selectedId === t.id ? 'epoint-row-highlight' : ''}
                    >
                      <td className="text-center font-mono-tabular text-[#64748b]">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="font-mono-tabular font-medium text-[#222222] whitespace-nowrap">
                        {t.id}
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap">
                        <div className="text-[#2d8cf0]">{t.requestId}</div>
                        {t.oaRequestNo && (
                          <div className="text-[10.5px] text-[#64748b]">{t.oaRequestNo}</div>
                        )}
                      </td>
                      <td>
                        <div className="font-medium text-[#222222]">{t.requestTitle}</div>
                        <div className="text-[11px] text-[#64748b] flex items-center gap-2 mt-0.5">
                          <span>{t.projectName}</span>
                          {req && <RiskTag level={req.highestRiskLevel} />}
                        </div>
                        {(t.mustRetestAfterReject || t.pmVerify.status === '验证不通过') && (
                          <div className="text-[11px] text-[#c93632] font-medium mt-0.5">
                            退回提示：{t.pmVerify.note || '修改后请重新提交自测与项目经理验证'}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap">{t.developerName}</td>
                      <td className="whitespace-nowrap">
                        <StatusTag status={t.devStatus} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusTag status={t.pmVerify.status} />
                      </td>
                      <td
                        className="text-center whitespace-nowrap space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenTaskDetail(t.id)}
                          className="text-[#2d8cf0] hover:underline font-medium"
                        >
                          {roleDef.canDevConfig &&
                          (t.devStatus === '开发配置自测中' || t.devStatus === '自测不通过')
                            ? '配置并提交自测'
                            : '查看详情'}
                        </button>
                        {roleDef.canPmVerify &&
                          t.devStatus === '自测通过' &&
                          t.pmVerify.status === '待验证' && (
                            <button
                              type="button"
                              onClick={() => onGoToPmVerify(t.id)}
                              className="epoint-btn-primary"
                            >
                              去验证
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
    </div>
  );
}

// =========================================================
// 2. 开发配置自测详情页 (exec-detail) — 合并配置调整 + 自测提交
// =========================================================
export function ExecTaskDetailView({
  task,
  request,
  roleDef,
  onBack,
  onSubmitDevConfigAndSelfTest,
  onGoToPmVerify,
}: {
  task: ExecutionTask;
  request?: ApprovalRequest;
  roleDef: RoleDefinition;
  onBack: () => void;
  onSubmitDevConfigAndSelfTest: (params: {
    taskId: string;
    testEnvConfiguredValues: ExecutionTask['testEnvConfiguredValues'];
    devConfigNote: string;
    selfTestResult: '通过' | '不通过';
    selfTestNote: string;
    selfTestAttachment: string;
  }) => { ok: boolean; error?: string };
  onGoToPmVerify: (taskId: string) => void;
}) {
  const [values, setValues] = useState<ExecutionTask['testEnvConfiguredValues']>(() =>
    task.testEnvConfiguredValues.map((v) => {
      const reqItem = request?.items.find((i) => i.configId === v.configId);
      return {
        ...v,
        testEnvValue: v.testEnvValue || reqItem?.afterValue || '',
      };
    })
  );
  const [devConfigNote, setDevConfigNote] = useState(
    task.devConfigNote || '已在测试环境完成参数调整及配置缓存刷新。'
  );
  const [selfTestResult, setSelfTestResult] = useState<'通过' | '不通过'>(
    task.selfTest?.result === '不通过' ? '不通过' : '通过'
  );
  const [selfTestNote, setSelfTestNote] = useState(
    task.selfTest?.note || '测试环境扫码登录、发证接口及参数回显联调正常，无异常报错。'
  );
  const [selfTestAttachment, setSelfTestAttachment] = useState(
    task.selfTest?.attachment || '测试环境配置与自测截图.png'
  );
  const [errMsg, setErrMsg] = useState('');

  const canHandle =
    roleDef.canDevConfig &&
    (task.devStatus === '开发配置自测中' || task.devStatus === '自测不通过');

  const handleSubmit = () => {
    if (values.some((v) => !v.testEnvValue.trim())) {
      setErrMsg('请完整填写所有变更项在测试环境的实际配置值');
      return;
    }
    if (!devConfigNote.trim()) {
      setErrMsg('请填写配置调整说明');
      return;
    }
    if (!selfTestNote.trim()) {
      setErrMsg('请填写自测结果说明');
      return;
    }
    const res = onSubmitDevConfigAndSelfTest({
      taskId: task.id,
      testEnvConfiguredValues: values,
      devConfigNote: devConfigNote.trim(),
      selfTestResult,
      selfTestNote: selfTestNote.trim(),
      selfTestAttachment: selfTestAttachment.trim() || '开发自测证明材料.png',
    });
    if (!res.ok) {
      setErrMsg(res.error || '提交失败');
    } else {
      setErrMsg('');
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#dce4ec] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onBack} className="epoint-btn-default">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs text-[#64748b]">{task.id}</span>
              <h1 className="text-sm font-bold text-[#222222]">{task.requestTitle}</h1>
            </div>
            <p className="text-xs text-[#64748b] mt-0.5">
              关联申请：{task.requestId}（{task.oaRequestNo || '-'}） · 项目：{task.projectName} · 合并节点「开发配置自测」（非正式发布）
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusTag status={task.devStatus} />
          {task.devStatus === '自测通过' &&
            task.pmVerify.status === '待验证' &&
            roleDef.canPmVerify && (
              <button
                type="button"
                onClick={() => onGoToPmVerify(task.id)}
                className="epoint-btn-primary"
              >
                前往项目经理审核验证
              </button>
            )}
        </div>
      </div>

      {(task.mustRetestAfterReject || task.pmVerify.status === '验证不通过') && (
        <div className="bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs text-[#c93632] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>退回重做提示：</strong>
            {task.pmVerify.note
              ? `上轮项目经理验证未通过（原因：${task.pmVerify.note}）。`
              : '上轮自测未通过。'}
            请在测试环境重新调整配置并再次提交自测通过，才可流转至项目经理审核验证。
          </span>
        </div>
      )}

      {request && (
        <div className="bg-white border border-[#dce4ec] p-4 space-y-2.5 text-xs">
          <EpointSectionHeader index="01" title="配置调整内容（测试环境实际值录入）" />
          <div className="overflow-x-auto border border-[#dce4ec]">
            <table className="epoint-table">
              <thead>
                <tr>
                  <th className="w-11 text-center">序</th>
                  <th>配置名称 / 编码</th>
                  <th>变更前值</th>
                  <th>申请目标值</th>
                  <th>测试环境实际配置值 *</th>
                </tr>
              </thead>
              <tbody>
                {request.items.map((it, idx) => {
                  const valEntry = values.find((v) => v.configId === it.configId);
                  return (
                    <tr key={it.configId}>
                      <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                      <td>
                        <div className="font-medium text-[#222222]">{it.configName}</div>
                        <div className="text-[11px] font-mono-tabular text-[#64748b]">
                          {it.configCode}
                        </div>
                      </td>
                      <td className="text-[#64748b]">{it.beforeValue}</td>
                      <td className="font-semibold text-[#2d8cf0]">{it.afterValue}</td>
                      <td>
                        {canHandle ? (
                          <input
                            type="text"
                            value={valEntry?.testEnvValue ?? ''}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setValues((prev) =>
                                prev.map((v) =>
                                  v.configId === it.configId ? { ...v, testEnvValue: nextVal } : v
                                )
                              );
                              setErrMsg('');
                            }}
                            className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
                          />
                        ) : (
                          <span className="font-medium text-[#15803d]">
                            {valEntry?.testEnvValue || '尚未配置'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#dce4ec] p-4 space-y-3 text-xs">
        <EpointSectionHeader index="02" title="开发配置说明与自测结果提交" />

        {!canHandle ? (
          <div className="p-3 bg-[#f8fafd] border border-[#dce4ec] space-y-1.5">
            <div>
              <strong>配置开发人：</strong>
              {task.developerName} · 提交时间：{task.selfTest?.testedAt || task.actualConfiguredAt || '处理中'}
            </div>
            <div>
              <strong>配置调整说明：</strong>
              {task.devConfigNote || '暂无'}
            </div>
            <div>
              <strong>自测结果：</strong>
              <StatusTag status={task.devStatus} /> · {task.selfTest?.note || '暂无'}
            </div>
            <div>
              <strong>证明材料：</strong>
              {task.selfTest?.attachment || '暂无'}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="font-medium text-[#222222]">
                测试环境配置调整说明 <span className="text-[#e04844]">*</span>
              </label>
              <textarea
                rows={2}
                value={devConfigNote}
                onChange={(e) => {
                  setDevConfigNote(e.target.value);
                  setErrMsg('');
                }}
                className="w-full p-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-medium text-[#222222]">
                  自测结果 <span className="text-[#e04844]">*</span>
                </label>
                <select
                  value={selfTestResult}
                  onChange={(e) => setSelfTestResult(e.target.value as '通过' | '不通过')}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  <option value="通过">通过（流转至项目经理审核验证）</option>
                  <option value="不通过">不通过（停留在开发配置自测中，拦截验证）</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium text-[#222222]">证明材料附件名称</label>
                <div className="flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#2d8cf0] shrink-0" />
                  <input
                    type="text"
                    value={selfTestAttachment}
                    onChange={(e) => setSelfTestAttachment(e.target.value)}
                    className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-[#222222]">
                自测说明 <span className="text-[#e04844]">*</span>
              </label>
              <textarea
                rows={3}
                value={selfTestNote}
                onChange={(e) => {
                  setSelfTestNote(e.target.value);
                  setErrMsg('');
                }}
                className="w-full p-2 border border-[#cfd8e3] rounded-[2px] focus:outline-none focus:border-[#2d8cf0]"
              />
              {errMsg && <p className="text-[#e04844]">{errMsg}</p>}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmit}
                className={
                  selfTestResult === '通过'
                    ? 'inline-flex items-center gap-1.5 px-4 h-7 bg-[#15803d] text-white font-medium rounded-[2px] hover:bg-[#166534]'
                    : 'epoint-btn-danger'
                }
              >
                {selfTestResult === '通过' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>
                  {selfTestResult === '通过'
                    ? '提交配置并标记自测通过（转PM验证）'
                    : '记录自测不通过（留存开发整改）'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================
// 3. 项目经理审核验证工作台 (pm-verify) — 独立节点，开发禁止自审
// =========================================================
export function PmVerifyView({
  tasks,
  requests,
  roleDef,
  currentUser,
  initialTaskId,
  onSubmitPmVerify,
  onNavigateNext,
}: {
  tasks: ExecutionTask[];
  requests: ApprovalRequest[];
  roleDef: RoleDefinition;
  currentUser: SystemUser;
  initialTaskId?: string | null;
  onSubmitPmVerify: (params: {
    taskId: string;
    passed: boolean;
    checklist: NonNullable<ExecutionTask['pmVerify']['checklist']>;
    verifyNote: string;
    attachment: string;
    testEnvActualValues: ExecutionTask['pmVerify']['testEnvActualValues'];
  }) => { ok: boolean; error?: string };
  onNavigateNext: (nextStatus: string) => void;
}) {
  const verifyCandidates = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (t.devStatus === '自测通过' && !t.mustRetestAfterReject) ||
          t.pmVerify.status === '验证通过' ||
          t.pmVerify.status === '验证不通过'
      ),
    [tasks]
  );

  const [selectedTaskId, setSelectedTaskId] = useState(
    initialTaskId ||
      verifyCandidates.find((t) => t.pmVerify.status === '待验证' && t.devStatus === '自测通过')
        ?.id ||
      verifyCandidates[0]?.id ||
      ''
  );

  const activeTask =
    tasks.find((t) => t.id === selectedTaskId) ||
    verifyCandidates.find((t) => t.pmVerify.status === '待验证' && t.devStatus === '自测通过') ||
    verifyCandidates[0] ||
    null;
  const activeReq = activeTask
    ? requests.find((r) => r.id === activeTask.requestId)
    : undefined;

  useEffect(() => {
    if (initialTaskId) setSelectedTaskId(initialTaskId);
  }, [initialTaskId]);

  const [checklist, setChecklist] = useState<NonNullable<ExecutionTask['pmVerify']['checklist']>>({
    configAccurate: true,
    matchesRequest: true,
    noImpactOnExisting: true,
    clientNormal: true,
    noException: true,
  });
  const [verifyNote, setVerifyNote] = useState(
    '已核对测试环境实际配置结果，与业务需求一致，核心流程正常无异常。'
  );
  const [attachment, setAttachment] = useState('PM测试环境验证截图.png');
  const [errMsg, setErrMsg] = useState('');

  const authCheck = useMemo(() => {
    if (!activeTask) return { allowed: false, reason: '未选择验证任务' };
    return canUserExecutePmVerify({
      roleDef,
      task: activeTask,
    });
  }, [activeTask, roleDef]);

  const checklistItems: Array<{
    key: keyof NonNullable<ExecutionTask['pmVerify']['checklist']>;
    label: string;
  }> = [
    { key: 'configAccurate', label: '1. 测试环境配置值准确无误' },
    { key: 'matchesRequest', label: '2. 实际生效值与申请目标值一致' },
    { key: 'noImpactOnExisting', label: '3. 未影响现有存量业务与互认' },
    { key: 'clientNormal', label: '4. 客户端核心功能（登录/签章/下载）正常' },
    { key: 'noException', label: '5. 日志及监控无异常报错' },
  ];

  const allChecked = Object.values(checklist).every(Boolean);

  const handleAction = (passed: boolean) => {
    if (!activeTask) return;
    if (passed && !allChecked) {
      setErrMsg('验证通过前必须勾选确认全部 5 项核查清单，或选择「验证不通过」退回开发');
      return;
    }
    if (!verifyNote.trim()) {
      setErrMsg(passed ? '请填写验证结论说明' : '验证不通过时必须填写意见并退回开发人员修改');
      return;
    }
    const res = onSubmitPmVerify({
      taskId: activeTask.id,
      passed,
      checklist,
      verifyNote: verifyNote.trim(),
      attachment: attachment.trim() || 'PM验证凭证.png',
      testEnvActualValues: activeTask.pmVerify.testEnvActualValues,
    });
    if (!res.ok) {
      setErrMsg(res.error || '校验失败');
    } else {
      setErrMsg('');
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <ListChecks className="w-4 h-4 text-[#0f766e]" />
          <span className="font-semibold text-[#222222]">项目经理审核验证工作台（独立节点）</span>
          <span className="text-[#64748b]">
            当前角色：<strong className="text-[#222222]">{roleDef.name}</strong>（{currentUser.name}） · 与开发配置自测严格分离，开发角色禁止自审
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left Queue */}
        <div className="xl:col-span-4 bg-white border border-[#dce4ec] overflow-hidden">
          <div className="px-3.5 py-2 bg-[#3a95e7] text-white font-medium text-xs">
            项目经理审核验证队列（{verifyCandidates.length}）
          </div>
          <div className="divide-y divide-[#e6ecf2]">
            {verifyCandidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748b]">
                暂无待验证任务（需先完成开发配置自测并通过）
              </div>
            ) : (
              verifyCandidates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedTaskId(t.id);
                    setErrMsg('');
                  }}
                  className={`w-full text-left p-3 text-xs transition-colors ${
                    activeTask?.id === t.id ? 'bg-[#fff9db]' : 'hover:bg-[#edf5ff]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-[#222222]">{t.id}</span>
                    <StatusTag status={t.pmVerify.status} />
                  </div>
                  <div className="font-medium text-[#222222] mt-1 line-clamp-1">
                    {t.requestTitle}
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-0.5">
                    指定验证人：{t.pmVerify.designatedVerifierName}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Detail */}
        <div className="xl:col-span-8 bg-white border border-[#dce4ec] p-4 text-xs space-y-4">
          {!activeTask ? (
            <div className="py-12 text-center text-[#64748b]">请选择左侧待验证任务</div>
          ) : (
            <>
              <EpointSectionHeader
                index="01"
                title={activeTask.requestTitle}
                rightExtra={
                  <div className="flex items-center gap-2">
                    <StatusTag status={activeTask.pmVerify.status} />
                    {activeReq &&
                      (activeReq.status === '待商务审核' ||
                        activeReq.status === '待GM审核' ||
                        activeReq.status === '待BU总审核' ||
                        activeReq.status === '待正式发布') && (
                        <button
                          type="button"
                          onClick={() => onNavigateNext(activeReq.status)}
                          className="epoint-btn-default"
                        >
                          前往：{activeReq.status}
                        </button>
                      )}
                  </div>
                }
              />

              {/* Role Separation Notice */}
              <div
                className={`p-2.5 border flex items-center justify-between gap-2 ${
                  authCheck.allowed
                    ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#15803d]'
                    : 'bg-[#fef2f2] border-[#fecaca] text-[#c93632]'
                }`}
              >
                <span className="font-medium">
                  {authCheck.allowed
                    ? `权限核验通过：当前账号「${currentUser.name}（${roleDef.name}）」可独立执行验证`
                    : authCheck.reason}
                </span>
                <span className="text-[11px] text-[#475569] shrink-0">
                  验证通过后将按规则流转：商务审核(条件) → GM审核(条件) → BU总审核(固定必经)
                </span>
              </div>

              {/* Comparison Table */}
              <div className="space-y-2">
                <EpointSectionHeader index="02" title="申请预期值 vs 测试环境实际配置结果" />
                <div className="overflow-x-auto border border-[#dce4ec]">
                  <table className="epoint-table">
                    <thead>
                      <tr>
                        <th>配置项名称</th>
                        <th>申请期望值</th>
                        <th>测试环境实际配置值</th>
                        <th className="w-24 text-center">一致性</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTask.pmVerify.testEnvActualValues.map((row) => (
                        <tr key={row.configId}>
                          <td className="font-medium text-[#222222]">{row.configName}</td>
                          <td className="text-[#2d8cf0] font-semibold">{row.expectedValue}</td>
                          <td className="font-medium text-[#222222]">
                            {row.actualTestValue || '-'}
                          </td>
                          <td className="text-center">
                            {row.matched ? (
                              <span className="text-[#15803d] font-medium">一致</span>
                            ) : (
                              <span className="text-[#c93632] font-medium">存在差异</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {activeTask.selfTest && (
                  <div className="text-[11.5px] text-[#475569] bg-[#f8fafd] px-3 py-2 border border-[#dce4ec]">
                    <strong>开发配置自测回执：</strong>
                    {activeTask.selfTest.testerName}（{activeTask.selfTest.testedAt}）：
                    {activeTask.selfTest.note} · 附件：{activeTask.selfTest.attachment || '无'}
                  </div>
                )}
              </div>

              {/* 5-Item Checklist */}
              <div className="space-y-2">
                <EpointSectionHeader index="03" title="5项验证核查清单" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {checklistItems.map((item) => {
                    const checked =
                      activeTask.pmVerify.status === '验证通过' && activeTask.pmVerify.checklist
                        ? activeTask.pmVerify.checklist[item.key]
                        : checklist[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex items-center gap-2 p-2.5 border border-[#dce4ec] rounded-[2px] bg-white cursor-pointer hover:bg-[#f8fafd]"
                      >
                        <input
                          type="checkbox"
                          disabled={activeTask.pmVerify.status !== '待验证' || !authCheck.allowed}
                          checked={checked}
                          onChange={(e) => {
                            setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }));
                            setErrMsg('');
                          }}
                          className="accent-[#2d8cf0]"
                        />
                        <span className="text-[#222222]">{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-medium text-[#222222]">验证说明与退回意见 *</label>
                <textarea
                  rows={3}
                  disabled={activeTask.pmVerify.status !== '待验证' || !authCheck.allowed}
                  value={
                    activeTask.pmVerify.status === '待验证'
                      ? verifyNote
                      : activeTask.pmVerify.note || verifyNote
                  }
                  onChange={(e) => {
                    setVerifyNote(e.target.value);
                    setErrMsg('');
                  }}
                  className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                />
                {errMsg && <p className="text-[#e04844]">{errMsg}</p>}
              </div>

              {activeTask.pmVerify.status === '待验证' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <Upload className="w-4 h-4 text-[#2d8cf0]" />
                    <input
                      type="text"
                      value={attachment}
                      onChange={(e) => setAttachment(e.target.value)}
                      aria-label="验证截图附件"
                      className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!authCheck.allowed}
                      onClick={() => handleAction(true)}
                      className="inline-flex items-center gap-1.5 px-4 h-7 bg-[#15803d] text-white font-medium rounded-[2px] hover:bg-[#166534] disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>验证通过</span>
                    </button>
                    <button
                      type="button"
                      disabled={!authCheck.allowed}
                      onClick={() => handleAction(false)}
                      className="epoint-btn-danger disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>验证不通过（退回开发）</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================
// 4. 正式发布与发布结果通知工作台 (formal-release)
// =========================================================
export function FormalReleaseView({
  releases,
  requests,
  tasks,
  roleDef,
  onExecuteRelease,
  onExecutePerPlatformRelease,
  onOpenRequestDetail,
}: {
  releases: ReleaseRecord[];
  requests: ApprovalRequest[];
  tasks: ExecutionTask[];
  roleDef: RoleDefinition;
  onExecuteRelease: (params: {
    releaseId: string;
    releaseNote: string;
    simulateFailure?: boolean;
    failureReason?: string;
  }) => void;
  onExecutePerPlatformRelease?: (params: {
    releaseId: string;
    detailId: string;
    outcome: 'success' | 'failure';
    failureReason?: string;
  }) => void;
  onOpenRequestDetail: (reqId: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [releaseModalTarget, setReleaseModalTarget] = useState<ReleaseRecord | null>(null);
  const [releaseNote, setReleaseNote] = useState(
    '已核对开发配置自测、项目经理验证、商务审核、GM审核及BU总审核全链路记录无误，执行正式环境发布。'
  );
  const [failureReason, setFailureReason] = useState(
    '生产网关节点配置同步超时（HTTP 504），已保持原配置未生效。'
  );
  const [simulateFail, setSimulateFail] = useState(false);
  const [doubleConfirmed, setDoubleConfirmed] = useState(false);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return releases.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const hit =
          r.id.toLowerCase().includes(q) ||
          r.requestId.toLowerCase().includes(q) ||
          (r.oaRequestNo || '').toLowerCase().includes(q) ||
          r.configNameSummary.toLowerCase().includes(q) ||
          r.projectName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [releases, keyword, statusFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const targetReq = releaseModalTarget
    ? requests.find((r) => r.id === releaseModalTarget.requestId)
    : undefined;
  const targetTask = releaseModalTarget
    ? tasks.find((t) => t.requestId === releaseModalTarget.requestId)
    : undefined;
  const precheck = releaseModalTarget && targetReq
    ? validateReleasePreconditions({
        request: targetReq,
        task: targetTask,
        release: releaseModalTarget,
        roleDef,
      })
    : { allowed: false, reasons: ['未找到关联申请单'] };

  const activeRelease = releases.find((r) => r.id === selectedId) || paged[0] || null;

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {roleDef.canFormalRelease &&
            activeRelease &&
            (activeRelease.status === '待正式发布' || activeRelease.status === '发布失败') &&
            activeRelease.buApproval?.status === 'BU总审核通过' && (
              <button
                type="button"
                onClick={() => {
                  setSimulateFail(false);
                  setDoubleConfirmed(false);
                  setReleaseModalTarget(activeRelease);
                }}
                className="epoint-btn-primary"
              >
                <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {activeRelease.status === '发布失败' ? '重试正式发布' : '正式发布选中单据'}
                </span>
              </button>
            )}
          <span className="text-[#64748b]">
            硬门禁：必须<strong>BU总审核通过</strong>后方可发布；<strong>发布失败</strong>不标记已生效且<strong>不发送生效通知</strong>；发布成功后通过OA发送「发布结果通知」
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label="正式发布状态筛选">
          {[
            { label: '全部', value: '' },
            { label: '待正式发布', value: '待正式发布' },
            { label: '发布失败', value: '发布失败' },
            { label: '已发布/已生效', value: '已发布/已生效' },
            { label: '待BU总审核', value: '待BU总审核' },
            { label: '待GM审核', value: '待GM审核' },
            { label: '待商务审核', value: '待商务审核' },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="formal-release-status-radio"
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
            <span className="text-[#555555]">发布单/申请单/配置名称：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="输入发布单号、申请单号、配置名称或项目"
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
                <th className="w-10 text-center">序</th>
                <th>发布编号</th>
                <th>关联申请单</th>
                <th>变更配置 / 项目</th>
                <th>版本</th>
                <th>商务审核</th>
                <th>GM审核</th>
                <th>BU总审核</th>
                <th>发布状态</th>
                <th>发布结果通知</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-[#64748b]">
                    暂无符合条件的发布记录
                  </td>
                </tr>
              ) : (
                paged.map((rel, idx) => {
                  const buPassed = rel.buApproval?.status === 'BU总审核通过';
                  const canPublishAction =
                    roleDef.canFormalRelease &&
                    (rel.status === '待正式发布' || rel.status === '发布失败');
                  const hasPerPlatform =
                    (rel.platformReleaseResults && rel.platformReleaseResults.length > 0) ||
                    (rel.platformLaunchResults && rel.platformLaunchResults.length > 0);
                  return (
                    <React.Fragment key={rel.id}>
                      <tr
                        onClick={() => setSelectedId(rel.id)}
                        className={selectedId === rel.id ? 'epoint-row-highlight' : ''}
                      >
                        <td className="text-center font-mono-tabular text-[#64748b]">
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className="font-mono-tabular font-medium text-[#222222] whitespace-nowrap">
                          {rel.id}
                        </td>
                        <td className="font-mono-tabular whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenRequestDetail(rel.requestId);
                            }}
                            className="text-[#2d8cf0] hover:underline"
                          >
                            {rel.requestId}
                          </button>
                          {rel.oaRequestNo && (
                            <div className="text-[10.5px] text-[#64748b]">{rel.oaRequestNo}</div>
                          )}
                        </td>
                        <td>
                          <div className="font-medium text-[#222222]">{rel.configNameSummary}</div>
                          <div className="text-[11px] text-[#64748b]">{rel.projectName}</div>
                          {rel.failureReason && (
                            <div className="text-[11px] text-[#c93632] mt-0.5">
                              异常说明：{rel.failureReason}
                              {!hasPerPlatform ? `（重试 ${rel.retryCount || 0} 次）` : ''}
                            </div>
                          )}
                        </td>
                        <td className="font-mono-tabular font-semibold text-[#2d8cf0] whitespace-nowrap">
                          {rel.releaseVersion}
                        </td>
                        <td className="whitespace-nowrap">
                          <StatusTag status={rel.commercialReview.status} />
                        </td>
                        <td className="whitespace-nowrap">
                          <StatusTag status={rel.gmApproval.status} />
                        </td>
                        <td className="whitespace-nowrap">
                          <StatusTag status={rel.buApproval?.status || '待BU总审核'} />
                        </td>
                        <td className="whitespace-nowrap">
                          <StatusTag status={rel.status} />
                          {rel.publisherName && (
                            <div className="text-[11px] text-[#64748b] mt-0.5">
                              {rel.publisherName} · {rel.releasedAt || '-'}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap">
                          {rel.status === '已发布/已生效' && rel.releaseNotifiedAt ? (
                            <div className="text-[11px] text-[#15803d]">
                              <div className="font-medium">已发送OA通知</div>
                              <div className="font-mono-tabular text-[#64748b]">{rel.releaseNotifiedAt}</div>
                            </div>
                          ) : rel.status === '发布失败' ? (
                            <span className="text-[11px] text-[#c93632]">未发送（发布失败不通知）</span>
                          ) : (
                            <span className="text-[11px] text-[#64748b]">待发布成功后触发</span>
                          )}
                        </td>
                        <td
                          className="text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canPublishAction && !hasPerPlatform ? (
                            <button
                              type="button"
                              disabled={!buPassed}
                              title={!buPassed ? 'BU总审核未通过，禁止正式发布' : ''}
                              onClick={() => {
                                setSimulateFail(false);
                                setDoubleConfirmed(false);
                                setReleaseModalTarget(rel);
                              }}
                              className="epoint-btn-primary disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              <Rocket className="w-3.5 h-3.5" />
                              <span>{rel.status === '发布失败' ? '重试发布' : '正式发布'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenRequestDetail(rel.requestId)}
                              className="text-[#2d8cf0] hover:underline"
                            >
                              查看全链路
                            </button>
                          )}
                        </td>
                      </tr>
                      {hasPerPlatform && (
                        <tr className="bg-[#f8fafd]">
                          <td colSpan={11} className="px-6 py-2.5">
                            <div className="text-[11px] text-[#115599] font-medium mb-1.5 flex items-center justify-between">
                              <span>
                                └─ 分平台独立发布明细（整单审批已绑定主申请单 {rel.requestId}；仅在BU总审核通过后允许逐平台发布）
                              </span>
                              {!buPassed && (
                                <span className="text-[#c93632]">
                                  硬门禁锁定：BU总审核未通过，严禁任何单个平台发布
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
                              {(rel.platformReleaseResults || []).map((d) => (
                                <div key={d.id} className="bg-white border border-[#dce4ec] p-2.5 rounded-[2px] text-[11px] space-y-1.5">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-semibold text-[#222222] truncate">{d.platformName}</span>
                                    <StatusTag status={d.releaseStatus} />
                                  </div>
                                  <div className="text-[#64748b] truncate">目标：{d.afterValue}</div>
                                  <div className="text-[#64748b]">生效时间：{d.effectiveAt || '未生效'}</div>
                                  {d.failureReason && (
                                    <div className="text-[#c93632]">{d.failureReason}</div>
                                  )}
                                  {roleDef.canFormalRelease && buPassed && onExecutePerPlatformRelease && d.releaseStatus !== '发布成功' && (
                                    <div className="flex items-center gap-1.5 pt-1 border-t border-[#f1f5f9]">
                                      <button
                                        type="button"
                                        onClick={() => onExecutePerPlatformRelease({ releaseId: rel.id, detailId: d.id, outcome: 'success' })}
                                        className="px-2 h-6 bg-[#15803d] text-white rounded-[2px] hover:bg-[#166534]"
                                      >
                                        {d.releaseStatus === '发布失败' ? '重试成功' : '发布成功'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onExecutePerPlatformRelease({ releaseId: rel.id, detailId: d.id, outcome: 'failure', failureReason: `${d.platformName}节点同步超时（HTTP 504），未生效` })}
                                        className="px-2 h-6 bg-[#c93632] text-white rounded-[2px] hover:bg-[#b91c1c]"
                                      >
                                        模拟失败
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                              {(rel.platformLaunchResults || []).map((p) => (
                                <div key={p.id} className="bg-white border border-[#dce4ec] p-2.5 rounded-[2px] text-[11px] space-y-1.5">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-semibold text-[#222222] truncate">{p.platformName}</span>
                                    <StatusTag status={p.releaseStatus} />
                                  </div>
                                  <div className="text-[#64748b] truncate">售价：{p.caPublicPrice}</div>
                                  <div className="text-[#64748b]">生效时间：{p.effectiveAt || '未上线'}</div>
                                  {p.failureReason && (
                                    <div className="text-[#c93632]">{p.failureReason}</div>
                                  )}
                                  {roleDef.canFormalRelease && buPassed && onExecutePerPlatformRelease && p.releaseStatus !== '发布成功' && (
                                    <div className="flex items-center gap-1.5 pt-1 border-t border-[#f1f5f9]">
                                      <button
                                        type="button"
                                        onClick={() => onExecutePerPlatformRelease({ releaseId: rel.id, detailId: p.id, outcome: 'success' })}
                                        className="px-2 h-6 bg-[#15803d] text-white rounded-[2px] hover:bg-[#166534]"
                                      >
                                        {p.releaseStatus === '发布失败' ? '重试上线' : '发布上线'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onExecutePerPlatformRelease({ releaseId: rel.id, detailId: p.id, outcome: 'failure', failureReason: `${p.platformName}上线校验失败，保持未上线状态` })}
                                        className="px-2 h-6 bg-[#c93632] text-white rounded-[2px] hover:bg-[#b91c1c]"
                                      >
                                        模拟失败
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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

      {/* Formal Release Gate & Confirmation Modal */}
      {releaseModalTarget && (
        <div
          className="fixed inset-0 z-[75] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="正式发布前置核验与确认"
        >
          <div className="bg-white w-full max-w-xl border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <span className="font-medium text-sm">
                正式发布前置门禁核验：{releaseModalTarget.id}（{releaseModalTarget.requestId}）
              </span>
              <button
                type="button"
                onClick={() => setReleaseModalTarget(null)}
                aria-label="关闭发布窗口"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5 bg-[#f8fafd] border border-[#dce4ec] p-3">
                <div>
                  <span className="text-[#64748b]">开发配置自测：</span>
                  <strong className="text-[#15803d]">{targetTask?.devStatus || '-'}</strong>
                </div>
                <div>
                  <span className="text-[#64748b]">项目经理审核验证：</span>
                  <strong className="text-[#15803d]">{targetTask?.pmVerify.status || '-'}</strong>
                </div>
                <div>
                  <span className="text-[#64748b]">商务审核：</span>
                  <strong>{releaseModalTarget.commercialReview.status}</strong>
                </div>
                <div>
                  <span className="text-[#64748b]">GM审核：</span>
                  <strong>{releaseModalTarget.gmApproval.status}</strong>
                </div>
                <div className="col-span-2 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#b91c1c]" />
                  <span className="text-[#64748b]">BU总审核（固定必经）：</span>
                  <strong className={releaseModalTarget.buApproval?.status === 'BU总审核通过' ? 'text-[#15803d]' : 'text-[#c93632]'}>
                    {releaseModalTarget.buApproval?.status || '待BU总审核'}
                  </strong>
                  {releaseModalTarget.buApproval?.approverName && (
                    <span className="text-[#64748b]">
                      （{releaseModalTarget.buApproval.approverName}）
                    </span>
                  )}
                </div>
              </div>

              {!precheck.allowed ? (
                <div className="p-3 bg-[#fef2f2] border border-[#fecaca] text-[#c93632] flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">系统硬门禁已阻断发布</div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5">
                      {precheck.reasons.map((rs, i) => (
                        <li key={i}>{rs}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="font-medium text-[#222222]">正式发布说明 *</label>
                    <textarea
                      rows={2}
                      value={releaseNote}
                      onChange={(e) => setReleaseNote(e.target.value)}
                      className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                    />
                  </div>
                  <label className="flex items-center gap-2 p-2.5 bg-[#eff6ff] border border-[#bfdbfe] text-[#1e3a8a] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doubleConfirmed}
                      onChange={(e) => setDoubleConfirmed(e.target.checked)}
                      className="accent-[#2d8cf0]"
                    />
                    <span className="font-medium">
                      二次确认：我已核验含BU总审核在内的全部前置审批结论，确认执行正式环境发布
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-[#b45309] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simulateFail}
                      onChange={(e) => setSimulateFail(e.target.checked)}
                      className="accent-[#d97706]"
                    />
                    <span>演示异常场景：模拟发布失败（不标记已生效、不发送成功通知）</span>
                  </label>
                  {simulateFail && (
                    <input
                      type="text"
                      value={failureReason}
                      onChange={(e) => setFailureReason(e.target.value)}
                      placeholder="填写发布失败异常说明"
                      className="w-full h-7 px-2 border border-[#fbbf24] bg-[#fffbeb] rounded-[2px]"
                    />
                  )}
                </>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReleaseModalTarget(null)}
                className="epoint-btn-default"
              >
                取消
              </button>
              {precheck.allowed && (
                <button
                  type="button"
                  disabled={!doubleConfirmed}
                  onClick={() => {
                    onExecuteRelease({
                      releaseId: releaseModalTarget.id,
                      releaseNote: releaseNote.trim(),
                      simulateFailure: simulateFail,
                      failureReason: simulateFail ? failureReason.trim() : undefined,
                    });
                    setReleaseModalTarget(null);
                  }}
                  className={`${simulateFail ? 'epoint-btn-danger' : 'epoint-btn-primary'} disabled:opacity-50`}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>{simulateFail ? '执行并模拟发布失败' : '确认正式发布并发送OA通知'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

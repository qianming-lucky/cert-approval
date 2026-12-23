import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Rocket,
} from 'lucide-react';
import type {
  ApprovalRequest,
  PageKey,
  ReleaseRecord,
  RoleDefinition,
} from '../../types/prototype';
import { EpointSearchBar, StatusTag } from '../common/SharedUI';

/**
 * 待我审批（按当前角色汇总所有待处理节点，直达对应审批/执行/发布页）
 */
export function MyTodosView({
  requests,
  releases,
  roleDef,
  onNavigate,
  onOpenRequest,
}: {
  requests: ApprovalRequest[];
  releases: ReleaseRecord[];
  roleDef: RoleDefinition;
  onNavigate: (page: PageKey) => void;
  onOpenRequest: (reqId: string) => void;
}) {
  const todos = useMemo(() => {
    const list: Array<{
      requestId: string;
      title: string;
      projectName: string;
      requestType: string;
      status: string;
      nodeLabel: string;
      targetPage: PageKey;
      updatedAt: string;
    }> = [];

    for (const r of requests) {
      if (r.status === '开发配置自测中' && roleDef.canDevConfig) {
        list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: '开发配置自测', targetPage: 'dev-config', updatedAt: r.updatedAt });
      }
      if (r.status === '待项目经理验证' && roleDef.canPmVerify) {
        list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: '项目经理审核验证', targetPage: 'pm-verify', updatedAt: r.updatedAt });
      }
      if (r.status === '待商务审核' && roleDef.canCommercialReview) {
        list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: '商务审核', targetPage: 'commercial-review', updatedAt: r.updatedAt });
      }
      if (r.status === '待GM审核' && roleDef.canGmApprove) {
        list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: 'GM审核', targetPage: 'gm-approval', updatedAt: r.updatedAt });
      }
      if (r.status === '待BU总审核' && roleDef.canBuApprove) {
        list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: 'BU总审核（固定必经）', targetPage: 'bu-approval', updatedAt: r.updatedAt });
      }
      if ((r.status === '待正式发布' || r.status === '发布中' || r.status === '发布失败') && roleDef.canFormalRelease) {
        const rel = releases.find((x) => x.requestId === r.id);
        if (rel?.buApproval.status === 'BU总审核通过') {
          list.push({ requestId: r.id, title: r.title, projectName: r.projectName, requestType: r.requestType, status: r.status, nodeLabel: '正式发布', targetPage: 'formal-release', updatedAt: r.updatedAt });
        }
      }
    }
    return list;
  }, [requests, releases, roleDef]);

  return (
    <div className="space-y-2 text-xs">
      <div className="bg-white border border-[#dce4ec] px-4 py-2.5 flex items-center justify-between">
        <span className="font-semibold text-[#115599] flex items-center gap-1.5">
          <ClipboardList className="w-4 h-4 text-[#2d8cf0]" />
          待我审批与待执行任务（当前角色：{roleDef.name}）
        </span>
        <span className="px-2 py-0.5 bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] rounded-[2px] font-medium">
          共 {todos.length} 条待办
        </span>
      </div>
      <div className="bg-white border border-[#dce4ec] overflow-x-auto">
        <table className="epoint-table">
          <thead>
            <tr>
              <th className="w-10 text-center">序</th>
              <th>申请单编号</th>
              <th>申请标题 / 项目</th>
              <th>申请类型</th>
              <th>当前状态</th>
              <th>待办节点</th>
              <th>更新时间</th>
              <th className="w-32 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {todos.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[#64748b]">
                  当前角色暂无待处理审批或执行任务
                </td>
              </tr>
            ) : (
              todos.map((t, idx) => (
                <tr key={`${t.requestId}-${t.nodeLabel}`}>
                  <td className="text-center font-mono-tabular">{idx + 1}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => onOpenRequest(t.requestId)}
                      className="font-mono-tabular text-[#2d8cf0] hover:underline font-medium"
                    >
                      {t.requestId}
                    </button>
                  </td>
                  <td>
                    <div className="font-medium text-[#222222]">{t.title}</div>
                    <div className="text-[11px] text-[#64748b]">{t.projectName}</div>
                  </td>
                  <td>{t.requestType}</td>
                  <td><StatusTag status={t.status} /></td>
                  <td className="font-medium text-[#115599]">{t.nodeLabel}</td>
                  <td className="font-mono-tabular text-[#64748b]">{t.updatedAt}</td>
                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => onNavigate(t.targetPage)}
                      className="epoint-btn-primary"
                    >
                      <span>去处理</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * 发布记录（含多平台独立发布结果与反向追溯所属主申请单）
 */
export function ReleaseRecordsView({
  releases,
  onOpenRequest,
}: {
  releases: ReleaseRecord[];
  onOpenRequest: (requestId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return releases.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const hit =
          r.id.toLowerCase().includes(q) ||
          r.requestId.toLowerCase().includes(q) ||
          r.projectName.toLowerCase().includes(q) ||
          r.platformName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [releases, statusFilter, keyword]);

  return (
    <div className="space-y-2 text-xs">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#115599] flex items-center gap-1.5">
          <Rocket className="w-4 h-4 text-[#2d8cf0]" />
          正式发布记录与多平台明细追溯
        </span>
        <div className="flex items-center gap-2">
          {['', '待正式发布', '发布中', '发布失败', '已发布/已生效'].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2 h-6 rounded-[2px] border text-[11px] ${
                statusFilter === st
                  ? 'bg-[#2d8cf0] text-white border-[#2d8cf0]'
                  : 'bg-white text-[#475569] border-[#cbd5e1] hover:border-[#2d8cf0]'
              }`}
            >
              {st || '全部状态'}
            </button>
          ))}
        </div>
      </div>

      <EpointSearchBar
        onSearch={() => {}}
        onReset={() => setKeyword('')}
        primaryFields={
          <label className="flex items-center gap-2">
            <span className="text-[#475569]">关键字：</span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="发布单号 / 主申请单号 / 平台名称"
              className="w-64 h-7 px-2 border border-[#cbd5e1] rounded-[2px]"
            />
          </label>
        }
      />

      <div className="bg-white border border-[#dce4ec] overflow-x-auto">
        <table className="epoint-table">
          <thead>
            <tr>
              <th>发布单号</th>
              <th>主申请单号（追溯）</th>
              <th>平台 / 变更摘要</th>
              <th>类型</th>
              <th>BU总审核</th>
              <th>发布状态</th>
              <th>发布人 / 时间</th>
              <th>结果说明 / 失败原因</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((rel) => (
              <React.Fragment key={rel.id}>
                <tr>
                  <td className="font-mono-tabular font-semibold">{rel.id}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => onOpenRequest(rel.requestId)}
                      className="font-mono-tabular text-[#2d8cf0] hover:underline"
                    >
                      {rel.requestId}
                    </button>
                  </td>
                  <td>
                    <div className="font-medium text-[#222222]">{rel.configNameSummary}</div>
                    <div className="text-[11px] text-[#64748b]">{rel.platformName}</div>
                  </td>
                  <td>{rel.requestType || '普通配置变更'}</td>
                  <td><StatusTag status={rel.buApproval.status} /></td>
                  <td><StatusTag status={rel.status} /></td>
                  <td className="font-mono-tabular text-[#64748b]">
                    {rel.publisherName || '-'} · {rel.releasedAt || '待发布'}
                  </td>
                  <td className="max-w-xs text-[11px]">
                    {rel.failureReason ? (
                      <span className="text-[#c93632]">{rel.failureReason}</span>
                    ) : rel.status === '已发布/已生效' ? (
                      <span className="text-[#15803d]">已正式生效并通知</span>
                    ) : (
                      <span className="text-[#64748b]">—</span>
                    )}
                  </td>
                </tr>
                {rel.platformReleaseResults && rel.platformReleaseResults.length > 0 && (
                  <tr className="bg-[#f8fafd]">
                    <td colSpan={8} className="px-6 py-2">
                      <div className="text-[11px] text-[#115599] font-medium mb-1">
                        └─ 分平台独立发布结果（反向追溯主申请单：{rel.requestId}）
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
                        {rel.platformReleaseResults.map((d) => (
                          <div key={d.id} className="bg-white border border-[#dce4ec] p-2 rounded-[2px] text-[11px] space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-medium truncate">{d.platformName}</span>
                              <StatusTag status={d.releaseStatus} />
                            </div>
                            <div className="text-[#64748b]">生效：{d.effectiveAt || '未生效'}</div>
                            {d.failureReason && (
                              <div className="text-[#c93632]">{d.failureReason}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


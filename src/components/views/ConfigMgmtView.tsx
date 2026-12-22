import React, { useMemo, useState } from 'react';
import {
  Edit3,
  FolderTree,
  GitBranch,
  History,
  Lock,
  Plus,
  Sliders,
  X,
} from 'lucide-react';
import type {
  ApprovalLevelRule,
  ConfigCategory,
  ConfigCategoryId,
  ConfigItem,
  ConfigVersionRecord,
  RiskLevel,
  RoleDefinition,
  WorkflowTemplate,
} from '../../types/prototype';
import { nowTimestamp } from '../../utils/workflowEngine';
import {
  DataSourceTag,
  EpointSearchBar,
  PaginationBar,
  RiskTag,
  StatusTag,
} from '../common/SharedUI';

export function ConfigItemsView({
  configItems,
  categories,
  versions,
  roleDef,
  onSaveConfigItem,
  onToggleConfigStatus,
  onRequestChangeForItem,
}: {
  configItems: ConfigItem[];
  categories: ConfigCategory[];
  versions: ConfigVersionRecord[];
  roleDef: RoleDefinition;
  onSaveConfigItem: (item: ConfigItem, isNew: boolean) => void;
  onToggleConfigStatus: (configId: string) => void;
  onRequestChangeForItem: (item: ConfigItem) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingItem, setEditingItem] = useState<ConfigItem | null>(null);
  const [isNewMode, setIsNewMode] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<ConfigItem | null>(null);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return configItems.filter((c) => {
      if (catFilter && c.categoryId !== catFilter) return false;
      if (riskFilter && c.riskLevel !== riskFilter) return false;
      if (sourceFilter && c.dataSource !== sourceFilter) return false;
      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.moduleName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [configItems, keyword, catFilter, riskFilter, sourceFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openNewModal = () => {
    setIsNewMode(true);
    setEditingItem({
      id: `cfg-${Date.now().toString().slice(-5)}`,
      name: '',
      code: '',
      moduleName: '客户端接入策略',
      categoryId: 'cat-client',
      categoryName: '客户端业务影响类',
      riskLevel: '二级',
      affectsClient: true,
      dataSource: '标证通管理端',
      currentValue: '',
      defaultValue: '',
      valueType: 'text',
      paramRule: '请按平台规范填报',
      applicableScope: '全局默认',
      allowChangeRequest: true,
      status: '启用',
      updatedAt: nowTimestamp(),
      description: '',
      version: 'v1.0',
    });
  };

  const openEditModal = (item: ConfigItem) => {
    if (item.dataSource === '运营对账平台') return;
    setIsNewMode(false);
    setEditingItem({ ...item });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim() || !editingItem.code.trim()) return;
    const cat = categories.find((c) => c.id === editingItem.categoryId);
    onSaveConfigItem(
      {
        ...editingItem,
        categoryName: cat?.name || editingItem.categoryName,
        updatedAt: nowTimestamp(),
      },
      isNewMode
    );
    setEditingItem(null);
  };

  return (
    <div className="space-y-2">
      {/* Top Action & Radio Source Strip */}
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {roleDef.canManageConfigMeta && (
            <button
              type="button"
              onClick={openNewModal}
              className="epoint-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增配置项</span>
            </button>
          )}
          <span className="text-[#64748b]">
            来自「运营对账平台」的合同、分润及收款方数据严格只读展示，禁止编辑或提单修改
          </span>
        </div>

        <div className="flex items-center gap-3" role="radiogroup" aria-label="数据来源快速筛选">
          {[
            { label: '全部来源', value: '' },
            { label: '标证通管理端', value: '标证通管理端' },
            { label: '运营对账平台（只读）', value: '运营对账平台' },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="config-source-radio"
                checked={sourceFilter === opt.value}
                onChange={() => {
                  setSourceFilter(opt.value);
                  setPage(1);
                }}
                className="accent-[#2d8cf0]"
              />
              <span className={sourceFilter === opt.value ? 'text-[#2d8cf0] font-medium' : ''}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Collapsible Epoint Search Panel */}
      <EpointSearchBar
        onSearch={() => setPage(1)}
        onReset={() => {
          setKeyword('');
          setCatFilter('');
          setRiskFilter('');
          setSourceFilter('');
          setPage(1);
        }}
        primaryFields={
          <>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555]">配置名称/编码：</span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="输入配置名称、编码或模块搜索"
                className="w-56 h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="text-[#555555]">配置分类：</span>
              <select
                aria-label="配置分类筛选"
                value={catFilter}
                onChange={(e) => {
                  setCatFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部分类</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
        expandedFields={
          <>
            <label className="grid grid-cols-[110px_1fr] items-center gap-2">
              <span className="text-right text-[#555555]">风险等级：</span>
              <select
                aria-label="风险等级筛选"
                value={riskFilter}
                onChange={(e) => {
                  setRiskFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部风险等级</option>
                <option value="一级">一级</option>
                <option value="二级">二级</option>
                <option value="三级">三级</option>
              </select>
            </label>
            <label className="grid grid-cols-[110px_1fr] items-center gap-2">
              <span className="text-right text-[#555555]">数据来源：</span>
              <select
                aria-label="数据来源筛选"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              >
                <option value="">全部来源</option>
                <option value="标证通管理端">标证通管理端（可申请变更）</option>
                <option value="运营对账平台">运营对账平台（仅只读核验）</option>
              </select>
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
                <th>配置名称 / 编码</th>
                <th>配置分类</th>
                <th>风险等级</th>
                <th>数据来源</th>
                <th>当前生效值</th>
                <th>状态 / 版本</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((item, idx) => {
                const isExternalReadOnly = item.dataSource === '运营对账平台';
                return (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={selectedId === item.id ? 'epoint-row-highlight' : ''}
                  >
                    <td className="text-center font-mono-tabular text-[#64748b]">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td>
                      <div className="font-medium text-[#222222]">{item.name}</div>
                      <div className="text-[11px] font-mono-tabular text-[#64748b]">
                        {item.code} · {item.moduleName}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{item.categoryName}</td>
                    <td className="whitespace-nowrap">
                      <RiskTag level={item.riskLevel} />
                    </td>
                    <td className="whitespace-nowrap">
                      <DataSourceTag source={item.dataSource} />
                    </td>
                    <td className="max-w-xs text-[#222222]">
                      <div>{item.currentValue}</div>
                      <div className="text-[11px] text-[#64748b] truncate">{item.paramRule}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusTag status={item.status} />
                      <div className="text-[11px] font-mono-tabular text-[#64748b] mt-0.5">
                        {item.version}
                      </div>
                    </td>
                    <td
                      className="text-center whitespace-nowrap space-x-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(item)}
                        className="text-[#475569] hover:text-[#222222] hover:underline"
                      >
                        版本记录
                      </button>
                      {isExternalReadOnly ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#64748b]">
                          <Lock className="w-3 h-3" />
                          <span>外部只读</span>
                        </span>
                      ) : (
                        <>
                          {roleDef.canApply && item.status === '启用' && (
                            <button
                              type="button"
                              onClick={() => onRequestChangeForItem(item)}
                              className="text-[#2d8cf0] hover:underline"
                            >
                              申请变更
                            </button>
                          )}
                          {roleDef.canManageConfigMeta && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="text-[#222222] hover:underline"
                              >
                                编辑档案
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleConfigStatus(item.id)}
                                className="text-[#b45309] hover:underline"
                              >
                                {item.status === '启用' ? '停用' : '启用'}
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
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

      {/* Add/Edit Metadata Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNewMode ? '新增配置项' : '编辑配置项'}
        >
          <form
            onSubmit={handleSave}
            className="bg-white w-full max-w-lg border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs"
          >
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <h3 className="text-sm font-medium">
                {isNewMode ? '新增配置项档案' : `编辑配置项档案：${editingItem.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="关闭弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <label className="font-medium">配置名称 *</label>
                <input
                  required
                  type="text"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">配置编码 *</label>
                <input
                  required
                  type="text"
                  value={editingItem.code}
                  onChange={(e) => setEditingItem({ ...editingItem, code: e.target.value })}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">所属模块</label>
                <input
                  type="text"
                  value={editingItem.moduleName}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, moduleName: e.target.value })
                  }
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">配置分类</label>
                <select
                  value={editingItem.categoryId}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      categoryId: e.target.value as ConfigCategoryId,
                    })
                  }
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">风险等级</label>
                <select
                  value={editingItem.riskLevel}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, riskLevel: e.target.value as RiskLevel })
                  }
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  <option value="一级">一级</option>
                  <option value="二级">二级</option>
                  <option value="三级">三级</option>
                </select>
              </div>
              <div className="col-span-2 space-y-1">
                <label className="font-medium">
                  当前生效值（{isNewMode ? '初始默认值' : '档案注记，变更须走审批'}）
                </label>
                <input
                  type="text"
                  readOnly={!isNewMode}
                  value={editingItem.currentValue}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      currentValue: e.target.value,
                      defaultValue: e.target.value,
                    })
                  }
                  className={`w-full h-7 px-2 border rounded-[2px] ${
                    isNewMode
                      ? 'border-[#cfd8e3] bg-white'
                      : 'border-[#dce4ec] bg-[#f8fafd] text-[#64748b]'
                  }`}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="font-medium">配置参数说明</label>
                <textarea
                  rows={2}
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, description: e.target.value })
                  }
                  className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="epoint-btn-default"
              >
                取消
              </button>
              <button
                type="submit"
                className="epoint-btn-primary"
              >
                保存档案
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Version History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="配置项版本历史"
        >
          <div className="bg-white w-full max-w-xl border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-sm">
                <History className="w-4 h-4" />
                <span>版本档案：{historyTarget.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                aria-label="关闭版本记录"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto space-y-2">
              {versions.filter((v) => v.configId === historyTarget.id).length === 0 ? (
                <div className="py-6 text-center text-[#64748b]">
                  当前版本 {historyTarget.version} 为初始配置版本，暂无变更历史记录
                </div>
              ) : (
                versions
                  .filter((v) => v.configId === historyTarget.id)
                  .map((v) => (
                    <div key={v.id} className="p-3 border border-[#dce4ec] bg-[#f8fafd]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular font-semibold text-[#2d8cf0]">
                          {v.version} · {v.projectName}
                        </span>
                        <span className="font-mono-tabular text-[#64748b]">{v.publishedAt}</span>
                      </div>
                      <div className="mt-1">
                        变更：<span className="text-[#64748b]">{v.beforeValue}</span> →{' '}
                        <strong className="text-[#222222]">{v.afterValue}</strong>
                      </div>
                      <div className="mt-1 text-[#475569]">
                        原因：{v.changeReason}（发布人：{v.publisher} · 申请单：{v.requestId}）
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ConfigCategoriesView({
  categories,
  roleDef,
  onSaveCategory,
  onToggleCategory,
}: {
  categories: ConfigCategory[];
  roleDef: RoleDefinition;
  onSaveCategory: (cat: ConfigCategory) => void;
  onToggleCategory: (id: ConfigCategoryId) => void;
}) {
  const [editing, setEditing] = useState<ConfigCategory | null>(null);

  return (
    <div className="space-y-2">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <FolderTree className="w-4 h-4 text-[#2d8cf0]" />
          <span className="font-semibold text-[#222222]">配置分类管理</span>
          <span className="text-[#64748b]">
            维护客户端业务影响类、财务及结算关联类、管理端内部管理类、系统级高风险类四大分类规则
          </span>
        </div>
      </div>

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <table className="epoint-table">
          <thead>
            <tr>
              <th className="w-11 text-center">序</th>
              <th>分类名称 / 编码</th>
              <th>默认风险等级</th>
              <th>是否必须审批</th>
              <th>业务说明</th>
              <th>状态</th>
              <th className="text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat, idx) => (
              <tr key={cat.id}>
                <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                <td>
                  <div className="font-semibold text-[#222222] flex items-center gap-1.5">
                    <FolderTree className="w-3.5 h-3.5 text-[#2d8cf0]" />
                    <span>{cat.name}</span>
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#64748b] mt-0.5">
                    {cat.code}
                  </div>
                </td>
                <td className="whitespace-nowrap">
                  <RiskTag level={cat.defaultRiskLevel} />
                </td>
                <td className="whitespace-nowrap">
                  <span className="font-medium text-[#15803d]">
                    {cat.mustApprove ? '强制审批（不可免审）' : '可选'}
                  </span>
                </td>
                <td className="text-[#334155] max-w-md">{cat.description}</td>
                <td className="whitespace-nowrap">
                  <StatusTag status={cat.status} />
                </td>
                <td className="text-center whitespace-nowrap space-x-2">
                  {roleDef.canManageConfigMeta && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...cat })}
                        className="text-[#2d8cf0] hover:underline"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCategory(cat.id)}
                        className="text-[#b45309] hover:underline"
                      >
                        {cat.status === '启用' ? '停用' : '启用'}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="编辑配置分类"
        >
          <div className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <h3 className="font-medium text-sm">编辑配置分类：{editing.name}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="关闭弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <label className="font-medium">分类名称</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">默认风险等级</label>
                <select
                  value={editing.defaultRiskLevel}
                  onChange={(e) =>
                    setEditing({ ...editing, defaultRiskLevel: e.target.value as RiskLevel })
                  }
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  <option value="一级">一级</option>
                  <option value="二级">二级</option>
                  <option value="三级">三级</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">业务规则说明</label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="epoint-btn-default"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveCategory(editing);
                  setEditing(null);
                }}
                className="epoint-btn-primary"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ApprovalLevelsView({
  levelRules,
  roleDef,
  onSaveLevelRule,
}: {
  levelRules: ApprovalLevelRule[];
  roleDef: RoleDefinition;
  onSaveLevelRule: (rule: ApprovalLevelRule) => void;
}) {
  const [editing, setEditing] = useState<ApprovalLevelRule | null>(null);

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex items-center gap-2 text-xs">
        <Sliders className="w-4 h-4 text-[#2d8cf0]" />
        <span className="font-semibold text-[#222222]">审批等级管理</span>
        <span className="text-[#64748b]">
          核心审批原则：所有配置必须经对应风险等级审批链路通过；一次包含多个配置项时自动按最高风险等级走审批
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {levelRules.map((rule) => (
          <div
            key={rule.level}
            className="bg-white border border-[#dce4ec] p-4 text-xs flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#2d8cf0]">
                <RiskTag level={rule.level} />
                <StatusTag status={rule.status} />
              </div>
              <div className="text-sm font-bold text-[#222222] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#2d8cf0]" />
                <span>
                  {rule.level}审批 · {rule.approverRoleName}
                </span>
              </div>
              <div className="text-[#475569]">
                <span className="font-medium text-[#222222]">审批人范围：</span>
                {rule.approverScope}
              </div>
              <div className="text-[#475569]">
                <span className="font-medium text-[#222222]">适用配置分类：</span>
                {rule.applicableCategories.join('、')}
              </div>
              <p className="p-2.5 bg-[#f8fafd] border border-[#dce4ec] text-[#334155] leading-relaxed">
                {rule.ruleDescription}
              </p>
            </div>
            {roleDef.canManageConfigMeta && (
              <div className="pt-2 border-t border-[#e6ecf2] flex justify-end">
                <button
                  type="button"
                  onClick={() => setEditing({ ...rule })}
                  className="epoint-btn-default"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#2d8cf0]" />
                  <span>调整等级规则</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="编辑审批等级规则"
        >
          <div className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between">
              <h3 className="font-medium text-sm">
                配置{editing.level}审批规则（{editing.approverRoleName}）
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="关闭弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <label className="font-medium">审批人范围说明</label>
                <input
                  type="text"
                  value={editing.approverScope}
                  onChange={(e) => setEditing({ ...editing, approverScope: e.target.value })}
                  className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">流转规则说明</label>
                <textarea
                  rows={3}
                  value={editing.ruleDescription}
                  onChange={(e) =>
                    setEditing({ ...editing, ruleDescription: e.target.value })
                  }
                  className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="epoint-btn-default"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveLevelRule(editing);
                  setEditing(null);
                }}
                className="epoint-btn-primary"
              >
                保存规则
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================
// 工作流配置 (workflow-config)
// =========================================================
export function WorkflowConfigView({
  workflowTemplates,
  categories,
  roleDef,
  onSaveTemplate,
  onToggleTemplateStatus,
}: {
  workflowTemplates: WorkflowTemplate[];
  categories: ConfigCategory[];
  roleDef: RoleDefinition;
  onSaveTemplate: (tpl: WorkflowTemplate, isNew: boolean) => void;
  onToggleTemplateStatus: (tplId: string) => void;
}) {
  const [editing, setEditing] = useState<WorkflowTemplate | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [scenarioInput, setScenarioInput] = useState('');

  const openNewModal = () => {
    setIsNew(true);
    const initial: WorkflowTemplate = {
      id: `WF-TPL-${Date.now().toString().slice(-4)}`,
      name: '',
      description: '',
      applicableCategories: ['cat-client'],
      applicableScenarios: ['常规配置调整'],
      commercialReview: {
        enabled: false,
        mandatoryForPricing: true,
        assignees: ['周婷'],
        roleKeys: ['business_reviewer'],
      },
      gmApproval: {
        enabled: false,
        levelType: '分公司GM',
        assignees: ['周明远'],
        roleKeys: ['gm'],
      },
      buApproval: {
        enabled: true,
        fixedMandatory: true,
        assignees: ['郑浩然'],
        roleKeys: ['bu_head'],
      },
      approvalOrder: [
        'OA需求登记',
        '配置申请',
        '开发配置自测',
        '项目经理审核验证',
        'BU总审核（固定必经）',
        '正式发布',
        '发布结果通知',
      ],
      rejectRule: '退回开发重新配置自测',
      releaseRoleKeys: ['developer', 'admin'],
      releaseAssignees: ['张敏'],
      status: '启用',
      updatedAt: nowTimestamp(),
    };
    setScenarioInput(initial.applicableScenarios.join('、'));
    setEditing(initial);
  };

  const openEditModal = (tpl: WorkflowTemplate) => {
    setIsNew(false);
    setScenarioInput(tpl.applicableScenarios.join('、'));
    setEditing({
      ...tpl,
      commercialReview: { ...tpl.commercialReview },
      gmApproval: { ...tpl.gmApproval },
      buApproval: {
        enabled: true,
        fixedMandatory: true,
        assignees: tpl.buApproval?.assignees?.length ? [...tpl.buApproval.assignees] : ['郑浩然'],
        roleKeys: ['bu_head'],
      },
      applicableCategories: [...tpl.applicableCategories],
      applicableScenarios: [...tpl.applicableScenarios],
      approvalOrder: [...tpl.approvalOrder],
      releaseRoleKeys: [...tpl.releaseRoleKeys],
      releaseAssignees: [...tpl.releaseAssignees],
    });
  };

  const rebuildOrder = (tpl: WorkflowTemplate): string[] => {
    const order = [
      'OA需求登记',
      '配置申请',
      '开发配置自测',
      '项目经理审核验证',
    ];
    if (tpl.commercialReview.enabled) order.push('商务审核');
    if (tpl.gmApproval.enabled) order.push('GM审核（分公司GM）');
    order.push('BU总审核（固定必经）', '正式发布', '发布结果通知');
    return order;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const scenarios = scenarioInput
      .split(/[、,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const finalized: WorkflowTemplate = {
      ...editing,
      applicableScenarios: scenarios.length > 0 ? scenarios : ['通用配置变更'],
      approvalOrder: rebuildOrder(editing),
      updatedAt: nowTimestamp(),
    };
    onSaveTemplate(finalized, isNew);
    setEditing(null);
  };

  const toggleCategory = (catId: ConfigCategoryId) => {
    if (!editing) return;
    const exists = editing.applicableCategories.includes(catId);
    const next = exists
      ? editing.applicableCategories.filter((c) => c !== catId)
      : [...editing.applicableCategories, catId];
    setEditing({ ...editing, applicableCategories: next.length > 0 ? next : [catId] });
  };

  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#dce4ec] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#2d8cf0]" aria-hidden="true" />
          <span className="font-semibold text-[#222222]">工作流配置中心</span>
          <span className="text-[#64748b]">
            按类别与场景配置「商务审核 / 分公司GM审核（条件触发）」；<strong>BU总审核为全局固定必经节点，不可关闭或跳过</strong>
          </span>
        </div>
        {roleDef.canManageConfigMeta && (
          <button type="button" onClick={openNewModal} className="epoint-btn-primary">
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>新增工作流</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-[#dce4ec] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-10 text-center">序</th>
                <th>流程名称 / 编号</th>
                <th>适用业务场景</th>
                <th>商务审核（条件）</th>
                <th>GM审核（条件）</th>
                <th>BU总审核（必经）</th>
                <th>审批流转顺序</th>
                <th>驳回规则</th>
                <th>授权发布角色</th>
                <th>状态</th>
                <th className="text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {workflowTemplates.map((tpl, idx) => (
                <tr key={tpl.id}>
                  <td className="text-center font-mono-tabular text-[#64748b]">{idx + 1}</td>
                  <td>
                    <div className="font-semibold text-[#222222]">{tpl.name}</div>
                    <div className="text-[11px] font-mono-tabular text-[#64748b]">{tpl.id}</div>
                  </td>
                  <td>
                    <div className="text-[#334155]">{tpl.applicableScenarios.join('、')}</div>
                    <div className="text-[11px] text-[#64748b] mt-0.5">
                      类别：
                      {tpl.applicableCategories
                        .map((id) => categories.find((c) => c.id === id)?.name || id)
                        .join('、')}
                    </div>
                  </td>
                  <td>
                    {tpl.commercialReview.enabled ? (
                      <span className="text-[#b45309] font-medium">
                        启用（{tpl.commercialReview.assignees.join('、') || '商务审核'}）
                      </span>
                    ) : tpl.commercialReview.mandatoryForPricing ? (
                      <span className="text-[#2d8cf0]">常规跳过 · 涉价格必审</span>
                    ) : (
                      <span className="text-[#64748b]">跳过</span>
                    )}
                  </td>
                  <td>
                    {tpl.gmApproval.enabled ? (
                      <span className="text-[#1d4ed8] font-medium">
                        分公司GM（{tpl.gmApproval.assignees.join('、')}）
                      </span>
                    ) : (
                      <span className="text-[#64748b]">跳过</span>
                    )}
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] font-medium text-[11px] whitespace-nowrap">
                      固定必经 · 不可关闭
                    </span>
                  </td>
                  <td>
                    <div className="text-[11px] text-[#334155] max-w-[260px] leading-relaxed">
                      {tpl.approvalOrder.join(' → ')}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">{tpl.rejectRule}</td>
                  <td className="whitespace-nowrap text-[#115599]">
                    {tpl.releaseAssignees.join('、')}（配置开发）
                  </td>
                  <td>
                    <StatusTag status={tpl.status} />
                  </td>
                  <td className="text-center whitespace-nowrap space-x-2">
                    {roleDef.canManageConfigMeta ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(tpl)}
                          className="text-[#2d8cf0] hover:underline"
                        >
                          编辑流程
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleTemplateStatus(tpl.id)}
                          className="text-[#b45309] hover:underline"
                        >
                          {tpl.status === '启用' ? '停用' : '启用'}
                        </button>
                      </>
                    ) : (
                      <span className="text-[#94a3b8]">只读</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="配置工作流规则"
        >
          <form
            onSubmit={handleSave}
            className="bg-white w-full max-w-2xl max-h-[88vh] border border-[#b8c7d9] rounded-[2px] shadow-2xl flex flex-col overflow-hidden text-xs"
          >
            <div className="px-4 py-2.5 bg-[#0b7ad1] text-white flex items-center justify-between shrink-0">
              <h3 className="font-medium text-sm">
                {isNew ? '新增配置审批工作流' : `编辑工作流：${editing.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="关闭弹窗"
                className="text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">流程名称 *</label>
                  <input
                    required
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="例如：常规页面展示调整流"
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">适用业务场景（顿号分隔）</label>
                  <input
                    type="text"
                    value={scenarioInput}
                    onChange={(e) => setScenarioInput(e.target.value)}
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-medium">适用配置类别</label>
                <div className="flex flex-wrap gap-3 p-2 border border-[#e2e8f0] bg-[#f8fafd]">
                  {categories.map((cat) => (
                    <label key={cat.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.applicableCategories.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                        className="accent-[#2d8cf0]"
                      />
                      <span>{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 border border-[#dce4ec] bg-[#f8fafd] space-y-2">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-[#b45309] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.commercialReview.enabled}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          commercialReview: {
                            ...editing.commercialReview,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="accent-[#2d8cf0]"
                    />
                    <span>开启商务审核</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.commercialReview.mandatoryForPricing}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          commercialReview: {
                            ...editing.commercialReview,
                            mandatoryForPricing: e.target.checked,
                          },
                        })
                      }
                      className="accent-[#2d8cf0]"
                    />
                    <span>涉价格/商务项强制必审</span>
                  </label>
                </div>

                <div className="p-3 border border-[#dce4ec] bg-[#f8fafd] space-y-2">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-[#1d4ed8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.gmApproval.enabled}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          gmApproval: {
                            ...editing.gmApproval,
                            enabled: e.target.checked,
                            levelType: '分公司GM',
                            roleKeys: ['gm'],
                            assignees: ['周明远'],
                          },
                        })
                      }
                      className="accent-[#2d8cf0]"
                    />
                    <span>开启GM审核（分公司GM）</span>
                  </label>
                  <div className="text-[11px] text-[#475569]">
                    启用后顺序固定为：GM审核 → BU总审核
                  </div>
                </div>
              </div>

              {/* V1.1 Locked BU总审核 */}
              <div className="p-3 border border-[#fecaca] bg-[#fef2f2] flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-semibold text-[#b91c1c] cursor-not-allowed">
                  <input
                    type="checkbox"
                    checked
                    disabled
                    className="accent-[#b91c1c]"
                  />
                  <span>BU总审核（固定必经 · 不可关闭）</span>
                </label>
                <span className="text-[11px] text-[#991b1b]">
                  审批人：郑浩然（BU总） · 任何配置类别与工作流均不允许跳过或由GM替代
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">驳回规则</label>
                  <select
                    value={editing.rejectRule}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        rejectRule: e.target.value as WorkflowTemplate['rejectRule'],
                      })
                    }
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                  >
                    <option value="退回开发重新配置自测">退回开发重新配置自测</option>
                    <option value="退回申请人修改">退回申请人修改</option>
                    <option value="按节点逐级退回">按节点逐级退回</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium">发布权限（仅授权配置开发人员）</label>
                  <input
                    type="text"
                    value={editing.releaseAssignees.join('、')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        releaseAssignees: e.target.value
                          .split(/[、,，]/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px]"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-[#eff6ff] border border-[#bfdbfe] text-[#1e3a8a]">
                <strong>实时流转路径预览：</strong>
                {rebuildOrder(editing).join(' → ')} → 已发布/已生效
              </div>
            </div>

            <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8fafc] flex justify-end gap-2 shrink-0">
              <button type="button" onClick={() => setEditing(null)} className="epoint-btn-default">
                取消
              </button>
              <button type="submit" className="epoint-btn-primary">
                保存工作流配置
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}



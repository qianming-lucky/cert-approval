import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ConfigItem,
  PlatformCatalogItem,
  PlatformLaunchDetail,
} from '../../types/prototype';
import { EpointSectionHeader } from '../common/SharedUI';

/**
 * 统一申请模板 — 「多平台批量配置」变更明细区块（用于步骤2动态切换）
 */
export function BatchDetailsSection({
  platforms,
  configItems,
  selectedConfigId,
  onChangeConfigId,
  selectedPlatformIds,
  onChangePlatformIds,
  unifiedTargetValue,
  onChangeUnifiedTargetValue,
  perPlatformOverrides,
  onChangePerPlatformOverrides,
}: {
  platforms: PlatformCatalogItem[];
  configItems: ConfigItem[];
  selectedConfigId: string;
  onChangeConfigId: (id: string) => void;
  selectedPlatformIds: string[];
  onChangePlatformIds: (ids: string[]) => void;
  unifiedTargetValue: string;
  onChangeUnifiedTargetValue: (v: string) => void;
  perPlatformOverrides: Record<string, string>;
  onChangePerPlatformOverrides: (next: Record<string, string>) => void;
}) {
  const [platKeyword, setPlatKeyword] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const configurableItems = useMemo(
    () => configItems.filter((c) => c.status === '启用' && c.dataSource === '标证通管理端'),
    [configItems]
  );
  const selectedConfig = configurableItems.find((c) => c.id === selectedConfigId);

  const provinces = useMemo(
    () => Array.from(new Set(platforms.map((p) => p.province))),
    [platforms]
  );

  const filteredPlatforms = useMemo(() => {
    const q = platKeyword.trim().toLowerCase();
    return platforms.filter((p) => {
      if (provinceFilter && p.province !== provinceFilter) return false;
      if (q) {
        const hit =
          p.platformName.toLowerCase().includes(q) ||
          p.projectName.toLowerCase().includes(q) ||
          p.caName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [platforms, platKeyword, provinceFilter]);

  const selectedPlatforms = useMemo(
    () => platforms.filter((p) => selectedPlatformIds.includes(p.id)),
    [platforms, selectedPlatformIds]
  );

  const togglePlatform = (id: string) => {
    onChangePlatformIds(
      selectedPlatformIds.includes(id)
        ? selectedPlatformIds.filter((x) => x !== id)
        : [...selectedPlatformIds, id]
    );
  };

  const selectAllFiltered = () => {
    const ids = filteredPlatforms.map((p) => p.id);
    onChangePlatformIds(Array.from(new Set([...selectedPlatformIds, ...ids])));
  };

  const handleConfirmImport = () => {
    const tokens = importText
      .split(/[\n,，;；]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const matchedIds = platforms
      .filter((p) =>
        tokens.some((tok) => p.platformName.includes(tok) || p.projectName.includes(tok))
      )
      .map((p) => p.id);
    if (matchedIds.length === 0) {
      setImportError('未匹配到平台名称，请检查输入关键词（如：盐城、淮安、宿迁）');
      return;
    }
    onChangePlatformIds(Array.from(new Set([...selectedPlatformIds, ...matchedIds])));
    setShowImportModal(false);
    setImportText('');
    setImportError('');
  };

  return (
    <div className="space-y-4">
      {/* 配置项选择 */}
      <div className="p-3 bg-[#f8fafd] border border-[#dce4ec] grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <label className="space-y-1 md:col-span-2">
          <span className="font-medium text-[#222222]">
            批量变更配置项 <span className="text-[#e04844]">*</span>
          </span>
          <select
            value={selectedConfigId}
            onChange={(e) => {
              const nextId = e.target.value;
              onChangeConfigId(nextId);
              const cfg = configurableItems.find((c) => c.id === nextId);
              if (cfg) {
                const candidate =
                  cfg.options?.find((o) => o !== cfg.currentValue) || cfg.currentValue;
                onChangeUnifiedTargetValue(candidate || '');
                onChangePerPlatformOverrides({});
              }
            }}
            className="w-full h-8 px-2.5 border border-[#cfd8e3] rounded-[2px] bg-white"
          >
            {configurableItems.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}（{c.riskLevel} · 当前：{c.currentValue}）
              </option>
            ))}
          </select>
        </label>
        <div className="text-[11px] text-[#475569] leading-relaxed">
          整单统一审批，BU总审核通过后在「正式发布」节点<strong>逐平台独立记录发布结果</strong>（单个失败不影响已成功平台）。
        </div>
      </div>

      {/* 平台选择区 */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <EpointSectionHeader
            index="A"
            title={`选择目标平台（已选 ${selectedPlatforms.length} / ${platforms.length} 个平台）`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2 top-1.5" />
              <input
                type="text"
                value={platKeyword}
                onChange={(e) => setPlatKeyword(e.target.value)}
                placeholder="搜索平台 / 项目 / CA"
                className="h-7 pl-7 pr-2 w-44 border border-[#cfd8e3] rounded-[2px]"
              />
            </div>
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              className="h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
            >
              <option value="">全部地区</option>
              {provinces.map((pv) => (
                <option key={pv} value={pv}>
                  {pv}
                </option>
              ))}
            </select>
            <button type="button" onClick={selectAllFiltered} className="epoint-btn-default">
              <CheckSquare className="w-3.5 h-3.5" />
              全选当前
            </button>
            <button
              type="button"
              onClick={() => onChangePlatformIds([])}
              className="epoint-btn-default"
            >
              清空
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="epoint-btn-default border-[#2d8cf0] text-[#115599]"
            >
              <Upload className="w-3.5 h-3.5" />
              批量导入
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
          {filteredPlatforms.map((p) => {
            const checked = selectedPlatformIds.includes(p.id);
            return (
              <label
                key={p.id}
                className={`border rounded-[2px] p-2.5 flex items-start gap-2 cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#eff6ff] border-[#2d8cf0]'
                    : 'bg-[#fcfdff] border-[#dce4ec] hover:border-[#93c5fd]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePlatform(p.id)}
                  className="mt-0.5 accent-[#2d8cf0]"
                />
                <div className="min-w-0">
                  <div className="font-medium text-[#222222] truncate">{p.platformName}</div>
                  <div className="text-[11px] text-[#64748b] truncate">
                    {p.province} · {p.caName}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* 多平台目标值明细表 */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <EpointSectionHeader index="B" title="多平台配置明细表（支持统一设值 + 单平台独立微调）" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#475569]">统一目标值：</span>
            <input
              type="text"
              value={unifiedTargetValue}
              onChange={(e) => onChangeUnifiedTargetValue(e.target.value)}
              className="h-7 px-2 w-60 border border-[#cfd8e3] rounded-[2px]"
            />
            <button
              type="button"
              onClick={() => onChangePerPlatformOverrides({})}
              className="epoint-btn-default border-[#2d8cf0] text-[#115599]"
            >
              一键应用至全部已选平台
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#dce4ec]">
          <table className="epoint-table">
            <thead>
              <tr>
                <th className="w-10 text-center">序</th>
                <th>平台名称</th>
                <th>CA机构</th>
                <th>配置项</th>
                <th>原配置值</th>
                <th>目标配置值（可单独调整）</th>
                <th className="w-16 text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {selectedPlatforms.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#64748b]">
                    请在上方勾选至少一个目标平台
                  </td>
                </tr>
              ) : (
                selectedPlatforms.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="text-center font-mono-tabular">{idx + 1}</td>
                    <td className="font-medium text-[#222222]">{p.platformName}</td>
                    <td>{p.caName}</td>
                    <td>{selectedConfig?.name || '-'}</td>
                    <td className="text-[#64748b]">{selectedConfig?.currentValue || '默认'}</td>
                    <td>
                      <input
                        type="text"
                        value={perPlatformOverrides[p.id] ?? unifiedTargetValue}
                        onChange={(e) =>
                          onChangePerPlatformOverrides({
                            ...perPlatformOverrides,
                            [p.id]: e.target.value,
                          })
                        }
                        className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] text-[#115599]"
                      />
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => togglePlatform(p.id)}
                        className="text-[#c93632] hover:underline"
                      >
                        移除
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showImportModal && (
        <div className="fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md border border-[#b8c7d9] rounded-[2px] shadow-2xl overflow-hidden">
            <div className="px-4 py-2.5 bg-[#2d8cf0] text-white flex items-center justify-between">
              <span className="font-medium">批量导入目标平台</span>
              <button
                type="button"
                aria-label="关闭导入弹窗"
                onClick={() => setShowImportModal(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[#64748b]">
                请输入平台名称或地市关键字（支持换行、逗号或分号分隔）：
              </p>
              {importError && (
                <div className="px-2.5 py-1.5 bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-[11px]">
                  {importError}
                </div>
              )}
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError('');
                }}
                placeholder={'盐城\n淮安\n宿迁\n连云港'}
                className="w-full p-2 border border-[#cfd8e3] rounded-[2px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="epoint-btn-default"
                >
                  取消
                </button>
                <button type="button" onClick={handleConfirmImport} className="epoint-btn-primary">
                  识别并勾选
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 统一申请模板 — 「平台上线申请」变更明细区块（用于步骤2动态切换）
 */
export function PlatformLaunchDetailsSection({
  platformsDraft,
  onChangePlatformsDraft,
}: {
  platformsDraft: PlatformLaunchDetail[];
  onChangePlatformsDraft: (next: PlatformLaunchDetail[]) => void;
}) {
  const updateRow = (idx: number, patch: Partial<PlatformLaunchDetail>) => {
    onChangePlatformsDraft(
      platformsDraft.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const addPlatformRow = () => {
    const base = platformsDraft[0];
    onChangePlatformsDraft([
      ...platformsDraft,
      {
        ...base,
        id: `PLD-${Date.now().toString().slice(-4)}-${platformsDraft.length}`,
        platformName: '',
        projectName: '',
        accessUrl: '',
      },
    ]);
  };

  const removeRow = (idx: number) => {
    if (platformsDraft.length <= 1) return;
    onChangePlatformsDraft(platformsDraft.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#eff6ff] border border-[#bfdbfe] text-[#1e3a8a]">
        <span>
          <strong>平台首次上线规则：</strong>
          项目经理审核（基础信息与业务能力）+ 商务审核（公开售价与标讯套餐）<strong>均为必经节点</strong>，BU总审核通过并正式发布成功后才同步客服速查表。
        </span>
        <button
          type="button"
          onClick={addPlatformRow}
          className="epoint-btn-default border-[#2d8cf0] text-[#115599]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>追加上线平台（多平台上线）</span>
        </button>
      </div>

      {platformsDraft.map((p, idx) => (
        <div key={p.id} className="border border-[#dce4ec] bg-[#fcfdff] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <EpointSectionHeader
              index={`0${idx + 1}`}
              title={`上线平台：${p.platformName || '未命名平台'}`}
            />
            {platformsDraft.length > 1 && (
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="text-[#c93632] inline-flex items-center gap-1 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" /> 移除该平台
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-[#475569]">
                平台名称 <span className="text-[#e04844]">*</span>
              </span>
              <input
                value={p.platformName}
                onChange={(e) => updateRow(idx, { platformName: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">
                关联项目 <span className="text-[#e04844]">*</span>
              </span>
              <input
                value={p.projectName}
                onChange={(e) => updateRow(idx, { projectName: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">所属地区 / 平台类型</span>
              <div className="flex gap-2">
                <input
                  value={p.province}
                  onChange={(e) => updateRow(idx, { province: e.target.value })}
                  className="w-24 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                />
                <select
                  value={p.platformType}
                  onChange={(e) => updateRow(idx, { platformType: e.target.value })}
                  className="flex-1 h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
                >
                  <option>公共资源交易平台</option>
                  <option>政府采购平台</option>
                  <option>建设工程平台</option>
                </select>
              </div>
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">平台访问地址</span>
              <input
                value={p.accessUrl}
                onChange={(e) => updateRow(idx, { accessUrl: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">CA机构</span>
              <input
                value={p.caName}
                onChange={(e) => updateRow(idx, { caName: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[#475569]">业务能力（项目组确认）</span>
              <div className="flex flex-wrap items-center gap-3 h-7">
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={p.supportsBzt}
                    onChange={(e) => updateRow(idx, { supportsBzt: e.target.checked })}
                    className="accent-[#2d8cf0]"
                  />
                  标证通
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={p.supportsCert}
                    onChange={(e) => updateRow(idx, { supportsCert: e.target.checked })}
                    className="accent-[#2d8cf0]"
                  />
                  证书
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={p.supportsCloudCert}
                    onChange={(e) => updateRow(idx, { supportsCloudCert: e.target.checked })}
                    className="accent-[#2d8cf0]"
                  />
                  云证书
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={p.supportsTender}
                    onChange={(e) => updateRow(idx, { supportsTender: e.target.checked })}
                    className="accent-[#2d8cf0]"
                  />
                  标讯
                </label>
              </div>
            </div>
            <label className="space-y-1 md:col-span-3">
              <span className="text-[#475569]">业务能力说明</span>
              <input
                value={p.capabilityDesc}
                onChange={(e) => updateRow(idx, { capabilityDesc: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#115599] font-medium">CA公开售价（商务审核）</span>
              <input
                value={p.caPublicPrice}
                onChange={(e) => updateRow(idx, { caPublicPrice: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#115599] font-medium">标讯套餐（商务审核）</span>
              <input
                value={p.tenderPackage}
                onChange={(e) => updateRow(idx, { tenderPackage: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#115599] font-medium">收费模式（商务审核）</span>
              <input
                value={p.billingMode}
                onChange={(e) => updateRow(idx, { billingMode: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">客服电话</span>
              <input
                value={p.supportPhone}
                onChange={(e) => updateRow(idx, { supportPhone: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">CA审核电话</span>
              <input
                value={p.caReviewPhone}
                onChange={(e) => updateRow(idx, { caReviewPhone: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">开票电话</span>
              <input
                value={p.invoicePhone}
                onChange={(e) => updateRow(idx, { invoicePhone: e.target.value })}
                className="w-full h-7 px-2 border border-[#cfd8e3] rounded-[2px] bg-white font-mono-tabular"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-[#475569]">办理须知</span>
              <textarea
                rows={2}
                value={p.handlingGuide}
                onChange={(e) => updateRow(idx, { handlingGuide: e.target.value })}
                className="w-full p-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#475569]">标准客服话术</span>
              <textarea
                rows={2}
                value={p.standardReply}
                onChange={(e) => updateRow(idx, { standardReply: e.target.value })}
                className="w-full p-2 border border-[#cfd8e3] rounded-[2px] bg-white"
              />
            </label>
          </div>
        </div>
      ))}
    </div>
  );
}

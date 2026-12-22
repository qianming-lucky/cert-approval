import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  Lock,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import type { SupportQuickLookupItem } from '../../types/prototype';
import { filterSupportQuickLookups } from '../../utils/workflowEngine';
import {
  EpointSearchBar,
  EpointSectionHeader,
  PaginationBar,
  StatusTag,
} from '../common/SharedUI';

/**
 * 客服速查表（严格只读，仅展示已正式发布公开配置，绝无知识库维护/编辑/审核，绝无合同/分润/成本/内部联系人）
 */
export function SupportLookupView({
  lookups,
}: {
  lookups: SupportQuickLookupItem[];
}) {
  const [keywordInput, setKeywordInput] = useState('');
  const [provinceInput, setProvinceInput] = useState('');
  const [caInput, setCaInput] = useState('');
  const [onlyBztInput, setOnlyBztInput] = useState(false);

  const [appliedFilter, setAppliedFilter] = useState({
    keyword: '',
    province: '',
    caName: '',
    onlySupportsBzt: false,
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedItem, setSelectedItem] = useState<SupportQuickLookupItem | null>(
    () => lookups.find((l) => l.isPubliclyPublished) || null
  );
  const [copiedId, setCopiedId] = useState('');

  const provinces = useMemo(
    () =>
      Array.from(
        new Set(lookups.filter((l) => l.isPubliclyPublished).map((l) => l.province))
      ),
    [lookups]
  );

  const caOptions = useMemo(
    () => ['江苏CA', '国信CA', '天威诚信CA', 'CFCA'],
    []
  );

  const filtered = useMemo(() => {
    const base = filterSupportQuickLookups({
      items: lookups,
      keyword: appliedFilter.keyword,
      province: appliedFilter.province,
      caName: appliedFilter.caName,
    });
    return appliedFilter.onlySupportsBzt ? base.filter((i) => i.supportsBzt) : base;
  }, [lookups, appliedFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const handleCopy = (item: SupportQuickLookupItem) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.standardReply).catch(() => {});
    }
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  return (
    <div className="space-y-3">
      {/* 只读安全边界提示 */}
      <div className="bg-[#eff6ff] border border-[#bfdbfe] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1e3a8a]">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#2d8cf0] shrink-0" aria-hidden="true" />
          <span>
            <strong>客服速查表（只读视图）</strong>
            ：仅自动同步展示<strong>已正式发布生效</strong>的公开配置及授权公开信息；未发布变更、内部合同条款、分润比例、结算账户及内部联系人已自动脱敏屏蔽。
          </span>
        </div>
        <span className="px-2 py-0.5 bg-white border border-[#93c5fd] text-[#115599] font-medium rounded-[2px]">
          公开已发布项目：{filtered.length} 个
        </span>
      </div>

      {/* 顶部检索区 */}
      <EpointSearchBar
        onSearch={() => {
          setAppliedFilter({
            keyword: keywordInput,
            province: provinceInput,
            caName: caInput,
            onlySupportsBzt: onlyBztInput,
          });
          setPage(1);
        }}
        onReset={() => {
          setKeywordInput('');
          setProvinceInput('');
          setCaInput('');
          setOnlyBztInput(false);
          setAppliedFilter({
            keyword: '',
            province: '',
            caName: '',
            onlySupportsBzt: false,
          });
          setPage(1);
        }}
        primaryFields={
          <>
            <label className="flex items-center gap-2">
              <span className="text-[#475569] shrink-0">关键字：</span>
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setAppliedFilter({
                      keyword: keywordInput,
                      province: provinceInput,
                      caName: caInput,
                      onlySupportsBzt: onlyBztInput,
                    });
                    setPage(1);
                  }
                }}
                placeholder="项目名称 / 平台 / 证书价格 / 问答关键字"
                className="w-60 h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-[#475569] shrink-0">省份：</span>
              <select
                value={provinceInput}
                onChange={(e) => setProvinceInput(e.target.value)}
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部省份</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-[#475569] shrink-0">CA机构：</span>
              <select
                value={caInput}
                onChange={(e) => setCaInput(e.target.value)}
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部CA</option>
                {caOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyBztInput}
                onChange={(e) => setOnlyBztInput(e.target.checked)}
                className="accent-[#2d8cf0]"
              />
              <span className="text-[#333333]">仅看支持标证通</span>
            </label>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* 左侧：速查表主列表 */}
        <div className="xl:col-span-7 bg-white border border-[#dce4ec]">
          <div className="px-3.5 py-2 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#115599] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#2d8cf0]" aria-hidden="true" />
              项目公开配置速查列表
            </span>
            <span className="text-[#64748b]">点击行查看右侧完整公开指引与标准回复</span>
          </div>
          <div className="overflow-x-auto">
            <table className="epoint-table">
              <thead>
                <tr>
                  <th className="w-16">省份</th>
                  <th>项目 / 平台名称</th>
                  <th>支持标证通</th>
                  <th>支持证书类型</th>
                  <th>CA机构</th>
                  <th>生效版本</th>
                  <th className="w-24 text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748b]">
                      暂无匹配的已发布公开配置记录
                    </td>
                  </tr>
                ) : (
                  paged.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className={`cursor-pointer ${
                          isSelected ? 'epoint-row-highlight' : ''
                        }`}
                      >
                        <td>{item.province}</td>
                        <td>
                          <div className="font-medium text-[#222222]">{item.projectName}</div>
                          <div className="text-[11px] text-[#64748b] truncate max-w-[210px]">
                            {item.platformName}
                          </div>
                        </td>
                        <td>
                          <StatusTag status={item.supportsBzt ? '已上线' : '未上线'} />
                        </td>
                        <td>{item.supportedCertTypes.join('、')}</td>
                        <td>{item.caName}</td>
                        <td className="font-mono-tabular text-[#115599]">
                          {item.publishedVersion}
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedItem(item);
                            }}
                            className="inline-flex items-center gap-1 text-[#2d8cf0] hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>查看详情</span>
                          </button>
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

        {/* 右侧：只读详情与一键复制标准回复 */}
        <div className="xl:col-span-5 bg-white border border-[#dce4ec] p-4 space-y-4 text-xs">
          {!selectedItem ? (
            <div className="py-16 text-center text-[#64748b]">
              请在左侧选择一条已发布项目查看公开客服速查信息
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#e2e8f0]">
                <div>
                  <h2 className="text-sm font-semibold text-[#115599]">
                    {selectedItem.projectName}
                  </h2>
                  <p className="text-[11px] text-[#64748b] mt-0.5">
                    {selectedItem.province} · {selectedItem.platformName} · 生效版本{' '}
                    <span className="font-mono-tabular">{selectedItem.publishedVersion}</span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#ecfdf5] text-[#15803d] border border-[#a7f3d0] rounded-[2px] shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>已正式发布</span>
                </span>
              </div>

              <div>
                <EpointSectionHeader index="01" title="公开售价标准" />
                <div className="border border-[#dce4ec]">
                  <table className="epoint-table">
                    <thead>
                      <tr>
                        <th>证书类型</th>
                        <th>办理业务</th>
                        <th>公开售价</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedItem.sellingPrices.map((p, idx) => (
                        <tr key={`${p.certType}-${p.actionType}-${idx}`}>
                          <td className="font-medium">{p.certType}</td>
                          <td>{p.actionType}</td>
                          <td className="font-semibold text-[#2d8cf0]">{p.priceText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <EpointSectionHeader index="02" title="标讯套餐信息与对外联系电话" />
                <div className="bg-[#f8fafd] border border-[#e2e8f0] p-3 space-y-2">
                  <div>
                    <span className="text-[#64748b]">标讯套餐信息：</span>
                    <span className="text-[#222222]">{selectedItem.tenderPackageInfo}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#2d8cf0] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div>
                        <span className="text-[#64748b]">CA 审核电话：</span>
                        <span className="font-mono-tabular text-[#222222]">
                          {selectedItem.caReviewPhone}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748b]">开票咨询电话：</span>
                        <span className="font-mono-tabular text-[#222222]">
                          {selectedItem.invoicePhone}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748b]">标证通客服热线：</span>
                        <span className="font-mono-tabular text-[#222222]">
                          {selectedItem.supportPhone}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <EpointSectionHeader index="03" title="办理须知与标准答复话术" />
                <div className="space-y-2.5">
                  <div className="bg-[#fcfdff] border border-[#dce4ec] p-2.5 whitespace-pre-line text-[#334155] leading-relaxed">
                    {selectedItem.handlingGuide}
                  </div>
                  <div className="bg-[#eff6ff] border border-[#bfdbfe] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#115599]">客服对外标准话术</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedItem)}
                        className="epoint-btn-primary"
                      >
                        {copiedId === selectedItem.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>复制回复</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[#1e3a8a] leading-relaxed">{selectedItem.standardReply}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

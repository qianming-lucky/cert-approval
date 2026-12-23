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
  const [platformTypeInput, setPlatformTypeInput] = useState('');
  const [businessTypeInput, setBusinessTypeInput] = useState<'' | 'bzt' | 'cert' | 'cloud' | 'tender'>('');
  const [onlyBztInput, setOnlyBztInput] = useState(false);

  const [appliedFilter, setAppliedFilter] = useState({
    keyword: '',
    province: '',
    caName: '',
    platformType: '',
    businessType: '' as '' | 'bzt' | 'cert' | 'cloud' | 'tender',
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
      platformType: appliedFilter.platformType,
      businessType: appliedFilter.businessType,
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
            platformType: platformTypeInput,
            businessType: businessTypeInput,
            onlySupportsBzt: onlyBztInput,
          });
          setPage(1);
        }}
        onReset={() => {
          setKeywordInput('');
          setProvinceInput('');
          setCaInput('');
          setPlatformTypeInput('');
          setBusinessTypeInput('');
          setOnlyBztInput(false);
          setAppliedFilter({
            keyword: '',
            province: '',
            caName: '',
            platformType: '',
            businessType: '',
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
                      platformType: platformTypeInput,
                      businessType: businessTypeInput,
                      onlySupportsBzt: onlyBztInput,
                    });
                    setPage(1);
                  }
                }}
                placeholder="平台名称 / 电话 / 价格 / 问答关键字"
                className="w-52 h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs focus:outline-none focus:border-[#2d8cf0]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#475569] shrink-0">地区：</span>
              <select
                value={provinceInput}
                onChange={(e) => setProvinceInput(e.target.value)}
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部地区</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#475569] shrink-0">平台类型：</span>
              <select
                value={platformTypeInput}
                onChange={(e) => setPlatformTypeInput(e.target.value)}
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部类型</option>
                <option value="公共资源交易平台">公共资源交易平台</option>
                <option value="政府采购平台">政府采购平台</option>
                <option value="建设工程平台">建设工程平台</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#475569] shrink-0">CA：</span>
              <select
                value={caInput}
                onChange={(e) => setCaInput(e.target.value)}
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部CA</option>
                {caOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#475569] shrink-0">业务：</span>
              <select
                value={businessTypeInput}
                onChange={(e) =>
                  setBusinessTypeInput(e.target.value as '' | 'bzt' | 'cert' | 'cloud' | 'tender')
                }
                className="h-7 px-2 border border-[#cbd5e1] rounded-[2px] text-xs bg-white"
              >
                <option value="">全部业务</option>
                <option value="bzt">支持标证通</option>
                <option value="cert">支持证书业务</option>
                <option value="cloud">支持云证书</option>
                <option value="tender">支持标讯业务</option>
              </select>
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
                  <th>平台名称 / 地区</th>
                  <th>CA机构</th>
                  <th>标证通 / 云证 / 标讯</th>
                  <th>对外咨询电话</th>
                  <th className="w-20 text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#64748b]">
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
                        <td>
                          <div className="font-medium text-[#222222]">{item.platformName}</div>
                          <div className="text-[11px] text-[#64748b]">
                            {item.province} · {item.platformType || '公共资源交易平台'} · {item.publishedVersion}
                          </div>
                        </td>
                        <td>{item.caName}</td>
                        <td>
                          <div className="flex flex-wrap gap-1 text-[10.5px]">
                            <StatusTag status={item.supportsBzt ? '标证通:支持' : '标证通:未开'} />
                            <span className={`px-1.5 py-0.5 rounded-[2px] border ${item.supportsCloudCert ? 'bg-[#ecfdf5] text-[#15803d] border-[#a7f3d0]' : 'bg-[#f8fafc] text-[#64748b] border-[#cbd5e1]'}`}>
                              云证:{item.supportsCloudCert ? '支持' : '否'}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded-[2px] border ${item.supportsTender ? 'bg-[#ecfdf5] text-[#15803d] border-[#a7f3d0]' : 'bg-[#f8fafc] text-[#64748b] border-[#cbd5e1]'}`}>
                              标讯:{item.supportsTender ? '支持' : '否'}
                            </span>
                          </div>
                        </td>
                        <td className="font-mono-tabular text-[11px] text-[#334155]">
                          <div>客服：{item.supportPhone}</div>
                          <div>CA：{item.caReviewPhone}</div>
                          <div>开票：{item.invoicePhone}</div>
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
                            <span>详情</span>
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
                <EpointSectionHeader index="01" title="公开售价与商务信息（责任方：商务审核维护）" />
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
                <EpointSectionHeader index="02" title="业务能力与对外联系电话（责任方：项目组审核维护）" />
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

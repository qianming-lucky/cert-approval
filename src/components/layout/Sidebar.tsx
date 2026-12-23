import React, { useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Database,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderTree,
  GitBranch,
  History,
  LayoutDashboard,
  ListChecks,
  Menu,
  Rocket,
  ScrollText,
  ShieldCheck,
  Sliders,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { PageKey, RoleDefinition } from '../../types/prototype';

export type TopModuleKey =
  | 'workspace'
  | 'approval'
  | 'app-mgmt'
  | 'support-service'
  | 'audit'
  | 'org';

export interface SidebarMenuItem {
  key: PageKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?:
    | 'devConfig'
    | 'pmVerify'
    | 'commercialReview'
    | 'gmApproval'
    | 'buApproval'
    | 'formalRelease'
    | 'emergencyPending';
}

export interface SidebarSubGroup {
  id: string;
  label: string;
  items: SidebarMenuItem[];
}

export interface TopModuleConfig {
  key: TopModuleKey;
  label: string;
  defaultPage: PageKey;
  items: SidebarMenuItem[];
  subGroups?: SidebarSubGroup[];
}

export const TOP_MODULES: TopModuleConfig[] = [
  {
    key: 'approval',
    label: '业务审核',
    defaultPage: 'requests',
    items: [
      { key: 'requests', label: '配置申请 / 我的申请', icon: FileText },
      { key: 'new-request', label: '新建配置申请', icon: FilePlus2 },
      { key: 'my-todos', label: '待我审批', icon: CheckSquare },
      { key: 'dev-config', label: '开发配置自测', icon: Wrench, badgeKey: 'devConfig' },
      { key: 'pm-verify', label: '项目经理审核验证', icon: ListChecks, badgeKey: 'pmVerify' },
      { key: 'commercial-review', label: '商务审核', icon: Briefcase, badgeKey: 'commercialReview' },
      { key: 'gm-approval', label: 'GM审核', icon: ShieldCheck, badgeKey: 'gmApproval' },
      { key: 'bu-approval', label: 'BU总审核', icon: FileCheck2, badgeKey: 'buApproval' },
      { key: 'formal-release', label: '正式发布', icon: Rocket, badgeKey: 'formalRelease' },
      { key: 'approval-records', label: '审批记录', icon: CheckSquare },
      { key: 'emergency-changes', label: '紧急变更', icon: AlertOctagon, badgeKey: 'emergencyPending' },
    ],
  },
  {
    key: 'app-mgmt',
    label: '应用管理',
    defaultPage: 'config-items',
    items: [
      { key: 'config-items', label: '配置项管理', icon: Database },
      { key: 'config-categories', label: '配置分类管理', icon: FolderTree },
      { key: 'workflow-config', label: '审批流程配置', icon: GitBranch },
      { key: 'approval-levels', label: '审批等级管理', icon: Sliders },
    ],
  },
  {
    key: 'support-service',
    label: '客服速查',
    defaultPage: 'support-lookup',
    items: [{ key: 'support-lookup', label: '客服速查表', icon: BookOpen }],
  },
  {
    key: 'audit',
    label: '综合管理',
    defaultPage: 'audit-changes',
    items: [
      { key: 'audit-changes', label: '配置变更记录', icon: History },
      { key: 'release-records', label: '发布记录', icon: Rocket },
      { key: 'audit-versions', label: '配置版本管理', icon: Database },
      { key: 'audit-logs', label: '操作日志', icon: ScrollText },
    ],
  },
  {
    key: 'org',
    label: '组织架构管理',
    defaultPage: 'sys-users',
    items: [],
    subGroups: [
      {
        id: 'org-role-grp',
        label: '角色管理',
        items: [
          { key: 'sys-users', label: '用户与角色', icon: Users },
          { key: 'sys-permissions', label: '权限配置', icon: UserCog },
        ],
      },
    ],
  },
  {
    key: 'workspace',
    label: '我的首页',
    defaultPage: 'dashboard',
    items: [{ key: 'dashboard', label: '工作台总览', icon: LayoutDashboard }],
  },
];

export function normalizePageKey(page: PageKey): PageKey {
  if (page === 'request-detail') return 'requests';
  if (page === 'exec-detail') return 'dev-config';
  return page;
}

export function getModuleForPage(page: PageKey): TopModuleKey {
  const norm = normalizePageKey(page);
  for (const mod of TOP_MODULES) {
    if (mod.items.some((i) => i.key === norm)) return mod.key;
    if (mod.subGroups?.some((sg) => sg.items.some((i) => i.key === norm))) return mod.key;
  }
  return 'workspace';
}

export function Sidebar({
  activeModule,
  activePage,
  roleDef,
  counts,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onSelectPage,
}: {
  activeModule: TopModuleKey;
  activePage: PageKey;
  roleDef: RoleDefinition;
  counts: {
    devConfig: number;
    pmVerify: number;
    commercialReview: number;
    gmApproval: number;
    buApproval: number;
    formalRelease: number;
    emergencyPending: number;
  };
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectPage: (page: PageKey) => void;
}) {
  const [closedSubGroups, setClosedSubGroups] = useState<Record<string, boolean>>({});
  const normalizedActive = normalizePageKey(activePage);

  const currentModule =
    TOP_MODULES.find((m) => m.key === activeModule) || TOP_MODULES[0];

  const visibleItems = currentModule.items.filter((it) =>
    roleDef.allowedPages.includes(it.key)
  );
  const visibleSubGroups = (currentModule.subGroups || [])
    .map((sg) => ({
      ...sg,
      items: sg.items.filter((it) => roleDef.allowedPages.includes(it.key)),
    }))
    .filter((sg) => sg.items.length > 0);

  return (
    <aside
      aria-label="左侧功能菜单"
      className={`${
        mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden lg:flex'
      } ${
        collapsed ? 'w-[54px]' : 'w-[184px]'
      } text-white flex-col shrink-0 select-none transition-all duration-150`}
      style={{
        background: 'linear-gradient(180deg, #3293e8 0%, #2480d8 55%, #1d70c4 100%)',
        borderRight: '1px solid #1a66b3',
      }}
    >
      <div className="h-9 px-3 flex items-center justify-between border-b border-white/15 shrink-0">
        {!collapsed && (
          <span className="text-xs font-medium text-white truncate">
            {currentModule.label}
          </span>
        )}
        <div className="flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? '展开左侧菜单' : '折叠左侧菜单'}
            title={collapsed ? '展开菜单' : '折叠菜单'}
            className="hidden lg:inline-flex p-1 text-white/90 hover:text-white hover:bg-white/15 rounded-[2px]"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="关闭导航栏"
            className="lg:hidden p-1 text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-1 space-y-0.5" aria-label="当前模块菜单">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = normalizedActive === item.key;
          const badge = item.badgeKey ? counts[item.badgeKey] : 0;

          return (
            <button
              key={item.key}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => {
                onSelectPage(item.key);
                onCloseMobile();
              }}
              className={`w-full px-3 h-9 text-left text-[12.5px] flex items-center justify-between gap-2 transition-colors border-l-[3px] ${
                isActive
                  ? 'bg-white/20 border-white text-white font-medium'
                  : 'border-transparent text-white/90 hover:bg-white/12 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className="w-3.5 h-3.5 shrink-0 opacity-95" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && badge > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular bg-[#e04844] text-white rounded-[2px] leading-none shrink-0">
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        {visibleSubGroups.map((sg) => {
          const isClosed = Boolean(closedSubGroups[sg.id]);
          return (
            <div key={sg.id} className="pt-0.5">
              <button
                type="button"
                onClick={() =>
                  setClosedSubGroups((prev) => ({ ...prev, [sg.id]: !prev[sg.id] }))
                }
                className={`w-full px-3 h-9 flex items-center justify-between text-[12.5px] transition-colors ${
                  !isClosed ? 'bg-white/15 text-white font-medium' : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{sg.label}</span>}
                </span>
                {!collapsed &&
                  (isClosed ? (
                    <ChevronRight className="w-3.5 h-3.5 opacity-80" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  ))}
              </button>
              {!isClosed && !collapsed && (
                <div className="bg-[#1b6ec0]/40 py-0.5">
                  {sg.items.map((sub) => {
                    const isActive = normalizedActive === sub.key;
                    return (
                      <button
                        key={sub.key}
                        type="button"
                        onClick={() => {
                          onSelectPage(sub.key);
                          onCloseMobile();
                        }}
                        className={`w-full pl-6 pr-3 h-8 text-left text-[12px] flex items-center gap-2 transition-colors ${
                          isActive
                            ? 'bg-white/20 text-white font-medium'
                            : 'text-white/85 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="text-[10px] leading-none opacity-85" aria-hidden="true">
                          ▪
                        </span>
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="px-3 py-2 border-t border-white/15 text-[11px] text-white/80 shrink-0 truncate">
          角色：{roleDef.name}
        </div>
      )}
    </aside>
  );
}

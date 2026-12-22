import React from 'react';
import {
  Bell,
  ClipboardList,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  User,
  UserCog,
} from 'lucide-react';
import type { RoleDefinition, RoleKey, SystemUser } from '../../types/prototype';
import { TOP_MODULES, type TopModuleKey } from './Sidebar';

export function TopHeader({
  currentUser,
  currentRoleDef,
  roleDefs,
  users,
  activeModule,
  unreadNotifCount,
  oaTodoCount,
  todoCount,
  onSelectModule,
  onOpenMobileMenu,
  onSwitchRole,
  onSwitchUser,
  onOpenOaModal,
  onOpenNotifications,
  onGoToTodos,
  onOpenQuickSearch,
  onOpenPersonalCenter,
  onLogout,
}: {
  currentUser: SystemUser;
  currentRoleDef: RoleDefinition;
  roleDefs: RoleDefinition[];
  users?: SystemUser[];
  activeModule: TopModuleKey;
  unreadNotifCount: number;
  oaTodoCount?: number;
  todoCount: number;
  onSelectModule: (modKey: TopModuleKey) => void;
  onOpenMobileMenu: () => void;
  onSwitchRole: (role: RoleKey) => void;
  onSwitchUser?: (userId: string) => void;
  onOpenOaModal: () => void;
  onOpenNotifications: () => void;
  onGoToTodos: () => void;
  onOpenQuickSearch: () => void;
  onOpenPersonalCenter: () => void;
  onLogout: () => void;
}) {
  const visibleModules = TOP_MODULES.filter((mod) => {
    if (mod.key === 'support-service') {
      return currentRoleDef.allowedPages.includes('support-lookup');
    }
    if (mod.key === 'workspace') {
      return currentRoleDef.allowedPages.includes('dashboard');
    }
    const allModPages = [
      ...mod.items.map((i) => i.key),
      ...(mod.subGroups?.flatMap((sg) => sg.items.map((i) => i.key)) || []),
    ];
    return allModPages.some((p) => currentRoleDef.allowedPages.includes(p));
  });

  const gmUsers: SystemUser[] = [];

  return (
    <header
      className="h-12 px-3 flex items-center justify-between gap-2 shrink-0 z-30 text-white select-none shadow-sm"
      style={{
        background:
          'linear-gradient(90deg, #104e8b 0%, #1562ad 35%, #1d7ad4 72%, #2488e5 100%)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="打开左侧导航"
          className="lg:hidden p-1.5 text-white/90 hover:bg-white/15 rounded-[2px] shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectModule(visibleModules[0]?.key || 'workspace')}
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0 text-left"
        >
          <span className="text-[18px] font-extrabold italic tracking-tight text-white">
            Epoint
          </span>
          <span className="text-[14px] font-medium text-white tracking-wide">
            新点标证通管理平台
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-0.5 shrink-0" aria-label="顶部业务模块导航">
          {visibleModules.map((mod) => {
            const isActive = activeModule === mod.key;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => onSelectModule(mod.key)}
                className={`px-2.5 h-7 text-[12px] rounded-[2px] whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#3698ef] text-white font-medium shadow-inner'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                {mod.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!currentRoleDef.canViewSupportLookupOnly && (
          <button
            type="button"
            onClick={onOpenOaModal}
            title="打开模拟OA入口（OA需求登记与待办通知）"
            aria-label="模拟OA入口"
            className="inline-flex items-center gap-1 px-2 h-7 text-xs bg-[#0d4680]/90 hover:bg-[#093868] border border-white/35 text-white rounded-[2px] whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#93c5fd]" aria-hidden="true" />
            <span>模拟OA入口</span>
            {typeof oaTodoCount === 'number' && oaTodoCount > 0 && (
              <span className="px-1 min-w-[16px] text-center font-mono-tabular text-[10px] bg-[#f26b3a] text-white rounded-[2px]">
                {oaTodoCount}
              </span>
            )}
          </button>
        )}

        {!currentRoleDef.canViewSupportLookupOnly && (
          <button
            type="button"
            onClick={onGoToTodos}
            title="当前角色待办任务"
            aria-label="待办提醒"
            className="relative inline-flex items-center gap-1 px-2 h-7 text-xs bg-white/15 hover:bg-white/25 text-white rounded-full whitespace-nowrap shrink-0"
          >
            <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">待办</span>
            <span className="font-mono-tabular font-semibold text-[#ffe082]">
              {todoCount}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="消息通知"
          title="消息通知"
          className="relative w-7 h-7 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white shrink-0"
        >
          <Bell className="w-3.5 h-3.5" aria-hidden="true" />
          {unreadNotifCount > 0 && (
            <span className="absolute -top-1 -right-1 px-1 min-w-[15px] h-[15px] flex items-center justify-center text-[10px] font-mono-tabular bg-[#e04844] text-white rounded-full leading-none">
              {unreadNotifCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenQuickSearch}
          aria-label="快捷检索"
          title="快捷检索"
          className="w-7 h-7 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white shrink-0"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1 pl-1.5 border-l border-white/20 shrink-0">
          <UserCog className="w-3.5 h-3.5 text-[#bfdbfe] hidden 2xl:inline shrink-0" aria-hidden="true" />
          <select
            id="demo-role-switcher"
            aria-label="角色切换"
            value={currentRoleDef.key}
            onChange={(e) => onSwitchRole(e.target.value as RoleKey)}
            className="h-7 max-w-[168px] px-1.5 text-xs bg-[#0d4680]/80 text-white font-medium border border-white/30 rounded-[2px] focus:outline-none hover:bg-[#0d4680] truncate"
          >
            {roleDefs.map((rd) => (
              <option key={rd.key} value={rd.key} className="bg-white text-[#222222]">
                角色：{rd.name}
              </option>
            ))}
          </select>
          {gmUsers.length > 1 && onSwitchUser && null}
        </div>

        <button
          type="button"
          onClick={onOpenPersonalCenter}
          aria-label="个人中心"
          title={`个人中心：${currentUser.name}（${currentRoleDef.name}）`}
          className="inline-flex items-center gap-1 px-2 h-7 text-xs bg-white/15 hover:bg-white/25 rounded-full whitespace-nowrap shrink-0"
        >
          <User className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline font-medium">
            {currentUser.name}
          </span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          aria-label="退出登录"
          title="退出登录"
          className="inline-flex items-center gap-1 px-2 h-7 text-xs bg-white/10 hover:bg-[#e04844] border border-white/25 rounded-[2px] whitespace-nowrap shrink-0 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">退出</span>
        </button>
      </div>
    </header>
  );
}

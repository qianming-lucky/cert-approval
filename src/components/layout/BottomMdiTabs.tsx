import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { PageKey } from '../../types/prototype';

export interface MdiTabItem {
  page: PageKey;
  title: string;
  pinned?: boolean;
}

/**
 * Epoint authentic bottom MDI multi-tab workspace bar matching image_3bcca9fb.png & image_a44f57f4.png
 */
export function BottomMdiTabs({
  tabs,
  activePage,
  onSelectTab,
  onCloseTab,
  onRefreshActive,
}: {
  tabs: MdiTabItem[];
  activePage: PageKey;
  onSelectTab: (page: PageKey) => void;
  onCloseTab: (page: PageKey) => void;
  onRefreshActive: () => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="已打开工作页签"
      className="h-8 bg-[#e7f2fc] border-t border-[#c4dcf3] px-2 flex items-end gap-1 overflow-x-auto shrink-0 select-none"
    >
      {tabs.map((tab) => {
        const isActive = activePage === tab.page;
        return (
          <div
            key={tab.page}
            className={`group inline-flex items-center h-[26px] rounded-t-[2px] text-xs transition-colors shrink-0 border border-b-0 ${
              isActive
                ? 'bg-[#2d8cf0] border-[#257ad4] text-white font-medium'
                : 'bg-[#d0e5fa] border-[#b7d6f5] text-[#1b64b0] hover:bg-[#bddaf8]'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.page)}
              className="px-3 h-full flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{tab.title}</span>
              {tab.pinned && (
                <RefreshCw
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTab(tab.page);
                    onRefreshActive();
                  }}
                  className={`w-3 h-3 ${isActive ? 'text-white/90 hover:text-white' : 'text-[#2b78c7]'}`}
                  aria-label="刷新首页"
                />
              )}
            </button>
            {!tab.pinned && tabs.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.page);
                }}
                aria-label={`关闭页签 ${tab.title}`}
                className={`pr-2 pl-0.5 h-full flex items-center ${
                  isActive
                    ? 'text-white/80 hover:text-white'
                    : 'text-[#5b90c7] hover:text-[#164e8c]'
                }`}
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

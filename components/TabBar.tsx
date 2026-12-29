"use client";

import React from "react";
import { DiscIcon, LayersIcon, LibraryIcon, ScissorsIcon } from "./Icons";
import { useStore } from "../store/useStore";

interface MobileTabBarProps {
  onOpenMusicDrawer?: () => void;
}

export function MobileTabBar({ onOpenMusicDrawer }: MobileTabBarProps) {
  void onOpenMusicDrawer;
  const activeView = useStore((s) => s.activeView);
  const mixSubTab = useStore((s) => s.mixSubTab);
  const setActiveView = useStore((s) => s.setActiveView);
  const openMixTab = useStore((s) => s.openMixTab);
  const tracks = useStore((s) => s.tracks);
  const savedMixes = useStore((s) => s.savedMixes);

  const items = [
    {
      id: "player",
      testId: "mobile-tab-player",
      label: "Player",
      active: activeView === "player",
      onClick: () => setActiveView("player"),
      Icon: DiscIcon,
      badge: 0,
    },
    {
      id: "tracks",
      testId: "mobile-tab-tracks",
      label: "Library",
      active: activeView === "tracks",
      onClick: () => setActiveView("tracks"),
      Icon: LibraryIcon,
      badge: tracks.length,
    },
    {
      id: "cut",
      testId: "mobile-tab-mix",
      label: "Cut",
      active: activeView === "mix" && mixSubTab === "parts",
      onClick: () => openMixTab("parts"),
      Icon: ScissorsIcon,
      badge: 0,
    },
    {
      id: "merge",
      testId: "mobile-tab-merge",
      label: "Merge",
      active: activeView === "mix" && mixSubTab === "merge",
      onClick: () => openMixTab("merge"),
      Icon: LayersIcon,
      badge: savedMixes.length,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-tab-bar"
      className="relative z-30 md:hidden border-t border-white/[0.1] bg-[#070B11] grid grid-cols-4 shrink-0 pb-[env(safe-area-inset-bottom)]"
    >
      {items.map(({ id, testId, label, active, onClick, Icon, badge }) => (
        <button
          key={id}
          type="button"
          data-testid={testId}
          aria-current={active ? "page" : undefined}
          onClick={onClick}
          className={`relative flex flex-col items-center justify-center gap-0.5 h-[52px] text-[10px] font-medium transition-colors active:bg-white/[0.06] ${
            active ? "text-[#F4F7FA]" : "text-[#8F9CAD]"
          }`}
        >
          {active && (
            <span
              aria-hidden="true"
              className="absolute top-0 inset-x-4 h-[2px] rounded-b-full bg-[#FF6B4A]"
            />
          )}
          <span className="relative inline-flex items-center justify-center">
            <Icon size={17} className={active ? "text-[#FF6B4A]" : ""} />
            {badge > 0 && (
              <span className="absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#FF6B4A]/20 border border-[#FF6B4A]/45 text-[9px] font-mono text-[#FFA892] flex items-center justify-center tabular-nums leading-none">
                {badge > 99 ? "99" : badge}
              </span>
            )}
          </span>
          <span className="leading-none">{label}</span>
        </button>
      ))}
    </nav>
  );
}

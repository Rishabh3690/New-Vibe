"use client";

import React from "react";
import { UploadIcon } from "./Icons";
import { useStore } from "../store/useStore";
import VibeMark from "./VibeMark";

interface TopBarProps {
  onTriggerUpload: () => void;
  onOpenMusicDrawer?: () => void;
}

export default function TopBar({ onTriggerUpload }: TopBarProps) {
  const activeView = useStore((s) => s.activeView);
  const mixSubTab = useStore((s) => s.mixSubTab);
  const setActiveView = useStore((s) => s.setActiveView);
  const openMixTab = useStore((s) => s.openMixTab);
  const isFullscreenVibe = useStore((s) => s.isFullscreenVibe);
  const tracks = useStore((s) => s.tracks);
  const savedMixes = useStore((s) => s.savedMixes);
  const isAnalyzing = useStore((s) => s.isAnalyzing);

  const navItems = [
    {
      id: "player",
      label: "Player",
      testId: "nav-tab-player",
      active: activeView === "player" && !isFullscreenVibe,
      onClick: () => {
        if (isFullscreenVibe) useStore.getState().setFullscreenVibe(false);
        setActiveView("player");
      },
    },
    {
      id: "tracks",
      label: tracks.length > 0 ? `Library (${tracks.length})` : "Library",
      testId: "nav-tab-tracks",
      active: activeView === "tracks" && !isFullscreenVibe,
      onClick: () => {
        if (isFullscreenVibe) useStore.getState().setFullscreenVibe(false);
        setActiveView("tracks");
      },
    },
    {
      id: "cut",
      label: "Cut & Mix",
      testId: "nav-tab-mix",
      active: activeView === "mix" && mixSubTab === "parts" && !isFullscreenVibe,
      onClick: () => openMixTab("parts"),
    },
    {
      id: "merge",
      label: savedMixes.length > 0 ? `Merge (${savedMixes.length})` : "Merge",
      testId: "nav-tab-merge",
      active: activeView === "mix" && mixSubTab === "merge" && !isFullscreenVibe,
      onClick: () => openMixTab("merge"),
    },
  ];

  return (
    <header className="sticky top-0 z-30 h-12 vibe-glass-bar border-b border-white/[0.08] shrink-0">
      <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-4">
        <button
          type="button"
          data-testid="brand-wordmark"
          onClick={() => {
            if (isFullscreenVibe) useStore.getState().setFullscreenVibe(false);
            setActiveView("player");
          }}
          className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.14em] text-[#F4F7FA] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B4A] rounded-lg px-1 py-1"
        >
          <VibeMark size={20} className="shrink-0" />
          <span>VIBE</span>
        </button>

        <nav
          aria-label="Primary views"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={item.testId}
              aria-current={item.active ? "page" : undefined}
              onClick={item.onClick}
              className={`relative py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                item.active
                  ? "text-[#F4F7FA]"
                  : "text-[#8F9CAD] hover:text-[#F4F7FA]"
              }`}
            >
              <span>{item.label}</span>
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[9px] h-[2px] rounded-full bg-[#FF6B4A]"
                />
              )}
            </button>
          ))}
        </nav>

        <button
          type="button"
          disabled={isAnalyzing}
          onClick={onTriggerUpload}
          className="inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] active:scale-[0.98] transition-colors whitespace-nowrap shrink-0 disabled:opacity-55"
        >
          <UploadIcon size={13} />
          <span>{isAnalyzing ? "Loading…" : "Upload"}</span>
        </button>
      </div>
    </header>
  );
}

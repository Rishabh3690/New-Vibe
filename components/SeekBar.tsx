"use client";

import React from "react";
import { ABRepeatState } from "../lib/types";
import type { ActiveSegment } from "../lib/segments";

interface SeekBarProps {
  currentTime: number;
  duration: number;
  abRepeat?: ABRepeatState;
  activeSegments?: ActiveSegment[];
  disabled?: boolean;
  variant?: "default" | "edge";
  onSeek: (seconds: number) => void;
}

export default function SeekBar({
  currentTime,
  duration,
  abRepeat,
  activeSegments,
  disabled = false,
  variant = "default",
  onSeek,
}: SeekBarProps) {
  const safeDuration = Math.max(0, duration || 0);
  const safeCurrent = Math.min(safeDuration, Math.max(0, currentTime));
  const progressPct =
    safeDuration > 0 ? Math.min(100, (safeCurrent / safeDuration) * 100) : 0;

  const hasParts =
    safeDuration > 0 && Array.isArray(activeSegments) && activeSegments.length > 0;

  const aPct =
    safeDuration > 0 && abRepeat && abRepeat.a !== null
      ? Math.max(0, Math.min(100, (abRepeat.a / safeDuration) * 100))
      : null;
  const bPct =
    safeDuration > 0 && abRepeat && abRepeat.b !== null
      ? Math.max(0, Math.min(100, (abRepeat.b / safeDuration) * 100))
      : null;

  const isEdge = variant === "edge";

  return (
    <div
      data-testid={isEdge ? "edge-seekbar-container" : "seekbar-container"}
      data-has-parts={hasParts ? "true" : "false"}
      className={
        isEdge
          ? "relative w-full h-3 flex items-start"
          : "relative flex-1 w-full flex items-center py-2"
      }
    >
      <div
        className={
          isEdge
            ? "absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/[0.1] pointer-events-none z-0"
            : "absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full overflow-hidden bg-white/[0.1] pointer-events-none z-0"
        }
      >
        {hasParts &&
          activeSegments!.map((seg, idx) => {
            const leftPct = Math.max(0, Math.min(100, (seg.start / safeDuration) * 100));
            const widthPct = Math.max(
              0.8,
              Math.min(100 - leftPct, ((seg.end - seg.start) / safeDuration) * 100)
            );
            return (
              <div
                key={`${idx}_${seg.start}`}
                aria-hidden="true"
                data-testid="seekbar-active-segment"
                className="absolute top-0 bottom-0 bg-[#FF6B4A]/35"
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              />
            );
          })}

        <div
          className="relative z-10 h-full bg-[#FF6B4A]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {!isEdge && aPct !== null && bPct !== null && (
        <div
          aria-hidden="true"
          className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-sm pointer-events-none opacity-45 z-10 bg-amber-400"
          style={{
            left: `${Math.min(aPct, bPct)}%`,
            width: `${Math.max(1, Math.abs(bPct - aPct))}%`,
          }}
        />
      )}

      <input
        type="range"
        data-testid={isEdge ? "edge-seekbar-input" : "seekbar-input"}
        aria-label="Seek song position"
        min={0}
        max={safeDuration || 100}
        step={0.1}
        disabled={disabled}
        value={safeCurrent}
        onChange={(e) => onSeek(Number(e.target.value))}
        style={{ accentColor: "#FF6B4A" }}
        className={
          isEdge
            ? "relative z-20 w-full h-3 -mt-1 opacity-0 cursor-pointer disabled:cursor-default"
            : "relative z-20 w-full h-2 bg-transparent rounded-lg cursor-pointer disabled:opacity-40"
        }
      />
    </div>
  );
}

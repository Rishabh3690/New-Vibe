"use client";

import React, { memo } from "react";
import {
  PlayIcon,
  PauseIcon,
  SkipBackIcon,
  SkipForwardIcon,
  VolumeIcon,
  RepeatIcon,
  ShuffleIcon,
  BoltIcon,
  BarsIcon,
  ExpandIcon,
  CollapseIcon,
  QueueIcon,
  LockIcon,
} from "./Icons";
import {
  ABRepeatState,
  EnhancementSettings,
  PlaybackSpeed,
  Track,
} from "../lib/types";
import { PRESET_CONFIGS } from "../lib/presets";
import { getSpeedVibeMode, SPEED_VIBE_MODES } from "../lib/dsp";
import { formatTimestamp } from "../lib/format";
import type { ActiveSegment } from "../lib/segments";
import SeekBar from "./SeekBar";
import VibeMark from "./VibeMark";

interface PlayerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackSpeed: PlaybackSpeed;
  loopTrack: boolean;
  shuffleEnabled?: boolean;
  abRepeat: ABRepeatState;
  activeSegments?: ActiveSegment[];
  enhancement: EnhancementSettings;
  visualsEnabled: boolean;
  isFullscreenVibe?: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle?: () => void;
  onPlaybackSpeedChange: (speed: PlaybackSpeed) => void;
  onToggleLoop: () => void;
  onToggleBooster: () => void;
  onToggleBars: () => void;
  onToggleFullscreenVibe?: () => void;
  onOpenMusicDrawer?: () => void;
}

function PlayerComponent({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  playbackSpeed,
  loopTrack,
  shuffleEnabled = false,
  abRepeat,
  activeSegments,
  enhancement,
  visualsEnabled,
  isFullscreenVibe = false,
  onTogglePlay,
  onSeek,
  onPrev,
  onNext,
  onToggleShuffle,
  onPlaybackSpeedChange,
  onToggleLoop,
  onToggleBooster,
  onToggleBars,
  onToggleFullscreenVibe,
  onOpenMusicDrawer,
}: PlayerProps) {
  const safeDuration = Math.max(0, duration || currentTrack?.duration || 0);
  const safeCurrent = Math.min(safeDuration, Math.max(0, currentTime));
  const title =
    currentTrack?.metadata?.title || currentTrack?.name || "No song selected";
  const lockedPreset = currentTrack?.customEnhancement?.preset;
  const lockedLabel = lockedPreset
    ? PRESET_CONFIGS[lockedPreset]?.label || lockedPreset
    : null;
  const loudnessPct = Math.round(enhancement.loudnessPercent ?? 100);
  const isBoostActive = loudnessPct > 100 && enhancement.enabled;

  const speedMode = getSpeedVibeMode(playbackSpeed);

  const cycleSpeed = () => {
    const idx = SPEED_VIBE_MODES.findIndex((m) => m.speed === speedMode.speed);
    const next = SPEED_VIBE_MODES[(idx + 1) % SPEED_VIBE_MODES.length];
    onPlaybackSpeedChange(next.speed);
  };

  return (
    <footer
      aria-label="Audio transport controls"
      data-testid="player-footer"
      className="relative z-20 vibe-glass-bar border-t border-white/[0.07] shrink-0 overflow-hidden"
    >
      {/* Mobile ultra-clean top-edge progress scrubber */}
      <div className="md:hidden absolute inset-x-0 top-0 z-30">
        <SeekBar
          variant="edge"
          currentTime={safeCurrent}
          duration={safeDuration}
          activeSegments={activeSegments}
          disabled={!currentTrack}
          onSeek={onSeek}
        />
      </div>

      <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-5 h-14 md:h-[60px] flex items-center justify-between gap-2 md:gap-5 min-w-0">
        {/* Track info */}
        <button
          type="button"
          onClick={onOpenMusicDrawer}
          data-testid="footer-music-drawer-btn"
          title="Open songs and queue"
          className="flex items-center gap-2.5 min-w-0 text-left hover:bg-white/[0.04] rounded-lg p-1 -m-1 transition-colors flex-1 md:flex-none md:w-[232px] shrink-0 overflow-hidden"
        >
          <div className="w-8 h-8 rounded-lg bg-[#071117]/80 border border-white/[0.08] overflow-hidden flex items-center justify-center shrink-0">
            {currentTrack?.metadata?.coverArtDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentTrack.metadata.coverArtDataUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <VibeMark size={18} />
            )}
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="text-[12px] md:text-[11px] font-medium text-[#F4F7FA] truncate whitespace-nowrap leading-4">
              {title}
            </p>
            <p className="text-[11px] truncate whitespace-nowrap leading-3.5 text-[#728094] flex items-center gap-1">
              {!currentTrack ? (
                <span>Upload audio</span>
              ) : lockedLabel ? (
                <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                  <LockIcon size={10} className="shrink-0" />
                  <span className="truncate">{lockedLabel}</span>
                </span>
              ) : (
                <span className="truncate">
                  {PRESET_CONFIGS[enhancement.preset]?.label || "Auto"}
                </span>
              )}
            </p>
          </div>
        </button>

        {/* Mobile single-row transport + Queue */}
        <div className="md:hidden flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!currentTrack}
            onClick={onPrev}
            aria-label="Previous song"
            className="w-9 h-9 rounded-lg text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center disabled:opacity-35"
          >
            <SkipBackIcon size={16} />
          </button>
          <button
            type="button"
            disabled={!currentTrack}
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="w-10 h-10 rounded-full bg-[#FF6B4A] hover:bg-[#FF8B6F] text-[#140805] flex items-center justify-center disabled:opacity-35 active:scale-95 transition-[background-color,transform]"
          >
            {isPlaying ? (
              <PauseIcon size={16} />
            ) : (
              <PlayIcon size={16} className="ml-0.5" />
            )}
          </button>
          <button
            type="button"
            data-testid="mobile-next-song-btn"
            disabled={!currentTrack}
            onClick={onNext}
            aria-label="Next song"
            className="w-9 h-9 rounded-lg text-[#F4F7FA] hover:bg-white/[0.06] flex items-center justify-center disabled:opacity-35"
          >
            <SkipForwardIcon size={16} />
          </button>
          {onOpenMusicDrawer && (
            <button
              type="button"
              data-testid="mobile-queue-btn"
              onClick={onOpenMusicDrawer}
              aria-label="Open queue and songs"
              className="w-9 h-9 rounded-lg text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center"
            >
              <QueueIcon size={16} />
            </button>
          )}
        </div>

        {/* Desktop center transport & seekbar */}
        <div className="hidden md:flex flex-1 items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            {onToggleShuffle && (
              <button
                type="button"
                data-testid="footer-shuffle-btn"
                aria-pressed={shuffleEnabled}
                disabled={!currentTrack}
                onClick={onToggleShuffle}
                aria-label={shuffleEnabled ? "Turn shuffle off" : "Turn shuffle on"}
                title={
                  shuffleEnabled
                    ? "Shuffle on — next song will be random"
                    : "Turn shuffle on for next song"
                }
                className={`p-1.5 rounded-lg transition-colors disabled:opacity-35 ${
                  shuffleEnabled
                    ? "text-[#FFA892] bg-[rgba(255,107,74,0.16)]"
                    : "text-[#8F9CAD] hover:text-[#F4F7FA]"
                }`}
              >
                <ShuffleIcon size={15} />
              </button>
            )}

            <button
              type="button"
              disabled={!currentTrack}
              onClick={onPrev}
              aria-label="Previous song"
              className="p-1.5 text-[#8F9CAD] hover:text-[#F4F7FA] rounded-lg disabled:opacity-35 transition-colors"
            >
              <SkipBackIcon size={15} />
            </button>

            <button
              type="button"
              disabled={!currentTrack}
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause playback" : "Start playback"}
              className="w-8 h-8 rounded-full bg-[#FF6B4A] text-[#140805] flex items-center justify-center hover:bg-[#FF8B6F] disabled:opacity-35 active:scale-95 transition-[background-color,transform]"
            >
              {isPlaying ? (
                <PauseIcon size={14} />
              ) : (
                <PlayIcon size={14} className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              data-testid="desktop-next-song-btn"
              disabled={!currentTrack}
              onClick={onNext}
              aria-label="Next song"
              className="p-1.5 text-[#8F9CAD] hover:text-[#F4F7FA] rounded-lg disabled:opacity-35 transition-colors"
            >
              <SkipForwardIcon size={15} />
            </button>

            <button
              type="button"
              disabled={!currentTrack}
              onClick={onToggleLoop}
              aria-label="Toggle track repeat"
              title="Repeat current song"
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-35 ${
                loopTrack
                  ? "text-[#FFA892] bg-[rgba(255,107,74,0.16)]"
                  : "text-[#8F9CAD] hover:text-[#F4F7FA]"
              }`}
            >
              <RepeatIcon size={14} />
            </button>
          </div>

          <span className="text-[11px] font-mono text-[#8F9CAD] tabular-nums w-9 text-right shrink-0">
            {formatTimestamp(safeCurrent)}
          </span>

          <SeekBar
            currentTime={safeCurrent}
            duration={safeDuration}
            abRepeat={abRepeat}
            activeSegments={activeSegments}
            disabled={!currentTrack}
            onSeek={onSeek}
          />

          <span className="text-[11px] font-mono text-[#8F9CAD] tabular-nums w-9 shrink-0">
            {formatTimestamp(safeDuration)}
          </span>
        </div>

        {/* Right desktop controls (volume locked full at 100%) */}
        <div className="hidden md:flex items-center justify-end gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="footer-speed-btn"
            onClick={cycleSpeed}
            title={`Vibe speed: ${speedMode.label} — ${speedMode.desc}`}
            className={`px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap active:scale-[0.98] ${
              speedMode.speed !== 1
                ? "bg-[rgba(255,107,74,0.16)] text-[#FFA892] border border-[rgba(255,107,74,0.42)]"
                : "vibe-glass-control text-[#E4ECF2]"
            }`}
          >
            {speedMode.label}
          </button>

          <button
            type="button"
            data-testid="footer-booster-cycle-btn"
            aria-pressed={isBoostActive}
            onClick={onToggleBooster}
            title="Toggle sound booster on or off"
            className={`inline-flex items-center gap-1 px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap active:scale-[0.98] ${
              isBoostActive
                ? "bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F]"
                : "vibe-glass-control text-[#E4ECF2]"
            }`}
          >
            <BoltIcon size={13} />
            <span>{isBoostActive ? "Boost on" : "Boost off"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBars}
            title="Toggle frequency bars (V)"
            aria-label="Toggle frequency bars"
            className={`inline-flex items-center gap-1 px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap active:scale-[0.98] ${
              visualsEnabled
                ? "bg-[rgba(255,107,74,0.16)] text-[#FFA892] border border-[rgba(255,107,74,0.4)]"
                : "vibe-glass-control text-[#8F9CAD]"
            }`}
          >
            <BarsIcon size={13} />
            <span>Bars</span>
          </button>

          {onToggleFullscreenVibe && currentTrack && (
            <button
              type="button"
              data-testid="footer-fullscreen-btn"
              onClick={onToggleFullscreenVibe}
              title="Toggle zen mode (F)"
              aria-label="Toggle zen mode"
              className={`inline-flex items-center gap-1 px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap active:scale-[0.98] ${
                isFullscreenVibe
                  ? "bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F]"
                  : "vibe-glass-control text-[#E4ECF2]"
              }`}
            >
              {isFullscreenVibe ? (
                <CollapseIcon size={13} />
              ) : (
                <ExpandIcon size={13} />
              )}
              <span>{isFullscreenVibe ? "Exit zen" : "Zen"}</span>
            </button>
          )}

          <div
            className="flex items-center gap-1.5 pl-2 border-l border-white/[0.07] text-[11px] font-mono text-[#8F9CAD] tabular-nums"
            title="Volume locked at full"
          >
            <VolumeIcon size={14} className="text-[#8F9CAD]" />
            <span>100%</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

const Player = memo(PlayerComponent);
export default Player;

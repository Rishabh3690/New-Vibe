"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  PlayIcon,
  PauseIcon,
  AlertIcon,
  VolumeIcon,
  ExpandIcon,
  CollapseIcon,
  BookmarkIcon,
  SlidersIcon,
  QueueIcon,
  ShuffleIcon,
  LockIcon,
  BoltIcon,
  ScissorsIcon,
} from "../components/Icons";
import { useStore } from "../store/useStore";
import { usePlayer } from "../hooks/usePlayer";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { PresetName } from "../lib/types";
import { AUDIO_FILE_ACCEPT } from "../lib/errors";
import { PRESET_CONFIGS, PRESET_LIST } from "../lib/presets";
import { resolveSongTypePalette } from "../lib/songTypePalettes";
import ErrorBoundary from "../components/ErrorBoundary";
import TopBar from "../components/TopBar";
import { MobileTabBar } from "../components/TabBar";
import Uploader, { useAudioUploadHandler } from "../components/Uploader";
import QueuePlaylistPanel from "../components/QueuePlaylistPanel";
import MobileMusicDrawer from "../components/MobileMusicDrawer";
import Player from "../components/Player";
import ToastContainer from "../components/Toast";
import VibeMark from "../components/VibeMark";

import Library from "../components/Library";
import EnhancementPanel from "../components/EnhancementPanel";
import MixPartsView from "../components/MixPartsView";

const Visualizer = dynamic(() => import("../components/Visualizer"), {
  ssr: false,
});

const EditMetadataModal = dynamic(
  () => import("../components/EditMetadataModal"),
  { ssr: false }
);

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "20, 184, 166";
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return "20, 184, 166";
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

export default function HomePage() {
  const hydrateFromDB = useStore((s) => s.hydrateFromDB);
  const tracks = useStore((s) => s.tracks);
  const activeView = useStore((s) => s.activeView);
  const storageUnavailable = useStore((s) => s.storageUnavailable);
  const autoplayBlocked = useStore((s) => s.autoplayBlocked);
  const setAutoplayBlocked = useStore((s) => s.setAutoplayBlocked);
  const setEditingTrackId = useStore((s) => s.setEditingTrackId);
  const addToast = useStore((s) => s.addToast);

  const [isMusicDrawerOpen, setIsMusicDrawerOpen] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const globalUploadRef = useRef<HTMLInputElement | null>(null);

  const player = usePlayer();
  const { processFiles } = useAudioUploadHandler();

  useEffect(() => {
    void hydrateFromDB();
  }, [hydrateFromDB]);

  useEffect(() => {
    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (
        reason &&
        typeof reason === "object" &&
        "name" in reason &&
        (reason as { name?: string }).name === "AbortError"
      ) {
        return;
      }
      addToast("A background action failed", "error", 3200);
    };
    window.addEventListener("unhandledrejection", handleRejection);
    return () =>
      window.removeEventListener("unhandledrejection", handleRejection);
  }, [addToast]);

  const triggerGlobalUpload = useCallback(() => {
    if (uploadInputRef.current) {
      uploadInputRef.current.click();
    } else {
      globalUploadRef.current?.click();
    }
  }, []);

  const handleGlobalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleSeekRelative = useCallback(
    (deltaSec: number) => {
      if (!player.currentTrack) return;
      const cur = player.getCurrentTime();
      const maxDur = player.duration || player.currentTrack.duration || 0;
      const next = Math.max(0, Math.min(maxDur, cur + deltaSec));
      player.seek(next);
    },
    [player]
  );

  const handleEscape = useCallback(() => {
    setEditingTrackId(null);
    setIsMusicDrawerOpen(false);
    if (player.isFullscreenVibe) {
      player.setFullscreenVibe(false);
    }
  }, [player, setEditingTrackId]);

  useKeyboardShortcuts({
    onTogglePlay: player.togglePlay,
    onSeekRelative: handleSeekRelative,
    onNext: player.playNextTrack,
    onPrev: player.playPrevTrack,
    onToggleBars: () => void player.setVisualsEnabled(!player.visualsEnabled),
    onToggleFullscreen: player.toggleFullscreenVibe,
    onEscape: handleEscape,
  });

  const activeTrack = player.currentTrack;
  const heroTitle = activeTrack?.metadata?.title || activeTrack?.name || "";
  const heroCover = activeTrack?.metadata?.coverArtDataUrl;
  const feelingMood = activeTrack?.analysis.feelingMood || "euphoric";
  const loudnessPct = Math.round(player.enhancement?.loudnessPercent ?? 100);
  const isBoosted = loudnessPct > 100;
  const activePreset = player.enhancement?.preset || "auto";
  const hasSavedRackOnSong = Boolean(activeTrack?.customEnhancement);
  const lockedPresetId = activeTrack?.customEnhancement?.preset;
  const lockedShelfLabel = lockedPresetId
    ? PRESET_CONFIGS[lockedPresetId]?.label || lockedPresetId
    : null;

  const { palette: activeSongType, isCustom: isCustomSongType } = useMemo(
    () =>
      resolveSongTypePalette(
        activeTrack?.customSongTypeId,
        activeTrack?.analysis,
        activeTrack?.metadata
      ),
    [
      activeTrack?.customSongTypeId,
      activeTrack?.analysis,
      activeTrack?.metadata,
    ]
  );

  const isZenActive = player.isFullscreenVibe && Boolean(activeTrack);
  const feelingColor = activeSongType.secondary || "#FF6B4A";
  const songRgbTriplet = useMemo(
    () =>
      activeTrack
        ? hexToRgbTriplet(activeSongType.secondary)
        : "255, 107, 74",
    [activeSongType.secondary, activeTrack]
  );

  return (
    <ErrorBoundary scopeName="VIBE">
      <div
        style={
          {
            "--vibe-song-rgb": songRgbTriplet,
          } as React.CSSProperties
        }
        className="relative h-dvh flex flex-col bg-[#05080D] text-[#F4F7FA] overflow-hidden"
      >
        {/* Lightweight static song-tinted ambient planes */}
        <div
          aria-hidden="true"
          data-testid="beat-reactive-bg-glow"
          data-song-type={activeSongType.id}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background: `radial-gradient(ellipse 68% 42% at 16% 6%, rgba(${songRgbTriplet}, 0.14) 0%, transparent 62%), radial-gradient(ellipse 52% 38% at 88% 94%, rgba(255, 107, 74, 0.09) 0%, transparent 60%)`,
            }}
          />
          <div className="absolute inset-0 vibe-frosted-grain opacity-[0.35]" />
        </div>

        <input
          ref={globalUploadRef}
          type="file"
          accept={AUDIO_FILE_ACCEPT}
          multiple
          onChange={handleGlobalFileChange}
          className="sr-only"
          aria-label="Upload audio song"
        />

        {!player.isFullscreenVibe && (
          <TopBar
            onTriggerUpload={triggerGlobalUpload}
            onOpenMusicDrawer={() => setIsMusicDrawerOpen(true)}
          />
        )}

        {storageUnavailable && !player.isFullscreenVibe && (
          <div
            role="alert"
            className="relative z-20 px-4 py-2 bg-amber-500/12 border-b border-amber-500/25 text-amber-200 text-[11px] flex items-center justify-center gap-2 shrink-0"
          >
            <AlertIcon size={14} className="shrink-0" />
            <span>
              Browser storage is unavailable — uploaded tracks will not persist
              after reload
            </span>
          </div>
        )}

        <main className="relative z-10 flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 overflow-y-auto flex flex-col">
          {/* Fullscreen Zen Stage (lock lives only here; time slider removed from bars area) */}
          {isZenActive && activeTrack ? (
            <ErrorBoundary scopeName="Zen mode">
              <div
                data-testid="fullscreen-vibe-view"
                className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-4"
              >
                <section
                  aria-label="Zen stage"
                  data-testid="zen-stage-panel"
                  className="vibe-enter lg:col-span-8 flex-1 rounded-2xl vibe-glass-song p-3.5 sm:p-5 flex flex-col gap-3 min-h-0 overflow-hidden"
                >
                  {/* Row 1: Title + Shuffle + Exit */}
                  <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                      <button
                        type="button"
                        onClick={player.togglePlay}
                        aria-label={player.isPlaying ? "Pause" : "Play"}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FF6B4A] text-[#140805] flex items-center justify-center shrink-0 hover:bg-[#FF8B6F] active:scale-95 transition-[background-color,transform]"
                      >
                        {player.isPlaying ? (
                          <PauseIcon size={15} />
                        ) : (
                          <PlayIcon size={15} className="ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 overflow-hidden">
                        <div className="flex items-center gap-2 min-w-0">
                          <h1
                            data-testid="zen-now-playing-title"
                            className="text-sm sm:text-base font-medium text-[#F4F7FA] truncate leading-5"
                          >
                            {heroTitle}
                          </h1>
                          {player.isPlaying && (
                            <span aria-hidden="true" className="vibe-eq-indicator">
                              <span className="vibe-eq-bar" />
                              <span className="vibe-eq-bar" />
                              <span className="vibe-eq-bar" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] truncate leading-4 flex items-center gap-1">
                          {lockedShelfLabel ? (
                            <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                              <LockIcon size={10} className="shrink-0" />
                              <span className="truncate">
                                Locked · {lockedShelfLabel}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#728094] truncate">
                              {activeSongType.name}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid="zen-shuffle-btn"
                        aria-pressed={player.zenShuffleEnabled}
                        onClick={player.toggleZenShuffle}
                        title={
                          player.zenShuffleEnabled
                            ? "Shuffle on — next song will be random"
                            : "Turn shuffle on for next song"
                        }
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] ${
                          player.zenShuffleEnabled
                            ? "bg-[#FF6B4A] text-[#140805]"
                            : "vibe-glass-control text-[#F4F7FA]"
                        }`}
                      >
                        <ShuffleIcon size={13} className="shrink-0" />
                        <span className="hidden sm:inline">Shuffle</span>
                      </button>

                      <button
                        type="button"
                        data-testid="exit-fullscreen-vibe-btn"
                        onClick={() => player.setFullscreenVibe(false)}
                        aria-label="Exit zen mode"
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#F4F7FA] whitespace-nowrap shrink-0"
                      >
                        <CollapseIcon
                          size={13}
                          className="text-[#8F9CAD] shrink-0"
                        />
                        <span>Exit</span>
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Songs (mobile), preset + Zen-only lock, 2-tier booster */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06] shrink-0">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        data-testid="fullscreen-music-drawer-btn"
                        onClick={() => setIsMusicDrawerOpen(true)}
                        className="lg:hidden inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#F4F7FA] whitespace-nowrap"
                      >
                        <QueueIcon
                          size={13}
                          className="text-[#8F9CAD] shrink-0"
                        />
                        <span>Songs ({tracks.length})</span>
                      </button>

                      <div className="inline-flex items-center gap-1.5 vibe-glass-control rounded-lg px-2 h-8 max-w-full">
                        <SlidersIcon
                          size={12}
                          className="text-[#8F9CAD] shrink-0"
                        />
                        <select
                          aria-label="Select mastering profile"
                          data-testid="fullscreen-preset-select"
                          value={activePreset}
                          onChange={(e) => {
                            const nextPreset = e.target.value as PresetName;
                            player.selectEnhancementPreset(nextPreset);
                          }}
                          className="bg-transparent text-[11px] font-medium text-[#F4F7FA] focus:outline-none cursor-pointer max-w-[116px] sm:max-w-[160px] truncate"
                        >
                          {PRESET_LIST.map((presetId) => (
                            <option
                              key={presetId}
                              value={presetId}
                              className="bg-[#0B121B] text-[#F4F7FA]"
                            >
                              {PRESET_CONFIGS[presetId].label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          data-testid="fullscreen-save-rack-btn"
                          onClick={() =>
                            void player.saveTrackEnhancement(
                              activeTrack.id,
                              activePreset
                            )
                          }
                          title="Lock this enhancer shelf for this song"
                          className={`inline-flex items-center gap-1 px-2 h-6 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                            hasSavedRackOnSong
                              ? "bg-[#FF6B4A] text-[#140805]"
                              : "bg-white/[0.08] text-[#F4F7FA] hover:bg-white/[0.15]"
                          }`}
                        >
                          <BookmarkIcon size={11} />
                          <span>{hasSavedRackOnSong ? "Locked" : "Lock"}</span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid="zen-booster-toggle-btn"
                      aria-pressed={isBoosted}
                      onClick={() =>
                        player.setLoudnessBoosterLevel(isBoosted ? 100 : 400)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] ${
                        isBoosted
                          ? "bg-[#FF6B4A] border-[#FF8B6F] text-[#140805]"
                          : "vibe-glass-control text-[#E4ECF2]"
                      }`}
                    >
                      <BoltIcon size={13} />
                      <span>{isBoosted ? "Booster on" : "Booster off"}</span>
                    </button>
                  </div>

                  {/* Visualizer canvas fills remaining Zen stage space */}
                  <div className="flex-1 min-h-[180px] flex flex-col">
                    <Visualizer
                      getAnalyserNode={player.getAnalyserNode}
                      getVisualizerLevels={player.getVisualizerLevels}
                      getCurrentTime={player.getCurrentTime}
                      beatTimestamps={activeTrack.analysis.beatTimestamps}
                      accentColor={feelingColor}
                      feelingMood={feelingMood}
                      songTypePalette={activeSongType}
                      barStyle="mirror-wave"
                      loudnessPercent={loudnessPct}
                      beatImpact={0.75}
                      crossfadeDuration={0.45}
                      visualsEnabled={player.visualsEnabled}
                      isPlaying={player.isPlaying}
                      fullscreen={true}
                    />
                  </div>
                </section>

                {/* Desktop-only inline queue panel; mobile uses Songs drawer */}
                <aside
                  aria-label="Playlist and queue"
                  className="hidden lg:flex lg:col-span-4 min-h-0 h-full flex-col"
                >
                  <QueuePlaylistPanel compact={true} />
                </aside>
              </div>
            </ErrorBoundary>
          ) : activeView === "tracks" ? (
            <ErrorBoundary scopeName="Library">
              <Library uploadInputRef={uploadInputRef} />
            </ErrorBoundary>
          ) : activeView === "mix" ? (
            <ErrorBoundary scopeName="Cut & Mix">
              <MixPartsView
                currentTime={player.currentTime}
                isPlaying={player.isPlaying}
                currentTrackId={activeTrack?.id || null}
                onSeek={player.seek}
                onPlayTrackAt={(trackId, startSec) => {
                  if (activeTrack?.id === trackId) {
                    player.seek(startSec);
                    useStore.getState().setIsPlaying(true);
                  } else {
                    useStore.getState().selectTrack(trackId, true, { startSec });
                  }
                }}
                onTogglePlay={player.togglePlay}
                onTriggerUpload={triggerGlobalUpload}
              />
            </ErrorBoundary>
          ) : (
            <ErrorBoundary scopeName="Player">
              {!activeTrack || tracks.length === 0 ? (
                <div className="min-h-full flex items-center justify-center py-6">
                  <div className="w-full max-w-3xl">
                    <Uploader uploadInputRef={uploadInputRef} />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4 pb-3">
                  {/* Now Playing Stage — preserved .vibe-glass-song styling */}
                  <section
                    aria-label="Now playing stage"
                    data-testid="now-playing-stage"
                    className="vibe-enter relative rounded-2xl vibe-glass-song p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-h-[248px] sm:min-h-[280px] overflow-hidden shrink-0"
                  >
                    {autoplayBlocked && (
                      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70">
                        <button
                          type="button"
                          onClick={async () => {
                            await player.resumeAudioContext();
                            setAutoplayBlocked(false);
                          }}
                          className="inline-flex items-center gap-2 px-5 h-10 rounded-lg text-xs font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] transition-colors"
                        >
                          <VolumeIcon size={15} />
                          <span>Tap to enable audio</span>
                        </button>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
                        <div className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-xl overflow-hidden bg-[#071117]/80 border border-white/[0.12] flex items-center justify-center shrink-0">
                          {heroCover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={heroCover}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <VibeMark size={22} className="opacity-85" />
                          )}
                          <button
                            type="button"
                            onClick={player.togglePlay}
                            aria-label={
                              player.isPlaying
                                ? `Pause ${heroTitle}`
                                : `Play ${heroTitle}`
                            }
                            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/45 transition-colors"
                          >
                            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FF6B4A] text-[#140805] flex items-center justify-center">
                              {player.isPlaying ? (
                                <PauseIcon size={13} />
                              ) : (
                                <PlayIcon size={13} className="ml-0.5" />
                              )}
                            </span>
                          </button>
                        </div>

                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="flex items-center gap-2 min-w-0">
                            <h1
                              data-testid="now-playing-title"
                              className="text-sm sm:text-base font-medium text-[#F4F7FA] truncate leading-5"
                            >
                              {heroTitle}
                            </h1>
                            {player.isPlaying && (
                              <span aria-hidden="true" className="vibe-eq-indicator">
                                <span className="vibe-eq-bar" />
                                <span className="vibe-eq-bar" />
                                <span className="vibe-eq-bar" />
                              </span>
                            )}
                          </div>
                          <p
                            data-testid="now-playing-shelf-status"
                            className="text-[11px] truncate leading-4 mt-0.5 flex items-center gap-1.5"
                          >
                            {lockedShelfLabel ? (
                              <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                                <LockIcon size={10} className="shrink-0" />
                                <span className="truncate">
                                  Locked · {lockedShelfLabel}
                                </span>
                              </span>
                            ) : (
                              <span className="text-[#728094] truncate">
                                {activeSongType.name}
                              </span>
                            )}
                            {player.activeSegments.length > 0 && (
                              <button
                                type="button"
                                data-testid="stage-active-parts-chip"
                                onClick={() =>
                                  void useStore
                                    .getState()
                                    .toggleTrackPartsEnabled(activeTrack.id)
                                }
                                title="Click to disable custom parts and play full song"
                                className="px-1.5 py-0.5 rounded bg-[rgba(255,107,74,0.16)] border border-[rgba(255,107,74,0.4)] text-[10px] text-[#FFA892] whitespace-nowrap shrink-0"
                              >
                                {player.activeSegments.length} cut
                              </button>
                            )}
                            {player.activeMixSession && (
                              <button
                                type="button"
                                data-testid="stage-active-mix-chip"
                                onClick={player.stopActiveMix}
                                title="Playing continuous mix — click to stop mix mode"
                                className="px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/[0.14] text-[10px] text-[#E4ECF2] whitespace-nowrap shrink-0"
                              >
                                Mix: {player.activeMixSession.name}
                              </button>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid="stage-shuffle-btn"
                          aria-pressed={player.zenShuffleEnabled}
                          onClick={player.toggleZenShuffle}
                          title={
                            player.zenShuffleEnabled
                              ? "Shuffle on — next song will be random"
                              : "Turn shuffle on for next song"
                          }
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap active:scale-[0.98] ${
                            player.zenShuffleEnabled
                              ? "bg-[rgba(255,107,74,0.16)] text-[#FFA892] border border-[rgba(255,107,74,0.44)]"
                              : "vibe-glass-control text-[#E4ECF2]"
                          }`}
                        >
                          <ShuffleIcon size={13} className="shrink-0" />
                          <span>Shuffle</span>
                        </button>

                        <button
                          type="button"
                          data-testid="stage-cut-mix-btn"
                          onClick={() => useStore.getState().openMixTab("parts")}
                          className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap active:scale-[0.98]"
                        >
                          <ScissorsIcon
                            size={13}
                            className="text-[#8F9CAD] shrink-0"
                          />
                          <span>Cut</span>
                        </button>

                        <button
                          type="button"
                          data-testid="stage-music-drawer-btn"
                          onClick={() => setIsMusicDrawerOpen(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap active:scale-[0.98]"
                        >
                          <QueueIcon
                            size={13}
                            className="text-[#8F9CAD] shrink-0"
                          />
                          <span>Queue</span>
                        </button>

                        <button
                          type="button"
                          data-testid="stage-fullscreen-vibe-btn"
                          onClick={() => player.setFullscreenVibe(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] transition-colors whitespace-nowrap active:scale-[0.98]"
                        >
                          <ExpandIcon size={13} className="shrink-0" />
                          <span>Zen</span>
                        </button>
                      </div>
                    </div>

                    <Visualizer
                      getAnalyserNode={player.getAnalyserNode}
                      getVisualizerLevels={player.getVisualizerLevels}
                      getCurrentTime={player.getCurrentTime}
                      beatTimestamps={activeTrack.analysis.beatTimestamps}
                      accentColor={feelingColor}
                      feelingMood={feelingMood}
                      songTypePalette={activeSongType}
                      barStyle="mirror-wave"
                      loudnessPercent={loudnessPct}
                      beatImpact={0.75}
                      crossfadeDuration={0.45}
                      visualsEnabled={player.visualsEnabled}
                      isPlaying={player.isPlaying}
                    />
                  </section>

                  <EnhancementPanel
                    enhancement={player.enhancement}
                    playbackSpeed={player.playbackSpeed}
                    analysis={activeTrack.analysis}
                    songTypePalette={activeSongType}
                    isCustomSongType={isCustomSongType}
                    onChange={player.setEnhancement}
                    onSelectPreset={player.selectEnhancementPreset}
                    onToggleEnabled={player.toggleEnhancementEnabled}
                    onSetBoosterLevel={player.setLoudnessBoosterLevel}
                    onPlaybackSpeedChange={player.setPlaybackSpeed}
                  />
                </div>
              )}
            </ErrorBoundary>
          )}
        </main>

        <Player
          currentTrack={activeTrack}
          isPlaying={player.isPlaying}
          currentTime={player.currentTime}
          duration={player.duration}
          playbackSpeed={player.playbackSpeed}
          loopTrack={player.loopTrack}
          shuffleEnabled={player.zenShuffleEnabled}
          abRepeat={player.abRepeat}
          activeSegments={player.activeSegments}
          enhancement={player.enhancement}
          visualsEnabled={player.visualsEnabled}
          isFullscreenVibe={player.isFullscreenVibe}
          onTogglePlay={player.togglePlay}
          onSeek={player.seek}
          onPrev={player.playPrevTrack}
          onNext={player.playNextTrack}
          onToggleShuffle={player.toggleZenShuffle}
          onPlaybackSpeedChange={player.setPlaybackSpeed}
          onToggleLoop={() => player.setLoopTrack(!player.loopTrack)}
          onToggleBooster={player.cycleLoudnessBooster}
          onToggleBars={() =>
            void player.setVisualsEnabled(!player.visualsEnabled)
          }
          onToggleFullscreenVibe={player.toggleFullscreenVibe}
          onOpenMusicDrawer={() => setIsMusicDrawerOpen(true)}
        />

        {!player.isFullscreenVibe && (
          <MobileTabBar onOpenMusicDrawer={() => setIsMusicDrawerOpen(true)} />
        )}

        <MobileMusicDrawer
          open={isMusicDrawerOpen}
          onClose={() => setIsMusicDrawerOpen(false)}
          onTriggerUpload={triggerGlobalUpload}
        />

        <EditMetadataModal />
        <ToastContainer />
      </div>
    </ErrorBoundary>
  );
}

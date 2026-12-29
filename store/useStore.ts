"use client";

import { create } from "zustand";
import {
  deleteTrackFromDB,
  getAllSettingsFromDB,
  getAllTracks,
  getLastSessionFromDB,
  isStorageUnavailable,
  saveLastSessionInDB,
  saveSettingInDB,
  saveTrack,
  StorageQuotaError,
  updateTrackAnalysisInDB,
  updateTrackDeepFieldsInDB,
  updateTrackEnhancementInDB,
  updateTrackMetadataInDB,
  updateTrackPartsInDB,
  updateTrackSongTypeInDB,
} from "../lib/db";
import {
  buildEnhancerRecommendation,
  getSongTypeById,
  resolveSongTypePalette,
} from "../lib/songTypePalettes";
import {
  BOOSTER_LEVELS,
  DEFAULT_ENHANCEMENT,
  DEFAULT_SETTINGS,
  normalizeAnalysis,
  normalizeEnhancement,
} from "../lib/errors";
import { buildPresetEnhancement } from "../lib/presets";
import {
  ABRepeatState,
  ActiveMixSession,
  AppView,
  BarStyleMode,
  BoosterLevel,
  EnhancementSettings,
  FeelingMood,
  MixCrossfadeSec,
  PlaybackSpeed,
  Playlist,
  PresetName,
  SavedMix,
  SongAnalysis,
  Track,
  TrackMetadata,
  TrackPartConfig,
} from "../lib/types";
import {
  normalizeCrossfadeSec,
  normalizeSegments,
  pruneMixTrackIds,
} from "../lib/segments";
import {
  buildZenShuffleDeck,
  popNextZenShuffleTrack,
  reorderArrayItems,
  shuffleArrayItems,
  toggleMoodInSelection,
} from "../lib/libraryFilter";

export interface ToastMessage {
  id: string;
  message: string;
  type: "info" | "error" | "success";
}

interface VibeStoreState {
  tracks: Track[];
  isHydrated: boolean;
  storageUnavailable: boolean;

  activeView: AppView;
  mixSubTab: "parts" | "merge";
  isFullscreenVibe: boolean;
  zenShuffleEnabled: boolean;
  zenShuffleDeck: string[];
  visualsEnabled: boolean;
  barStyle: BarStyleMode;

  playlists: Playlist[];
  savedMixes: SavedMix[];
  activeMixSession: ActiveMixSession | null;
  upNextQueue: string[];
  activePlaylistId: string | null;

  isAnalyzing: boolean;
  analyzingFileName: string | null;

  currentTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  restoredPosition: number | null;
  duration: number;
  volume: number;
  playbackSpeed: PlaybackSpeed;
  loopTrack: boolean;
  abRepeat: ABRepeatState;
  autoplayBlocked: boolean;

  enhancement: EnhancementSettings;

  editingTrackId: string | null;
  librarySearchQuery: string;
  selectedMoods: FeelingMood[];
  toasts: ToastMessage[];

  hydrateFromDB: () => Promise<void>;
  setActiveView: (view: AppView) => void;
  setMixSubTab: (tab: "parts" | "merge") => void;
  openMixTab: (tab: "parts" | "merge") => void;
  setFullscreenVibe: (fullscreen: boolean) => void;
  toggleFullscreenVibe: () => void;
  toggleZenShuffle: () => void;
  setVisualsEnabled: (enabled: boolean) => Promise<void>;
  setBarStyle: (style: BarStyleMode) => Promise<void>;
  setAnalyzingState: (isAnalyzing: boolean, fileName?: string | null) => void;

  addTrack: (
    track: Track,
    options?: { selectAsCurrent?: boolean; switchToPlayer?: boolean }
  ) => Promise<boolean>;
  setTrackApiAnalyzing: (trackId: string, apiAnalyzing: boolean) => void;
  updateTrackAnalysis: (trackId: string, analysis: SongAnalysis) => Promise<void>;
  updateTrackDeepAnalysis: (
    trackId: string,
    patch: {
      analysis?: Partial<SongAnalysis>;
      metadata?: Partial<TrackMetadata>;
    }
  ) => Promise<void>;
  removeTrack: (trackId: string) => Promise<void>;
  updateTrackMetadata: (
    trackId: string,
    metadata: TrackMetadata
  ) => Promise<void>;

  // Queue & Playlist Actions
  playNextInQueue: (trackId: string) => void;
  addToQueue: (trackId: string) => void;
  removeFromQueue: (queueIndex: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  createPlaylist: (
    name: string,
    initialTrackIds?: string | string[],
    selectAfterCreate?: boolean
  ) => Playlist | null;
  renamePlaylist: (playlistId: string, newName: string) => boolean;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  toggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTracks: (
    playlistId: string,
    fromIndex: number,
    toIndex: number
  ) => void;
  playPlaylist: (
    playlistId: string,
    options?: { shuffle?: boolean }
  ) => void;
  queuePlaylist: (playlistId: string) => void;
  playTracksList: (
    trackIds: string[],
    label?: string,
    options?: { shuffle?: boolean }
  ) => void;
  setActivePlaylistId: (playlistId: string | null) => void;

  selectTrack: (
    trackId: string,
    autoPlay?: boolean,
    options?: {
      switchToPlayer?: boolean;
      keepMixSession?: boolean;
      startSec?: number;
    }
  ) => void;
  setTrackParts: (
    trackId: string,
    customParts: TrackPartConfig | null,
    silent?: boolean
  ) => Promise<void>;
  toggleTrackPartsEnabled: (trackId: string) => Promise<void>;
  clearTrackParts: (trackId: string) => Promise<void>;
  saveMix: (
    name: string,
    trackIds: string[],
    crossfadeSec: MixCrossfadeSec,
    respectParts: boolean
  ) => SavedMix | null;
  updateMix: (
    mixId: string,
    patch: {
      name?: string;
      trackIds?: string[];
      crossfadeSec?: MixCrossfadeSec;
      respectParts?: boolean;
    }
  ) => SavedMix | null;
  deleteMix: (mixId: string) => void;
  playMix: (mixId: string, options?: { switchToPlayer?: boolean }) => void;
  stopActiveMix: () => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTime: (t: number) => void;
  clearRestoredPosition: () => void;
  setDuration: (d: number) => void;
  setVolume: (v: number) => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  setLoopTrack: (loop: boolean) => void;
  setABPointA: (t: number) => void;
  setABPointB: (t: number) => void;
  clearABRepeat: () => void;
  setAutoplayBlocked: (blocked: boolean) => void;
  advanceToNextTrack: () => Track | null;
  stepToPrevTrack: () => Track | null;

  setEnhancement: (patch: Partial<EnhancementSettings>) => void;
  selectEnhancementPreset: (preset: PresetName) => void;
  applySmartOptimalEnhancement: () => void;
  saveTrackEnhancement: (
    trackId?: string,
    presetOverride?: PresetName
  ) => Promise<void>;
  clearTrackEnhancement: (trackId?: string) => Promise<void>;
  setTrackSongType: (
    trackId: string,
    songTypeId: string | null,
    silent?: boolean
  ) => Promise<void>;
  toggleEnhancementEnabled: () => void;
  toggleAbOriginal: () => void;
  setLoudnessBoosterLevel: (level: BoosterLevel) => void;
  cycleLoudnessBooster: () => void;
  toggleLoudness200: () => void;

  setEditingTrackId: (trackId: string | null) => void;
  setLibrarySearchQuery: (q: string) => void;
  toggleMoodFilter: (mood: FeelingMood) => void;
  clearMoodFilters: () => void;
  persistSessionSnapshot: () => Promise<void>;
  addToast: (
    message: string,
    type?: "info" | "error" | "success",
    durationMs?: number
  ) => void;
  dismissToast: (id: string) => void;
}

let hydrationInFlight: Promise<void> | null = null;

function applyAutoVibeEnhancement(
  track: Track,
  current: EnhancementSettings
): EnhancementSettings {
  const { palette, isCustom } = resolveSongTypePalette(
    track.customSongTypeId || track.analysis.songTypeId,
    track.analysis,
    track.metadata
  );
  const rec = buildEnhancerRecommendation(track.analysis, palette, isCustom);
  const targetPreset: PresetName =
    rec.presetId && rec.presetId !== "auto"
      ? rec.presetId
      : track.analysis.recommendedPreset &&
        track.analysis.recommendedPreset !== "auto"
      ? track.analysis.recommendedPreset
      : "vibe-max";
  return normalizeEnhancement(
    buildPresetEnhancement(
      targetPreset,
      { ...current, enabled: true, autoVibeEnabled: true, abBypassOriginal: false },
      track.analysis
    )
  );
}

export const useStore = create<VibeStoreState>((set, get) => ({
  tracks: [],
  isHydrated: false,
  storageUnavailable: false,

  activeView: "player",
  isFullscreenVibe: false,
  zenShuffleEnabled: false,
  zenShuffleDeck: [],
  visualsEnabled: DEFAULT_SETTINGS.visualsEnabled,
  barStyle: DEFAULT_SETTINGS.barStyle,

  playlists: [],
  savedMixes: [],
  activeMixSession: null,
  upNextQueue: [],
  activePlaylistId: null,
  mixSubTab: "parts",

  isAnalyzing: false,
  analyzingFileName: null,

  currentTrackId: null,
  isPlaying: false,
  currentTime: 0,
  restoredPosition: null,
  duration: 0,
  volume: 1,
  playbackSpeed: 1,
  loopTrack: false,
  abRepeat: { a: null, b: null, active: false },
  autoplayBlocked: false,

  enhancement: { ...DEFAULT_ENHANCEMENT },

  editingTrackId: null,
  librarySearchQuery: "",
  selectedMoods: [],
  toasts: [],

  hydrateFromDB: async () => {
    if (get().isHydrated) return;
    if (hydrationInFlight) {
      await hydrationInFlight;
      return;
    }

    hydrationInFlight = (async () => {
      try {
        const [dbTracks, settings, lastSession] = await Promise.all([
          getAllTracks(),
          getAllSettingsFromDB(),
          getLastSessionFromDB(),
        ]);

        const current = get();
        // Merge any tracks already added in-memory before hydration finished
        const seenTrackIds = new Set(current.tracks.map((t) => t.id));
        const mergedTracks = [
          ...current.tracks,
          ...dbTracks.filter((t) => !seenTrackIds.has(t.id)),
        ];

        const restoredTrack = lastSession
          ? mergedTracks.find((t) => t.id === lastSession.trackId) || null
          : null;
        const alreadyHasCurrent = Boolean(
          current.currentTrackId &&
            mergedTracks.some((t) => t.id === current.currentTrackId)
        );
        const initialTrack = alreadyHasCurrent
          ? mergedTracks.find((t) => t.id === current.currentTrackId) || null
          : restoredTrack || mergedTracks[0] || null;
        const safeRestoredDur =
          restoredTrack && Number.isFinite(restoredTrack.duration)
            ? Math.max(0, restoredTrack.duration)
            : 0;
        const restoredPos =
          !alreadyHasCurrent &&
          restoredTrack &&
          Number.isFinite(lastSession?.position)
            ? Math.max(0, Math.min(safeRestoredDur, lastSession!.position))
            : null;

        let enhancement = settings.enhancement;
        if (initialTrack?.customEnhancement) {
          enhancement = normalizeEnhancement(initialTrack.customEnhancement);
        } else if (
          initialTrack &&
          (enhancement.autoVibeEnabled ?? enhancement.preset === "auto")
        ) {
          enhancement = applyAutoVibeEnhancement(initialTrack, enhancement);
        }

        const validTrackIds = new Set(mergedTracks.map((t) => t.id));
        const seenPlIds = new Set(current.playlists.map((p) => p.id));
        const mergedPlaylists = [
          ...current.playlists,
          ...(settings.playlists || []).filter((p) => !seenPlIds.has(p.id)),
        ].map((pl) => ({
          ...pl,
          trackIds: pl.trackIds.filter((id) => validTrackIds.has(id)),
        }));

        const seenMixIds = new Set(current.savedMixes.map((m) => m.id));
        const mergedMixes = [
          ...current.savedMixes,
          ...(settings.savedMixes || []).filter((m) => !seenMixIds.has(m.id)),
        ].map((m) => ({
          ...m,
          trackIds: pruneMixTrackIds(m.trackIds, validTrackIds),
        }));

        const cleanQueue = (
          current.upNextQueue.length > 0
            ? current.upNextQueue
            : settings.upNextQueue || []
        ).filter((id) => validTrackIds.has(id));

        const preferredActivePl =
          current.activePlaylistId ?? settings.activePlaylistId;
        const validActivePlaylistId =
          preferredActivePl &&
          mergedPlaylists.some((p) => p.id === preferredActivePl)
            ? preferredActivePl
            : null;

        set({
          tracks: mergedTracks,
          storageUnavailable: isStorageUnavailable(),
          isHydrated: true,
          visualsEnabled: settings.visualsEnabled,
          barStyle: settings.barStyle,
          enhancement,
          playlists: mergedPlaylists,
          savedMixes: mergedMixes,
          upNextQueue: cleanQueue,
          activePlaylistId: validActivePlaylistId,
          currentTrackId: initialTrack ? initialTrack.id : null,
          duration: initialTrack ? initialTrack.duration : 0,
          currentTime: alreadyHasCurrent
            ? current.currentTime
            : restoredPos ?? 0,
          restoredPosition: alreadyHasCurrent
            ? current.restoredPosition
            : restoredPos,
          isPlaying: alreadyHasCurrent ? current.isPlaying : false,
        });
      } catch {
        set({
          isHydrated: true,
          storageUnavailable: isStorageUnavailable(),
        });
      } finally {
        hydrationInFlight = null;
      }
    })();

    await hydrationInFlight;
  },

  setActiveView: (activeView) => set({ activeView }),

  setMixSubTab: (mixSubTab) => set({ mixSubTab }),

  openMixTab: (tab) =>
    set({
      activeView: "mix",
      mixSubTab: tab,
      isFullscreenVibe: false,
    }),

  setFullscreenVibe: (isFullscreenVibe) => {
    set({ isFullscreenVibe });
    if (
      typeof document !== "undefined" &&
      typeof navigator !== "undefined" &&
      !navigator.webdriver
    ) {
      if (isFullscreenVibe) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
  },

  toggleFullscreenVibe: () => {
    const next = !get().isFullscreenVibe;
    get().setFullscreenVibe(next);
  },

  toggleZenShuffle: () => {
    const {
      zenShuffleEnabled,
      tracks,
      playlists,
      activePlaylistId,
      currentTrackId,
    } = get();

    if (zenShuffleEnabled) {
      set({
        zenShuffleEnabled: false,
        zenShuffleDeck: [],
      });
      get().addToast("Shuffle off", "info", 1800);
      return;
    }

    const activePl = activePlaylistId
      ? playlists.find((p) => p.id === activePlaylistId) || null
      : null;
    const validIds = new Set(tracks.map((t) => t.id));
    const poolIds =
      activePl && activePl.trackIds.length > 0
        ? activePl.trackIds.filter((id) => validIds.has(id))
        : tracks.map((t) => t.id);

    if (poolIds.length < 2) {
      get().addToast("Add at least 2 songs to shuffle", "info", 2200);
      return;
    }

    const freshDeck = buildZenShuffleDeck(poolIds, currentTrackId);
    set({
      zenShuffleEnabled: true,
      zenShuffleDeck: freshDeck,
    });
    get().addToast("Shuffle on — next song will be random", "success", 2000);
  },

  setVisualsEnabled: async (visualsEnabled) => {
    set({ visualsEnabled });
    await saveSettingInDB("visualsEnabled", visualsEnabled);
  },

  setBarStyle: async (barStyle) => {
    set({ barStyle });
    await saveSettingInDB("barStyle", barStyle);
  },

  setAnalyzingState: (isAnalyzing, fileName = null) =>
    set({
      isAnalyzing,
      analyzingFileName: fileName,
    }),

  addTrack: async (track, options) => {
    const selectAsCurrent = options?.selectAsCurrent ?? true;
    const switchToPlayer = options?.switchToPlayer ?? false;
    try {
      await saveTrack(track);
    } catch (err) {
      if (err instanceof StorageQuotaError) {
        get().addToast("Storage full — delete an older track first", "error");
        return false;
      }
      get().addToast("Could not save track to browser storage.", "error");
      return false;
    }

    const { tracks, enhancement, currentTrackId, activeView } = get();
    const filtered = tracks.filter((t) => t.id !== track.id);
    const nextTracks = [track, ...filtered];
    const shouldSelect = selectAsCurrent || !currentTrackId;

    if (!shouldSelect) {
      set({
        tracks: nextTracks,
        storageUnavailable: isStorageUnavailable(),
      });
      return true;
    }

    const nextEnhancement =
      enhancement.autoVibeEnabled ?? enhancement.preset === "auto"
        ? applyAutoVibeEnhancement(track, enhancement)
        : enhancement;

    set({
      tracks: nextTracks,
      storageUnavailable: isStorageUnavailable(),
      currentTrackId: track.id,
      duration: track.duration,
      currentTime: 0,
      restoredPosition: null,
      playbackSpeed: 1,
      abRepeat: { a: null, b: null, active: false },
      activeView: switchToPlayer ? "player" : activeView,
      enhancement: nextEnhancement,
    });
    return true;
  },

  setTrackApiAnalyzing: (trackId, apiAnalyzing) =>
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId
          ? {
              ...t,
              analysis: {
                ...t.analysis,
                apiAnalyzing,
                ...(apiAnalyzing ? { apiError: null } : {}),
              },
            }
          : t
      ),
    })),

  updateTrackAnalysis: async (trackId, analysis) => {
    const updated = await updateTrackAnalysisInDB(trackId, analysis);
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? updated || { ...t, analysis } : t
      ),
    }));
  },

  updateTrackDeepAnalysis: async (trackId, patch) => {
    const existing = get().tracks.find((t) => t.id === trackId);
    if (!existing) return;

    const mergedMetadata: TrackMetadata = {
      ...existing.metadata,
      ...patch.metadata,
      title: patch.metadata?.title || existing.metadata.title || existing.name,
    };

    const mergedAnalysis: SongAnalysis = normalizeAnalysis(
      {
        ...existing.analysis,
        ...patch.analysis,
      },
      existing.duration
    );

    const saved = await updateTrackDeepFieldsInDB(trackId, {
      analysis: mergedAnalysis,
      metadata: mergedMetadata,
    });

    const finalTrack: Track = saved || {
      ...existing,
      name: mergedMetadata.title || existing.name,
      metadata: mergedMetadata,
      analysis: mergedAnalysis,
    };

    set((state) => {
      const nextState: Partial<VibeStoreState> = {
        tracks: state.tracks.map((t) => (t.id === trackId ? finalTrack : t)),
      };
      if (
        state.currentTrackId === trackId &&
        !finalTrack.customEnhancement &&
        (state.enhancement.autoVibeEnabled ??
          state.enhancement.preset === "auto")
      ) {
        nextState.enhancement = applyAutoVibeEnhancement(
          finalTrack,
          state.enhancement
        );
      }
      return nextState;
    });
  },

  removeTrack: async (trackId) => {
    await deleteTrackFromDB(trackId);
    const {
      tracks,
      currentTrackId,
      duration,
      isPlaying,
      isFullscreenVibe,
      abRepeat,
      upNextQueue,
      playlists,
      savedMixes,
      activeMixSession,
    } = get();
    const nextTracks = tracks.filter((t) => t.id !== trackId);
    const nextQueue = upNextQueue.filter((id) => id !== trackId);
    const nextPlaylists = playlists.map((pl) => ({
      ...pl,
      trackIds: pl.trackIds.filter((id) => id !== trackId),
    }));
    const nextSavedMixes = savedMixes.map((mix) => ({
      ...mix,
      trackIds: mix.trackIds.filter((id) => id !== trackId),
    }));
    const nextActiveMix = activeMixSession
      ? (() => {
          const remaining = activeMixSession.trackIds.filter((id) => id !== trackId);
          if (remaining.length === 0) return null;
          return {
            ...activeMixSession,
            trackIds: remaining,
            currentIndex: Math.min(activeMixSession.currentIndex, remaining.length - 1),
          };
        })()
      : null;

    let nextCurrentId = currentTrackId;
    let nextDuration = duration;
    let nextPlaying = isPlaying;

    if (currentTrackId === trackId) {
      const fallback = nextTracks[0] || null;
      nextCurrentId = fallback ? fallback.id : null;
      nextDuration = fallback ? fallback.duration : 0;
      nextPlaying = false;
    }

    set({
      tracks: nextTracks,
      upNextQueue: nextQueue,
      playlists: nextPlaylists,
      savedMixes: nextSavedMixes,
      activeMixSession: nextActiveMix,
      currentTrackId: nextCurrentId,
      duration: nextDuration,
      isPlaying: nextPlaying,
      isFullscreenVibe: nextTracks.length === 0 ? false : isFullscreenVibe,
      abRepeat:
        currentTrackId === trackId
          ? { a: null, b: null, active: false }
          : abRepeat,
    });

    void saveSettingInDB("upNextQueue", nextQueue);
    void saveSettingInDB("playlists", nextPlaylists);
    void saveSettingInDB("savedMixes", nextSavedMixes);
    get().addToast("Song deleted", "info", 2200);
  },

  updateTrackMetadata: async (trackId, metadata) => {
    try {
      const updated = await updateTrackMetadataInDB(trackId, metadata);
      if (!updated) return;
      set((state) => ({
        tracks: state.tracks.map((t) => (t.id === trackId ? updated : t)),
      }));
      get().addToast("Song info updated", "success", 2200);
    } catch (err) {
      if (err instanceof StorageQuotaError) {
        get().addToast("Storage full — delete a track first", "error");
      }
    }
  },

  // Queue & Playlist Actions
  playNextInQueue: (trackId) => {
    const { tracks, currentTrackId, upNextQueue } = get();
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;

    const title = target.metadata?.title || target.name;
    if (!currentTrackId) {
      get().selectTrack(trackId, true);
      get().addToast(`Now playing: ${title}`, "success", 2200);
      return;
    }

    const withoutDup = upNextQueue.filter((id) => id !== trackId);
    const nextQueue = [trackId, ...withoutDup];
    set({ upNextQueue: nextQueue });
    void saveSettingInDB("upNextQueue", nextQueue);
    get().addToast(`Playing next: ${title}`, "success", 2400);
  },

  addToQueue: (trackId) => {
    const { tracks, currentTrackId, upNextQueue } = get();
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;

    const title = target.metadata?.title || target.name;
    if (!currentTrackId) {
      get().selectTrack(trackId, true);
      get().addToast(`Now playing: ${title}`, "success", 2200);
      return;
    }

    const nextQueue = [...upNextQueue, trackId];
    set({ upNextQueue: nextQueue });
    void saveSettingInDB("upNextQueue", nextQueue);
    get().addToast(
      `Added to queue (#${nextQueue.length}): ${title}`,
      "success",
      2400
    );
  },

  removeFromQueue: (queueIndex) => {
    const { upNextQueue } = get();
    if (queueIndex < 0 || queueIndex >= upNextQueue.length) return;
    const nextQueue = upNextQueue.filter((_, idx) => idx !== queueIndex);
    set({ upNextQueue: nextQueue });
    void saveSettingInDB("upNextQueue", nextQueue);
  },

  reorderQueue: (fromIndex, toIndex) => {
    const { upNextQueue } = get();
    const nextQueue = reorderArrayItems(upNextQueue, fromIndex, toIndex);
    if (nextQueue === upNextQueue) return;
    set({ upNextQueue: nextQueue });
    void saveSettingInDB("upNextQueue", nextQueue);
  },

  clearQueue: () => {
    set({ upNextQueue: [] });
    void saveSettingInDB("upNextQueue", []);
    get().addToast("Up Next queue cleared", "info", 1800);
  },

  createPlaylist: (name, initialTrackIds, selectAfterCreate = true) => {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) {
      get().addToast("Enter a playlist name first", "error", 2000);
      return null;
    }
    const existing = get().playlists;
    const validIds = new Set(get().tracks.map((t) => t.id));
    const seedIds = Array.isArray(initialTrackIds)
      ? Array.from(new Set(initialTrackIds.filter((id) => validIds.has(id))))
      : initialTrackIds && validIds.has(initialTrackIds)
      ? [initialTrackIds]
      : [];

    const newPlaylist: Playlist = {
      id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      trackIds: seedIds,
      createdAt: Date.now(),
    };
    const nextPlaylists = [newPlaylist, ...existing];
    const nextActiveId = selectAfterCreate
      ? newPlaylist.id
      : get().activePlaylistId;
    set({ playlists: nextPlaylists, activePlaylistId: nextActiveId });
    void saveSettingInDB("playlists", nextPlaylists);
    void saveSettingInDB("activePlaylistId", nextActiveId);
    get().addToast(
      seedIds.length > 0
        ? `Created "${cleanName}" (${seedIds.length} ${
            seedIds.length === 1 ? "song" : "songs"
          })`
        : `Created playlist "${cleanName}"`,
      "success",
      2200
    );
    return newPlaylist;
  },

  renamePlaylist: (playlistId, newName) => {
    const cleanName = newName.trim().slice(0, 60);
    if (!cleanName) {
      get().addToast("Playlist name cannot be empty", "error", 2000);
      return false;
    }
    const { playlists } = get();
    const target = playlists.find((p) => p.id === playlistId);
    if (!target) return false;
    if (target.name === cleanName) return true;
    const nextPlaylists = playlists.map((p) =>
      p.id === playlistId ? { ...p, name: cleanName } : p
    );
    set({ playlists: nextPlaylists });
    void saveSettingInDB("playlists", nextPlaylists);
    get().addToast(`Renamed playlist to "${cleanName}"`, "success", 2000);
    return true;
  },

  deletePlaylist: (playlistId) => {
    const { playlists, activePlaylistId } = get();
    const target = playlists.find((p) => p.id === playlistId);
    const nextPlaylists = playlists.filter((p) => p.id !== playlistId);
    const nextActive =
      activePlaylistId === playlistId ? null : activePlaylistId;
    set({ playlists: nextPlaylists, activePlaylistId: nextActive });
    void saveSettingInDB("playlists", nextPlaylists);
    void saveSettingInDB("activePlaylistId", nextActive);
    if (target) {
      get().addToast(`Deleted playlist "${target.name}"`, "info", 2000);
    }
  },

  addTrackToPlaylist: (playlistId, trackId) => {
    const { playlists, tracks } = get();
    const track = tracks.find((t) => t.id === trackId);
    const targetPl = playlists.find((p) => p.id === playlistId);
    if (!track || !targetPl) return;

    if (targetPl.trackIds.includes(trackId)) {
      get().addToast(`Already in "${targetPl.name}"`, "info", 1800);
      return;
    }

    const nextPlaylists = playlists.map((p) =>
      p.id === playlistId
        ? { ...p, trackIds: [...p.trackIds, trackId] }
        : p
    );
    set({ playlists: nextPlaylists });
    void saveSettingInDB("playlists", nextPlaylists);
    get().addToast(
      `Added "${track.metadata?.title || track.name}" to "${targetPl.name}"`,
      "success",
      2000
    );
  },

  removeTrackFromPlaylist: (playlistId, trackId) => {
    const { playlists, tracks } = get();
    const targetPl = playlists.find((p) => p.id === playlistId);
    if (!targetPl) return;
    const track = tracks.find((t) => t.id === trackId);
    const nextPlaylists = playlists.map((p) =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
        : p
    );
    set({ playlists: nextPlaylists });
    void saveSettingInDB("playlists", nextPlaylists);
    if (track) {
      get().addToast(
        `Removed "${track.metadata?.title || track.name}" from "${targetPl.name}"`,
        "info",
        1800
      );
    }
  },

  toggleTrackInPlaylist: (playlistId, trackId) => {
    const pl = get().playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    if (pl.trackIds.includes(trackId)) {
      get().removeTrackFromPlaylist(playlistId, trackId);
    } else {
      get().addTrackToPlaylist(playlistId, trackId);
    }
  },

  reorderPlaylistTracks: (playlistId, fromIndex, toIndex) => {
    const { playlists } = get();
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const nextIds = reorderArrayItems(pl.trackIds, fromIndex, toIndex);
    if (nextIds === pl.trackIds) return;
    const nextPlaylists = playlists.map((p) =>
      p.id === playlistId ? { ...p, trackIds: nextIds } : p
    );
    set({ playlists: nextPlaylists });
    void saveSettingInDB("playlists", nextPlaylists);
  },

  playPlaylist: (playlistId, options) => {
    const { playlists, tracks } = get();
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const validSet = new Set(tracks.map((t) => t.id));
    const validIds = pl.trackIds.filter((id) => validSet.has(id));
    if (validIds.length === 0) {
      get().addToast(`Playlist "${pl.name}" is empty — add songs first`, "info");
      return;
    }
    const orderedIds = options?.shuffle
      ? shuffleArrayItems(validIds)
      : validIds;
    const [firstId, ...restIds] = orderedIds;
    set({ activePlaylistId: playlistId, upNextQueue: restIds });
    void saveSettingInDB("activePlaylistId", playlistId);
    void saveSettingInDB("upNextQueue", restIds);
    get().selectTrack(firstId, true);
    get().addToast(
      options?.shuffle
        ? `Shuffling "${pl.name}" (${orderedIds.length} songs)`
        : `Playing "${pl.name}" (${orderedIds.length} songs)`,
      "success",
      2200
    );
  },

  queuePlaylist: (playlistId) => {
    const { playlists, tracks, upNextQueue } = get();
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const validSet = new Set(tracks.map((t) => t.id));
    const validIds = pl.trackIds.filter((id) => validSet.has(id));
    if (validIds.length === 0) {
      get().addToast(`Playlist "${pl.name}" has no songs yet`, "info");
      return;
    }
    const nextQueue = [...upNextQueue, ...validIds];
    set({ upNextQueue: nextQueue });
    void saveSettingInDB("upNextQueue", nextQueue);
    get().addToast(`Queued ${validIds.length} songs from "${pl.name}"`, "success");
  },

  playTracksList: (trackIds, label = "Selection", options) => {
    const { tracks } = get();
    const validSet = new Set(tracks.map((t) => t.id));
    const validIds = trackIds.filter((id) => validSet.has(id));
    if (validIds.length === 0) return;
    const orderedIds = options?.shuffle
      ? shuffleArrayItems(validIds)
      : validIds;
    const [firstId, ...restIds] = orderedIds;
    set({ upNextQueue: restIds });
    void saveSettingInDB("upNextQueue", restIds);
    get().selectTrack(firstId, true);
    get().addToast(
      options?.shuffle
        ? `Shuffling ${label} (${orderedIds.length} songs)`
        : `Playing ${label} (${orderedIds.length} songs)`,
      "success",
      2200
    );
  },

  setActivePlaylistId: (activePlaylistId) => {
    set({ activePlaylistId });
    void saveSettingInDB("activePlaylistId", activePlaylistId);
  },

  selectTrack: (trackId, autoPlay = true, options) => {
    const { tracks, enhancement, activeView, activeMixSession } = get();
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;

    const nextEnh = target.customEnhancement
      ? normalizeEnhancement(target.customEnhancement)
      : enhancement.autoVibeEnabled ?? enhancement.preset === "auto"
      ? applyAutoVibeEnhancement(target, enhancement)
      : enhancement;

    const safeStart =
      typeof options?.startSec === "number" &&
      Number.isFinite(options.startSec) &&
      options.startSec > 0
        ? Math.min(target.duration, options.startSec)
        : 0;

    set({
      currentTrackId: target.id,
      duration: target.duration,
      currentTime: safeStart,
      restoredPosition: safeStart > 0 ? safeStart : null,
      isPlaying: autoPlay,
      playbackSpeed: 1,
      abRepeat: { a: null, b: null, active: false },
      activeView: options?.switchToPlayer ? "player" : activeView,
      activeMixSession: options?.keepMixSession ? activeMixSession : null,
      enhancement: nextEnh,
    });
  },

  setTrackParts: async (trackId, customParts, silent = false) => {
    const { tracks } = get();
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;

    const cleanParts: TrackPartConfig | null = customParts
      ? {
          enabled: Boolean(customParts.enabled),
          segments: normalizeSegments(customParts.segments, target.duration),
        }
      : null;

    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, customParts: cleanParts } : t
      ),
    }));

    await updateTrackPartsInDB(trackId, cleanParts);

    if (!silent) {
      const enabledCount = cleanParts?.segments.filter((s) => s.enabled).length ?? 0;
      get().addToast(
        cleanParts?.enabled && enabledCount > 0
          ? `Saved ${enabledCount} active ${enabledCount === 1 ? "part" : "parts"}`
          : "Custom song parts updated",
        "success",
        1800
      );
    }
  },

  toggleTrackPartsEnabled: async (trackId) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target?.customParts) return;
    const nextEnabled = !target.customParts.enabled;
    await get().setTrackParts(
      trackId,
      { ...target.customParts, enabled: nextEnabled },
      true
    );
    get().addToast(
      nextEnabled ? "Selected parts enabled" : "Playing full song",
      "info",
      1800
    );
  },

  clearTrackParts: async (trackId) => {
    await get().setTrackParts(trackId, null, true);
    get().addToast("Custom song parts cleared", "info", 1800);
  },

  saveMix: (name, trackIds, crossfadeSec, respectParts) => {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) {
      get().addToast("Enter a mix name first", "error", 2000);
      return null;
    }
    const validSet = new Set(get().tracks.map((t) => t.id));
    const prunedIds = pruneMixTrackIds(trackIds, validSet);
    if (prunedIds.length === 0) {
      get().addToast("Add at least one song to the mix", "error", 2000);
      return null;
    }
    const newMix: SavedMix = {
      id: `mix_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      trackIds: prunedIds,
      crossfadeSec: normalizeCrossfadeSec(crossfadeSec),
      respectParts: Boolean(respectParts),
      createdAt: Date.now(),
    };
    const nextMixes = [newMix, ...get().savedMixes];
    set({ savedMixes: nextMixes });
    void saveSettingInDB("savedMixes", nextMixes);
    get().addToast(
      `Saved mix "${cleanName}" (${prunedIds.length} ${prunedIds.length === 1 ? "song" : "songs"})`,
      "success",
      2200
    );
    return newMix;
  },

  updateMix: (mixId, patch) => {
    const validSet = new Set(get().tracks.map((t) => t.id));
    let updated: SavedMix | null = null;
    const nextMixes = get().savedMixes.map((mix) => {
      if (mix.id !== mixId) return mix;
      const cleanName =
        typeof patch.name === "string"
          ? patch.name.trim().slice(0, 60) || mix.name
          : mix.name;
      const nextIds = Array.isArray(patch.trackIds)
        ? pruneMixTrackIds(patch.trackIds, validSet)
        : mix.trackIds;
      updated = {
        ...mix,
        name: cleanName,
        trackIds: nextIds.length > 0 ? nextIds : mix.trackIds,
        crossfadeSec:
          patch.crossfadeSec !== undefined
            ? normalizeCrossfadeSec(patch.crossfadeSec)
            : mix.crossfadeSec,
        respectParts:
          patch.respectParts !== undefined
            ? Boolean(patch.respectParts)
            : mix.respectParts,
      };
      return updated;
    });
    if (!updated) return null;
    set({ savedMixes: nextMixes });
    void saveSettingInDB("savedMixes", nextMixes);
    get().addToast(`Updated mix "${(updated as SavedMix).name}"`, "success", 2000);
    return updated;
  },

  deleteMix: (mixId) => {
    const { savedMixes, activeMixSession } = get();
    const target = savedMixes.find((m) => m.id === mixId);
    const nextMixes = savedMixes.filter((m) => m.id !== mixId);
    set({
      savedMixes: nextMixes,
      activeMixSession: activeMixSession?.mixId === mixId ? null : activeMixSession,
    });
    void saveSettingInDB("savedMixes", nextMixes);
    if (target) {
      get().addToast(`Deleted mix "${target.name}"`, "info", 1800);
    }
  },

  playMix: (mixId, options) => {
    const { savedMixes, tracks } = get();
    const mix = savedMixes.find((m) => m.id === mixId);
    if (!mix) return;
    const validSet = new Set(tracks.map((t) => t.id));
    const validIds = pruneMixTrackIds(mix.trackIds, validSet);
    if (validIds.length === 0) {
      get().addToast(`Mix "${mix.name}" has no available songs`, "error", 2200);
      return;
    }
    const session: ActiveMixSession = {
      mixId: mix.id,
      name: mix.name,
      crossfadeSec: mix.crossfadeSec,
      respectParts: mix.respectParts,
      trackIds: validIds,
      currentIndex: 0,
    };
    set({
      activeMixSession: session,
      upNextQueue: validIds.slice(1),
    });
    void saveSettingInDB("upNextQueue", validIds.slice(1));
    get().selectTrack(validIds[0], true, {
      switchToPlayer: options?.switchToPlayer ?? false,
      keepMixSession: true,
    });
    get().addToast(
      `Playing mix "${mix.name}" (${validIds.length} ${validIds.length === 1 ? "song" : "songs"})`,
      "success",
      2200
    );
  },

  stopActiveMix: () => {
    set({ activeMixSession: null });
    get().addToast("Mix mode stopped", "info", 1600);
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentTime: (currentTime) =>
    set({
      currentTime:
        Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0,
    }),
  clearRestoredPosition: () => set({ restoredPosition: null }),
  setDuration: (duration) =>
    set({
      duration: Number.isFinite(duration) && duration >= 0 ? duration : 0,
    }),
  // Volume is permanently kept at full (1.0)
  setVolume: () => set({ volume: 1 }),
  setPlaybackSpeed: (playbackSpeed) => {
    const valid =
      playbackSpeed === 0.75 ||
      playbackSpeed === 1 ||
      playbackSpeed === 1.25 ||
      playbackSpeed === 1.5 ||
      playbackSpeed === 2
        ? playbackSpeed
        : 1;
    set({ playbackSpeed: valid });
  },
  setLoopTrack: (loopTrack) => set({ loopTrack }),

  setABPointA: (t) => {
    const clamped = Math.max(0, Number(t.toFixed(2)));
    set({ abRepeat: { a: clamped, b: null, active: false } });
    get().addToast(`Loop point A set at ${Math.floor(clamped)}s`, "info", 1800);
  },

  setABPointB: (t) => {
    const { abRepeat } = get();
    const pointA = abRepeat.a ?? 0;
    const pointB = Math.max(pointA + 0.5, Number(t.toFixed(2)));
    set({ abRepeat: { a: pointA, b: pointB, active: true } });
    get().addToast(
      `A-B Loop (${Math.floor(pointA)}s – ${Math.floor(pointB)}s)`,
      "success",
      2200
    );
  },

  clearABRepeat: () => set({ abRepeat: { a: null, b: null, active: false } }),
  setAutoplayBlocked: (autoplayBlocked) => set({ autoplayBlocked }),

  advanceToNextTrack: () => {
    const {
      tracks,
      currentTrackId,
      upNextQueue,
      playlists,
      activePlaylistId,
      activeMixSession,
      zenShuffleEnabled,
      zenShuffleDeck,
    } = get();
    if (tracks.length === 0) return null;

    const trackMap = new Map(tracks.map((t) => [t.id, t]));

    // 0. If playing a saved continuous mix, advance strictly in mix order
    if (activeMixSession && activeMixSession.trackIds.length > 0) {
      const validIds = activeMixSession.trackIds.filter((id) => trackMap.has(id));
      if (validIds.length > 0) {
        const nextIdx = (activeMixSession.currentIndex + 1) % validIds.length;
        const nextId = validIds[nextIdx];
        const nextTrack = trackMap.get(nextId);
        if (nextTrack) {
          set({
            activeMixSession: {
              ...activeMixSession,
              trackIds: validIds,
              currentIndex: nextIdx,
            },
            upNextQueue: validIds.slice(nextIdx + 1),
          });
          return nextTrack;
        }
      }
      set({ activeMixSession: null });
    }

    // 1. Priority: pop from explicit Up Next queue first (O(n) Map lookup)
    if (upNextQueue.length > 0) {
      const remaining = [...upNextQueue];
      while (remaining.length > 0) {
        const nextId = remaining.shift()!;
        const found = trackMap.get(nextId);
        if (found) {
          set({ upNextQueue: remaining });
          void saveSettingInDB("upNextQueue", remaining);
          return found;
        }
      }
      set({ upNextQueue: [] });
      void saveSettingInDB("upNextQueue", []);
    }

    // 2. Real Fisher-Yates shuffle when enabled
    if (zenShuffleEnabled) {
      const activePl = activePlaylistId
        ? playlists.find((p) => p.id === activePlaylistId) || null
        : null;
      const poolIds =
        activePl && activePl.trackIds.length > 0
          ? activePl.trackIds.filter((id) => trackMap.has(id))
          : tracks.map((t) => t.id);

      const { nextTrackId, remainingDeck } = popNextZenShuffleTrack(
        zenShuffleDeck,
        poolIds,
        currentTrackId
      );
      set({ zenShuffleDeck: remainingDeck });
      if (nextTrackId) {
        const shuffledTrack = trackMap.get(nextTrackId);
        if (shuffledTrack) return shuffledTrack;
      }
    }

    // 3. If an active playlist is selected, advance sequentially within that playlist
    if (activePlaylistId) {
      const pl = playlists.find((p) => p.id === activePlaylistId);
      if (pl && pl.trackIds.length > 0) {
        const plTracks = pl.trackIds
          .map((id) => trackMap.get(id))
          .filter((t): t is Track => Boolean(t));
        if (plTracks.length > 0) {
          const idx = currentTrackId
            ? plTracks.findIndex((t) => t.id === currentTrackId)
            : -1;
          return plTracks[(idx + 1) % plTracks.length] || plTracks[0];
        }
      }
    }

    // 4. Default: advance sequentially through library tracks
    const idx = currentTrackId
      ? tracks.findIndex((t) => t.id === currentTrackId)
      : -1;
    return tracks[(idx + 1) % tracks.length] || null;
  },

  stepToPrevTrack: () => {
    const {
      tracks,
      currentTrackId,
      playlists,
      activePlaylistId,
      activeMixSession,
    } = get();
    if (tracks.length === 0) return null;

    if (activeMixSession && activeMixSession.trackIds.length > 0) {
      const trackMap = new Map(tracks.map((t) => [t.id, t]));
      const validIds = activeMixSession.trackIds.filter((id) => trackMap.has(id));
      if (validIds.length > 0) {
        const prevIdx =
          (activeMixSession.currentIndex - 1 + validIds.length) % validIds.length;
        const prevTrack = trackMap.get(validIds[prevIdx]);
        if (prevTrack) {
          set({
            activeMixSession: {
              ...activeMixSession,
              trackIds: validIds,
              currentIndex: prevIdx,
            },
            upNextQueue: validIds.slice(prevIdx + 1),
          });
          return prevTrack;
        }
      }
    }

    if (activePlaylistId) {
      const pl = playlists.find((p) => p.id === activePlaylistId);
      if (pl && pl.trackIds.length > 0) {
        const trackMap = new Map(tracks.map((t) => [t.id, t]));
        const plTracks = pl.trackIds
          .map((id) => trackMap.get(id))
          .filter((t): t is Track => Boolean(t));
        if (plTracks.length > 0) {
          const idx = currentTrackId
            ? plTracks.findIndex((t) => t.id === currentTrackId)
            : 0;
          return (
            plTracks[(idx - 1 + plTracks.length) % plTracks.length] ||
            plTracks[0]
          );
        }
      }
    }

    const idx = currentTrackId
      ? tracks.findIndex((t) => t.id === currentTrackId)
      : 0;
    return tracks[(idx - 1 + tracks.length) % tracks.length] || null;
  },

  setEnhancement: (patch) => {
    const merged = normalizeEnhancement({ ...get().enhancement, ...patch });
    set({ enhancement: merged });
    void saveSettingInDB("enhancement", merged);
  },

  selectEnhancementPreset: (preset) => {
    const { tracks, currentTrackId, enhancement } = get();
    const activeTrack = tracks.find((t) => t.id === currentTrackId) || null;
    if (preset === "auto") {
      const updated = activeTrack
        ? applyAutoVibeEnhancement(activeTrack, enhancement)
        : normalizeEnhancement({
            ...enhancement,
            enabled: true,
            autoVibeEnabled: true,
            preset: "auto",
            abBypassOriginal: false,
          });
      set({ enhancement: updated });
      void saveSettingInDB("enhancement", updated);
      return;
    }
    const updated = normalizeEnhancement(
      buildPresetEnhancement(
        preset,
        {
          ...enhancement,
          enabled: true,
          autoVibeEnabled: false,
          abBypassOriginal: false,
        },
        activeTrack?.analysis
      )
    );
    set({ enhancement: updated });
    void saveSettingInDB("enhancement", updated);
  },

  applySmartOptimalEnhancement: () => {
    const { tracks, currentTrackId, enhancement } = get();
    const activeTrack = tracks.find((t) => t.id === currentTrackId) || null;
    if (!activeTrack) return;
    const opt = activeTrack.analysis.optimalProfile;
    const recommended = activeTrack.analysis.recommendedPreset || "auto";
    const base = buildPresetEnhancement(
      recommended,
      { ...enhancement, enabled: true, abBypassOriginal: false },
      activeTrack.analysis
    );
    const updated = normalizeEnhancement({
      ...base,
      ...(opt
        ? {
            subDb: opt.subDb,
            bassDb: opt.bassDb,
            warmthDb: opt.warmthDb,
            clarityDb: opt.clarityDb,
            airDb: opt.airDb,
            compAmount: opt.compAmount,
            harmonicDrive: opt.harmonicDrive,
            stereoWidth: opt.stereoWidth,
            beatImpact: 0.75,
          }
        : { beatImpact: 0.75 }),
      smartVibeAdapt: true,
      monoBassBelow120Hz: true,
      psychoacousticContour: true,
      upwardMicrolift: true,
    });
    set({ enhancement: updated });
    void saveSettingInDB("enhancement", updated);
    get().addToast(
      `Smart Implementer applied tailored DSP (${recommended.toUpperCase()})`,
      "success",
      2400
    );
  },

  saveTrackEnhancement: async (trackId, presetOverride) => {
    const { tracks, currentTrackId, enhancement } = get();
    const targetId = trackId || currentTrackId;
    if (!targetId) return;
    const targetTrack = tracks.find((t) => t.id === targetId);
    if (!targetTrack) return;

    const configToSave = presetOverride
      ? normalizeEnhancement(
          buildPresetEnhancement(
            presetOverride,
            { ...enhancement, enabled: true, abBypassOriginal: false },
            targetTrack.analysis
          )
        )
      : normalizeEnhancement({ ...enhancement, enabled: true });

    const nextTracks = tracks.map((t) =>
      t.id === targetId ? { ...t, customEnhancement: configToSave } : t
    );
    set({
      tracks: nextTracks,
      ...(targetId === currentTrackId ? { enhancement: configToSave } : {}),
    });
    await updateTrackEnhancementInDB(targetId, configToSave);
    void saveSettingInDB("enhancement", configToSave);
    const title = targetTrack.metadata?.title || targetTrack.name;
    get().addToast(
      `Saved permanent Studio Mastering Rack (${configToSave.preset.toUpperCase()}) for "${title}"`,
      "success",
      2500
    );
  },

  clearTrackEnhancement: async (trackId) => {
    const { tracks, currentTrackId } = get();
    const targetId = trackId || currentTrackId;
    if (!targetId) return;
    const targetTrack = tracks.find((t) => t.id === targetId);
    if (!targetTrack) return;

    const nextTracks = tracks.map((t) =>
      t.id === targetId ? { ...t, customEnhancement: null } : t
    );
    set({ tracks: nextTracks });
    await updateTrackEnhancementInDB(targetId, null);
    const title = targetTrack.metadata?.title || targetTrack.name;
    get().addToast(
      `Cleared per-song config for "${title}"`,
      "info",
      2200
    );
  },

  setTrackSongType: async (trackId, songTypeId, silent = false) => {
    const { tracks, currentTrackId, enhancement } = get();
    const targetTrack = tracks.find((t) => t.id === trackId);
    if (!targetTrack) return;

    const cleanId = songTypeId && getSongTypeById(songTypeId) ? songTypeId : null;
    const updatedTrack: Track = { ...targetTrack, customSongTypeId: cleanId };
    const nextTracks = tracks.map((t) =>
      t.id === trackId ? updatedTrack : t
    );

    const autoVibeOn = Boolean(
      enhancement.autoVibeEnabled ?? enhancement.preset === "auto"
    );
    const shouldSyncEnhancement =
      trackId === currentTrackId &&
      autoVibeOn &&
      !updatedTrack.customEnhancement;
    const nextEnhancement = shouldSyncEnhancement
      ? applyAutoVibeEnhancement(updatedTrack, enhancement)
      : enhancement;

    set({
      tracks: nextTracks,
      ...(shouldSyncEnhancement ? { enhancement: nextEnhancement } : {}),
    });
    await updateTrackSongTypeInDB(trackId, cleanId);
    if (shouldSyncEnhancement) {
      void saveSettingInDB("enhancement", nextEnhancement);
    }

    if (!silent) {
      const palette = cleanId ? getSongTypeById(cleanId) : null;
      get().addToast(
        palette
          ? `Color shelf set to ${palette.name}`
          : "Color shelf reset to Auto",
        "success",
        2000
      );
    }
  },

  toggleEnhancementEnabled: () => {
    const cur = get().enhancement;
    const next = { ...cur, enabled: !cur.enabled, abBypassOriginal: false };
    set({ enhancement: next });
    void saveSettingInDB("enhancement", next);
  },

  toggleAbOriginal: () => {
    // A/B bypass removed — always stay enhanced
    const cur = get().enhancement;
    if (cur.abBypassOriginal) {
      const next = { ...cur, abBypassOriginal: false };
      set({ enhancement: next });
      void saveSettingInDB("enhancement", next);
    }
  },

  setLoudnessBoosterLevel: (level) => {
    const cur = get().enhancement;
    const safeLevel: BoosterLevel = level > 100 ? 400 : 100;
    const next = normalizeEnhancement({
      ...cur,
      enabled: true,
      abBypassOriginal: false,
      loudnessPercent: safeLevel,
    });
    set({ enhancement: next });
    void saveSettingInDB("enhancement", next);
  },

  cycleLoudnessBooster: () => {
    const cur = get().enhancement;
    const currentPct = Math.round(cur.loudnessPercent ?? 100);
    const nextLevel: BoosterLevel = currentPct > 100 ? 100 : 400;

    const next = normalizeEnhancement({
      ...cur,
      enabled: true,
      abBypassOriginal: false,
      loudnessPercent: nextLevel,
    });
    set({ enhancement: next });
    void saveSettingInDB("enhancement", next);
    get().addToast(
      nextLevel === 400 ? "Sound booster on" : "Normal sound on",
      "info",
      1800
    );
  },

  toggleLoudness200: () => {
    get().cycleLoudnessBooster();
  },

  setEditingTrackId: (editingTrackId) => set({ editingTrackId }),
  setLibrarySearchQuery: (librarySearchQuery) => set({ librarySearchQuery }),
  toggleMoodFilter: (mood) =>
    set((state) => ({
      selectedMoods: toggleMoodInSelection(state.selectedMoods, mood),
    })),
  clearMoodFilters: () => set({ selectedMoods: [] }),

  persistSessionSnapshot: async () => {
    const { currentTrackId, currentTime } = get();
    if (!currentTrackId) return;
    await saveLastSessionInDB({
      trackId: currentTrackId,
      position: Number(currentTime.toFixed(2)),
      updatedAt: Date.now(),
    });
  },

  addToast: (message, type = "info", durationMs = 3500) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, type }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, durationMs);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export { BOOSTER_LEVELS };

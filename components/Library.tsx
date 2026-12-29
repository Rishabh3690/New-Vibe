"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  AddQueueIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CloseIcon,
  EditIcon,
  FolderPlusIcon,
  GripIcon,
  LockIcon,
  MusicIcon,
  PlayIcon,
  PlayNextIcon,
  PlusIcon,
  QueueIcon,
  ResetIcon,
  SearchIcon,
  TrashIcon,
} from "./Icons";
import { useStore } from "../store/useStore";
import Uploader from "./Uploader";
import TrackCard from "./TrackCard";
import { PRESET_CONFIGS } from "../lib/presets";
import { formatTimestamp } from "../lib/format";
import {
  FEELING_MOOD_META,
  FEELING_MOOD_ORDER,
  LibrarySortOption,
  computeTotalDurationSec,
  countTracksByMood,
  filterTracksByLibraryCriteria,
  getMoodMeta,
} from "../lib/libraryFilter";

interface LibraryProps {
  uploadInputRef: React.RefObject<HTMLInputElement | null>;
}

export default function Library({ uploadInputRef }: LibraryProps) {
  const tracks = useStore((s) => s.tracks);
  const currentTrackId = useStore((s) => s.currentTrackId);
  const isPlaying = useStore((s) => s.isPlaying);
  const playlists = useStore((s) => s.playlists);
  const activePlaylistId = useStore((s) => s.activePlaylistId);
  const upNextQueue = useStore((s) => s.upNextQueue);
  const librarySearchQuery = useStore((s) => s.librarySearchQuery);
  const selectedMoods = useStore((s) => s.selectedMoods);

  const selectTrack = useStore((s) => s.selectTrack);
  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const removeTrack = useStore((s) => s.removeTrack);
  const setEditingTrackId = useStore((s) => s.setEditingTrackId);
  const playNextInQueue = useStore((s) => s.playNextInQueue);
  const addToQueue = useStore((s) => s.addToQueue);
  const removeFromQueue = useStore((s) => s.removeFromQueue);
  const reorderQueue = useStore((s) => s.reorderQueue);
  const clearQueue = useStore((s) => s.clearQueue);
  const createPlaylist = useStore((s) => s.createPlaylist);
  const renamePlaylist = useStore((s) => s.renamePlaylist);
  const deletePlaylist = useStore((s) => s.deletePlaylist);
  const addTrackToPlaylist = useStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = useStore((s) => s.removeTrackFromPlaylist);
  const toggleTrackInPlaylist = useStore((s) => s.toggleTrackInPlaylist);
  const reorderPlaylistTracks = useStore((s) => s.reorderPlaylistTracks);
  const playPlaylist = useStore((s) => s.playPlaylist);
  const queuePlaylist = useStore((s) => s.queuePlaylist);
  const playTracksList = useStore((s) => s.playTracksList);
  const setActivePlaylistId = useStore((s) => s.setActivePlaylistId);
  const setLibrarySearchQuery = useStore((s) => s.setLibrarySearchQuery);
  const toggleMoodFilter = useStore((s) => s.toggleMoodFilter);
  const clearMoodFilters = useStore((s) => s.clearMoodFilters);

  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [sortBy, setSortBy] = useState<LibrarySortOption>("newest");
  const [isRenamingActive, setIsRenamingActive] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [showAddSongsPicker, setShowAddSongsPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const trackMap = useMemo(() => {
    const map = new Map<string, (typeof tracks)[number]>();
    for (const t of tracks) map.set(t.id, t);
    return map;
  }, [tracks]);

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) || null,
    [playlists, activePlaylistId]
  );

  const baseTracks = useMemo(
    () =>
      activePlaylist
        ? activePlaylist.trackIds
            .map((id) => trackMap.get(id))
            .filter((t): t is NonNullable<typeof t> => Boolean(t))
        : tracks,
    [activePlaylist, trackMap, tracks]
  );

  const moodCounts = useMemo(() => countTracksByMood(baseTracks), [baseTracks]);

  const filteredTracks = useMemo(
    () =>
      filterTracksByLibraryCriteria(baseTracks, {
        searchQuery: librarySearchQuery,
        selectedMoods,
        sortBy,
      }),
    [baseTracks, librarySearchQuery, selectedMoods, sortBy]
  );

  const totalBaseDuration = useMemo(
    () => computeTotalDurationSec(baseTracks),
    [baseTracks]
  );

  const availableSongsForPlaylist = useMemo(() => {
    if (!activePlaylist) return [];
    const existing = new Set(activePlaylist.trackIds);
    const q = pickerSearch.trim().toLowerCase();
    return tracks.filter((t) => {
      if (existing.has(t.id)) return false;
      if (!q) return true;
      const title = (t.metadata?.title || t.name || "").toLowerCase();
      const artist = (t.metadata?.artist || "").toLowerCase();
      const mood = getMoodMeta(t.analysis?.feelingMood).label.toLowerCase();
      return title.includes(q) || artist.includes(q) || mood.includes(q);
    });
  }, [activePlaylist, pickerSearch, tracks]);

  const queuedTracks = useMemo(
    () =>
      upNextQueue
        .map((id, idx) => ({ queueIndex: idx, track: trackMap.get(id) }))
        .filter(
          (
            item
          ): item is {
            queueIndex: number;
            track: NonNullable<typeof item.track>;
          } => Boolean(item.track)
        ),
    [upNextQueue, trackMap]
  );

  const hasActiveFilters =
    selectedMoods.length > 0 || librarySearchQuery.trim().length > 0;
  const canReorderInActivePlaylist =
    Boolean(activePlaylist) && !hasActiveFilters && sortBy === "newest";

  const handleCreatePlaylist = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!newPlaylistName.trim()) return;
      const created = createPlaylist(newPlaylistName.trim(), undefined, true);
      if (created) {
        setNewPlaylistName("");
        setIsRenamingActive(false);
        setShowAddSongsPicker(true);
      }
    },
    [createPlaylist, newPlaylistName]
  );

  const handleCommitRename = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!activePlaylist) return;
      if (renamePlaylist(activePlaylist.id, renameDraft)) {
        setIsRenamingActive(false);
      }
    },
    [activePlaylist, renameDraft, renamePlaylist]
  );

  const handleSaveFilteredAsPlaylist = useCallback(() => {
    if (filteredTracks.length === 0) return;
    const label =
      selectedMoods.length === 1
        ? `${FEELING_MOOD_META[selectedMoods[0]].label} mix`
        : selectedMoods.length > 1
        ? `${selectedMoods
            .slice(0, 2)
            .map((m) => FEELING_MOOD_META[m].shortLabel)
            .join(" + ")} mix`
        : librarySearchQuery.trim()
        ? `${librarySearchQuery.trim()} mix`
        : "Saved mix";

    createPlaylist(
      label,
      filteredTracks.map((t) => t.id),
      false
    );
  }, [createPlaylist, filteredTracks, librarySearchQuery, selectedMoods]);

  const handleResetFilters = useCallback(() => {
    clearMoodFilters();
    setLibrarySearchQuery("");
  }, [clearMoodFilters, setLibrarySearchQuery]);

  const handleQueueDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>, index: number) => {
      setDragFromIndex(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    },
    []
  );

  const handleQueueDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dragOverIndex !== index) {
        setDragOverIndex(index);
      }
    },
    [dragOverIndex]
  );

  const handleQueueDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>, targetIndex: number) => {
      e.preventDefault();
      const rawFrom = e.dataTransfer.getData("text/plain");
      const fromIdx =
        dragFromIndex !== null ? dragFromIndex : Number.parseInt(rawFrom, 10);
      if (Number.isFinite(fromIdx) && fromIdx !== targetIndex) {
        reorderQueue(fromIdx, targetIndex);
      }
      setDragFromIndex(null);
      setDragOverIndex(null);
    },
    [dragFromIndex, reorderQueue]
  );

  const handleQueueDragEnd = useCallback(() => {
    setDragFromIndex(null);
    setDragOverIndex(null);
  }, []);

  return (
    <div className="space-y-4 pb-6">
      <Uploader uploadInputRef={uploadInputRef} compact={tracks.length > 0} />

      {tracks.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Preserved sidebar glass/color styling */}
          <aside className="order-2 lg:order-1 lg:col-span-4 space-y-4">
            <section
              aria-label="Playlists"
              data-testid="playlists-sidebar"
              className="rounded-2xl vibe-glass p-4 space-y-3"
            >
              <div className="flex items-center gap-1.5">
                <QueueIcon size={14} className="text-[#8F9CAD]" />
                <h2 className="text-[11px] font-medium text-[#F4F7FA] tabular-nums">
                  Playlists ({playlists.length})
                </h2>
              </div>

              <form onSubmit={handleCreatePlaylist} className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="new-playlist-input"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="New playlist"
                  className="flex-1 min-w-0 px-2.5 h-8 text-[11px] text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 placeholder:text-[#728094] transition-colors"
                />
                <button
                  type="submit"
                  data-testid="create-playlist-submit-btn"
                  className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] whitespace-nowrap shrink-0 transition-colors"
                >
                  <FolderPlusIcon size={13} />
                  <span>Create</span>
                </button>
              </form>

              <div className="space-y-1">
                <button
                  type="button"
                  data-testid="select-all-songs-btn"
                  onClick={() => {
                    setActivePlaylistId(null);
                    setIsRenamingActive(false);
                    setShowAddSongsPicker(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 h-8 rounded-lg text-[11px] font-medium transition-colors ${
                    activePlaylistId === null
                      ? "bg-white/[0.09] text-[#F4F7FA] border border-white/[0.14]"
                      : "bg-transparent text-[#8F9CAD] border border-transparent hover:text-[#F4F7FA] hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <MusicIcon size={13} className="text-[#8F9CAD] shrink-0" />
                    <span>All songs</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#728094]">
                    {tracks.length}
                  </span>
                </button>

                {playlists.map((pl) => {
                  const isSelected = activePlaylistId === pl.id;
                  return (
                    <div
                      key={pl.id}
                      className={`flex items-center justify-between gap-1 px-2 h-8 rounded-lg border transition-colors ${
                        isSelected
                          ? "bg-white/[0.09] border-white/[0.14] text-[#F4F7FA]"
                          : "bg-transparent border-transparent text-[#8F9CAD] hover:bg-white/[0.04]"
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`select-playlist-${pl.id}`}
                        onClick={() => {
                          setActivePlaylistId(pl.id);
                          setIsRenamingActive(false);
                        }}
                        className="flex-1 min-w-0 flex items-center justify-between gap-2 px-1 text-left text-[11px] font-medium hover:text-[#F4F7FA]"
                      >
                        <span className="truncate">{pl.name}</span>
                        <span className="font-mono text-[11px] tabular-nums text-[#728094] shrink-0">
                          {pl.trackIds.length}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          title={`Play ${pl.name}`}
                          aria-label={`Play ${pl.name}`}
                          onClick={() => playPlaylist(pl.id)}
                          className="p-1 text-[#FF6B4A] hover:bg-white/[0.08] rounded transition-colors"
                        >
                          <PlayIcon size={12} />
                        </button>
                        <button
                          type="button"
                          title={`Delete ${pl.name}`}
                          aria-label={`Delete ${pl.name}`}
                          onClick={() => deletePlaylist(pl.id)}
                          className="p-1 text-[#8F9CAD] hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                        >
                          <TrashIcon size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Up next queue */}
            <section
              aria-label="Up next queue"
              data-testid="library-queue-card"
              className="rounded-2xl vibe-glass p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <PlayNextIcon size={14} className="text-[#8F9CAD]" />
                  <h2 className="text-[11px] font-medium text-[#F4F7FA] tabular-nums">
                    Up next ({queuedTracks.length})
                  </h2>
                </div>
                {queuedTracks.length > 0 && (
                  <button
                    type="button"
                    data-testid="clear-queue-btn"
                    onClick={clearQueue}
                    className="text-[11px] text-[#8F9CAD] hover:text-red-400 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              {queuedTracks.length === 0 ? (
                <p className="text-[11px] text-[#728094] bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2">
                  Queue is empty — click Next or Queue on any song
                </p>
              ) : (
                <div
                  data-testid="queue-drop-list"
                  className="space-y-1 max-h-60 overflow-y-auto pr-0.5"
                >
                  {queuedTracks.map(({ queueIndex, track }) => {
                    const title = track.metadata?.title || track.name;
                    const isDragging = dragFromIndex === queueIndex;
                    const isDragTarget =
                      dragOverIndex === queueIndex &&
                      dragFromIndex !== queueIndex;
                    return (
                      <div
                        key={`${track.id}_${queueIndex}`}
                        data-testid={`queued-item-${queueIndex}`}
                        draggable
                        onDragStart={(e) => handleQueueDragStart(e, queueIndex)}
                        onDragOver={(e) => handleQueueDragOver(e, queueIndex)}
                        onDrop={(e) => handleQueueDrop(e, queueIndex)}
                        onDragEnd={handleQueueDragEnd}
                        className={`flex items-center justify-between gap-1.5 px-2.5 h-9 rounded-lg bg-white/[0.04] border text-[11px] cursor-grab active:cursor-grabbing transition-colors ${
                          isDragTarget
                            ? "border-[#FF6B4A] bg-[rgba(255,107,74,0.12)]"
                            : isDragging
                            ? "opacity-50 border-white/[0.15]"
                            : "border-white/[0.07] hover:border-white/[0.16]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <GripIcon size={13} className="text-[#728094] shrink-0" />
                          <span className="text-[11px] font-mono text-[#728094] w-4 shrink-0 tabular-nums">
                            {queueIndex + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              removeFromQueue(queueIndex);
                              selectTrack(track.id, true, {
                                switchToPlayer: false,
                              });
                            }}
                            className="text-[#F4F7FA] hover:text-[#FFA892] font-medium truncate text-left"
                          >
                            {title}
                          </button>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          {queuedTracks.length > 1 && (
                            <>
                              <button
                                type="button"
                                data-testid={`queue-move-up-${queueIndex}`}
                                disabled={queueIndex === 0}
                                aria-label={`Move ${title} up in queue`}
                                onClick={() =>
                                  reorderQueue(queueIndex, queueIndex - 1)
                                }
                                className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25 rounded"
                              >
                                <ArrowUpIcon size={12} />
                              </button>
                              <button
                                type="button"
                                data-testid={`queue-move-down-${queueIndex}`}
                                disabled={
                                  queueIndex === queuedTracks.length - 1
                                }
                                aria-label={`Move ${title} down in queue`}
                                onClick={() =>
                                  reorderQueue(queueIndex, queueIndex + 1)
                                }
                                className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25 rounded"
                              >
                                <ArrowDownIcon size={12} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${title} from queue`}
                            onClick={() => removeFromQueue(queueIndex)}
                            className="p-1 text-[#8F9CAD] hover:text-red-400 rounded"
                          >
                            <CloseIcon size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </aside>

          {/* Main workspace */}
          <section
            aria-label="Song library workspace"
            className="order-1 lg:order-2 lg:col-span-8 space-y-4"
          >
            {activePlaylist && (
              <div
                data-testid="active-playlist-header"
                className="rounded-2xl vibe-glass p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {isRenamingActive ? (
                      <form
                        onSubmit={handleCommitRename}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          data-testid="rename-playlist-input"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          autoFocus
                          className="flex-1 max-w-xs px-3 h-8 text-xs font-medium text-[#F4F7FA] bg-white/[0.05] border border-white/25 rounded-lg focus:outline-none"
                        />
                        <button
                          type="submit"
                          data-testid="rename-playlist-save-btn"
                          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805]"
                        >
                          <CheckIcon size={12} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsRenamingActive(false)}
                          className="px-2 h-8 rounded-lg text-[11px] text-[#8F9CAD] hover:text-[#F4F7FA]"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0">
                        <h2
                          data-testid="active-playlist-title"
                          className="text-sm font-medium text-[#F4F7FA] truncate"
                        >
                          {activePlaylist.name}
                        </h2>
                        <button
                          type="button"
                          data-testid="rename-playlist-btn"
                          onClick={() => {
                            setRenameDraft(activePlaylist.name);
                            setIsRenamingActive(true);
                          }}
                          aria-label={`Rename ${activePlaylist.name}`}
                          className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] hover:bg-white/[0.07] rounded transition-colors"
                        >
                          <EditIcon size={13} />
                        </button>
                      </div>
                    )}
                    <p className="text-[11px] font-mono text-[#728094] tabular-nums mt-0.5">
                      {baseTracks.length}{" "}
                      {baseTracks.length === 1 ? "song" : "songs"} ·{" "}
                      {formatTimestamp(totalBaseDuration)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="playlist-play-all-btn"
                      disabled={baseTracks.length === 0}
                      onClick={() => playPlaylist(activePlaylist.id)}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] disabled:opacity-40 whitespace-nowrap transition-colors"
                    >
                      <PlayIcon size={12} />
                      <span>Play all</span>
                    </button>
                    <button
                      type="button"
                      disabled={baseTracks.length === 0}
                      onClick={() => queuePlaylist(activePlaylist.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-[11px] font-medium text-[#F4F7FA] vibe-glass-control disabled:opacity-40 whitespace-nowrap"
                    >
                      <AddQueueIcon size={12} className="text-[#8F9CAD]" />
                      <span>Queue</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-add-songs-btn"
                      onClick={() => setShowAddSongsPicker((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                        showAddSongsPicker
                          ? "bg-[rgba(255,107,74,0.16)] border border-[rgba(255,107,74,0.45)] text-[#FFA892]"
                          : "vibe-glass-control text-[#F4F7FA]"
                      }`}
                    >
                      <PlusIcon size={12} />
                      <span>{showAddSongsPicker ? "Hide picker" : "Add songs"}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="delete-active-playlist-btn"
                      onClick={() => {
                        deletePlaylist(activePlaylist.id);
                        setShowAddSongsPicker(false);
                        setIsRenamingActive(false);
                      }}
                      aria-label={`Delete playlist ${activePlaylist.name}`}
                      className="w-8 h-8 rounded-lg vibe-glass-control text-[#8F9CAD] hover:text-red-400 flex items-center justify-center transition-colors"
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </div>

                {showAddSongsPicker && (
                  <div
                    data-testid="add-songs-picker"
                    className="pt-3 border-t border-white/[0.08] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-[#F4F7FA]">
                        Add songs to {activePlaylist.name} (
                        {availableSongsForPlaylist.length})
                      </p>
                      <input
                        type="search"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Search library"
                        className="w-full sm:w-48 px-2.5 h-7 text-[11px] text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60"
                      />
                    </div>

                    {availableSongsForPlaylist.length === 0 ? (
                      <p className="text-[11px] text-[#728094]">
                        {pickerSearch
                          ? "No matching songs available to add"
                          : "All uploaded songs are already in this playlist"}
                      </p>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                        {availableSongsForPlaylist.map((t) => {
                          const tTitle = t.metadata?.title || t.name;
                          const tLock = t.customEnhancement?.preset;
                          const tLockLabel = tLock
                            ? PRESET_CONFIGS[tLock]?.label || tLock
                            : null;
                          return (
                            <div
                              key={t.id}
                              className="flex items-center justify-between gap-2 px-3 h-11 rounded-lg bg-white/[0.04] border border-white/[0.07] overflow-hidden"
                            >
                              <div className="min-w-0 flex-1 overflow-hidden">
                                <p className="text-[11px] font-medium text-[#F4F7FA] truncate leading-4">
                                  {tTitle}
                                </p>
                                <p className="text-[11px] truncate leading-3.5 flex items-center gap-1">
                                  {tLockLabel ? (
                                    <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                                      <LockIcon size={10} className="shrink-0" />
                                      <span className="truncate">{tLockLabel}</span>
                                    </span>
                                  ) : (
                                    <span className="text-[#728094]">Auto</span>
                                  )}
                                </p>
                              </div>
                              <button
                                type="button"
                                data-testid={`picker-add-song-${t.id}`}
                                onClick={() =>
                                  addTrackToPlaylist(activePlaylist.id, t.id)
                                }
                                className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] shrink-0"
                              >
                                <PlusIcon size={11} />
                                <span>Add</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mood filters */}
            <div
              data-testid="mood-filter-bar"
              className="rounded-2xl vibe-glass p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#F4F7FA]">
                    Filter by mood
                  </span>
                  {selectedMoods.length > 0 && (
                    <span className="text-[11px] font-mono text-[#FFA892] tabular-nums">
                      {selectedMoods.length} selected
                    </span>
                  )}
                </div>

                {selectedMoods.length > 0 && (
                  <button
                    type="button"
                    data-testid="clear-mood-filters-btn"
                    onClick={clearMoodFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8F9CAD] hover:text-[#F4F7FA] transition-colors"
                  >
                    <ResetIcon size={12} />
                    <span>Clear moods</span>
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter songs by mood"
                className="flex flex-wrap items-center gap-1.5"
              >
                <button
                  type="button"
                  data-testid="mood-filter-all"
                  aria-pressed={selectedMoods.length === 0}
                  onClick={clearMoodFilters}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap ${
                    selectedMoods.length === 0
                      ? "bg-[#FF6B4A] text-[#140805] border-[#FF6B4A]"
                      : "bg-white/[0.04] text-[#8F9CAD] border-white/[0.08] hover:text-[#F4F7FA]"
                  }`}
                >
                  <span>All</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      selectedMoods.length === 0
                        ? "text-[#140805]/75"
                        : "text-[#728094]"
                    }`}
                  >
                    {baseTracks.length}
                  </span>
                </button>

                {FEELING_MOOD_ORDER.map((mood) => {
                  const meta = FEELING_MOOD_META[mood];
                  const count = moodCounts[mood];
                  const isActive = selectedMoods.includes(mood);
                  return (
                    <button
                      key={mood}
                      type="button"
                      data-testid={`mood-filter-${mood}`}
                      aria-pressed={isActive}
                      title={meta.description}
                      onClick={() => toggleMoodFilter(mood)}
                      className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-white/[0.1] text-[#F4F7FA]"
                          : count === 0
                          ? "bg-white/[0.02] text-[#728094] border-white/[0.06] hover:text-[#8F9CAD]"
                          : "bg-white/[0.04] text-[#E4ECF2] border-white/[0.08] hover:border-white/[0.16]"
                      }`}
                      style={
                        isActive ? { borderColor: meta.color } : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: meta.color,
                          opacity: count === 0 && !isActive ? 0.4 : 1,
                        }}
                      />
                      <span>{meta.label}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[#728094]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search and sort */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <MusicIcon size={14} className="text-[#8F9CAD] shrink-0" />
                <h2
                  data-testid="library-heading-count"
                  className="text-[11px] font-medium text-[#F4F7FA] tabular-nums truncate"
                >
                  {activePlaylist
                    ? `${activePlaylist.name} — ${filteredTracks.length} of ${baseTracks.length}`
                    : `Songs — ${filteredTracks.length} of ${baseTracks.length}`}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-none sm:w-52">
                  <SearchIcon
                    size={13}
                    className="text-[#728094] absolute left-2.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    data-testid="library-search-input"
                    value={librarySearchQuery}
                    onChange={(e) => setLibrarySearchQuery(e.target.value)}
                    placeholder="Search"
                    className="w-full pl-8 pr-3 h-8 text-[11px] text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 placeholder:text-[#728094] transition-colors"
                  />
                </div>

                <select
                  data-testid="library-sort-select"
                  aria-label="Sort songs"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as LibrarySortOption)
                  }
                  className="px-2.5 h-8 text-[11px] text-[#F4F7FA] bg-[#0B121B] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60"
                >
                  <option value="newest">
                    {activePlaylist ? "Playlist order" : "Newest first"}
                  </option>
                  <option value="title">Title (A–Z)</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && filteredTracks.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl vibe-glass-subtle border-[rgba(255,107,74,0.34)]">
                <span className="text-[11px] text-[#F4F7FA] tabular-nums">
                  {filteredTracks.length}{" "}
                  {filteredTracks.length === 1 ? "song matches" : "songs match"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="play-filtered-btn"
                    onClick={() =>
                      playTracksList(
                        filteredTracks.map((t) => t.id),
                        "filtered songs"
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] whitespace-nowrap transition-colors"
                  >
                    <PlayIcon size={11} />
                    <span>Play filtered</span>
                  </button>
                  <button
                    type="button"
                    data-testid="save-filtered-playlist-btn"
                    onClick={handleSaveFilteredAsPlaylist}
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-medium text-[#F4F7FA] vibe-glass-control whitespace-nowrap"
                  >
                    <FolderPlusIcon size={11} className="text-[#8F9CAD]" />
                    <span>Save playlist</span>
                  </button>
                </div>
              </div>
            )}

            {/* Track list / empty states */}
            {baseTracks.length === 0 && activePlaylist ? (
              <div
                data-testid="empty-playlist-state"
                className="rounded-2xl vibe-glass border-dashed p-6 text-center space-y-2.5"
              >
                <QueueIcon size={22} className="text-[#8F9CAD] mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#F4F7FA]">
                    &ldquo;{activePlaylist.name}&rdquo; has no songs
                  </p>
                  <p className="text-[11px] text-[#728094]">
                    Add songs from your library using the picker above
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSongsPicker(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors"
                >
                  <PlusIcon size={13} />
                  <span>Add songs</span>
                </button>
              </div>
            ) : filteredTracks.length === 0 ? (
              <div
                data-testid="empty-filter-state"
                className="rounded-2xl vibe-glass p-6 text-center space-y-2.5"
              >
                <p className="text-xs font-medium text-[#F4F7FA]">
                  No songs match your filter
                </p>
                <p className="text-[11px] text-[#728094]">
                  Select additional moods or clear your search
                </p>
                <button
                  type="button"
                  data-testid="reset-filters-btn"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors"
                >
                  <ResetIcon size={13} />
                  <span>Reset filters</span>
                </button>
              </div>
            ) : (
              <div data-testid="library-track-list" className="space-y-1.5">
                {filteredTracks.map((track, idx) => {
                  const isCurrent = track.id === currentTrackId;
                  return (
                    <TrackCard
                      key={track.id}
                      track={track}
                      isCurrent={isCurrent}
                      isPlaying={isPlaying}
                      playlists={playlists}
                      canReorderInPlaylist={canReorderInActivePlaylist}
                      playlistIndex={idx}
                      playlistLength={filteredTracks.length}
                      onSelect={() => {
                        if (isCurrent) {
                          setIsPlaying(!isPlaying);
                        } else {
                          selectTrack(track.id, true, {
                            switchToPlayer: false,
                          });
                        }
                      }}
                      onPlayNext={() => playNextInQueue(track.id)}
                      onAddToQueue={() => addToQueue(track.id)}
                      onToggleInPlaylist={(plId) =>
                        toggleTrackInPlaylist(plId, track.id)
                      }
                      onCreatePlaylistWithTrack={(name) =>
                        createPlaylist(name, [track.id], false)
                      }
                      onMoveUpInPlaylist={
                        activePlaylist
                          ? () =>
                              reorderPlaylistTracks(
                                activePlaylist.id,
                                idx,
                                idx - 1
                              )
                          : undefined
                      }
                      onMoveDownInPlaylist={
                        activePlaylist
                          ? () =>
                              reorderPlaylistTracks(
                                activePlaylist.id,
                                idx,
                                idx + 1
                              )
                          : undefined
                      }
                      onRemoveFromActivePlaylist={
                        activePlaylist
                          ? () =>
                              removeTrackFromPlaylist(
                                activePlaylist.id,
                                track.id
                              )
                          : undefined
                      }
                      onEdit={() => setEditingTrackId(track.id)}
                      onDelete={() => void removeTrack(track.id)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

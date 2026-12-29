"use client";

import React, { memo, useCallback, useMemo, useState } from "react";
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
  PauseIcon,
  PlayIcon,
  PlayNextIcon,
  PlusIcon,
  QueueIcon,
  TrashIcon,
} from "./Icons";
import { useStore } from "../store/useStore";
import { PRESET_CONFIGS } from "../lib/presets";

interface QueuePlaylistPanelProps {
  compact?: boolean;
  onTrackSelected?: () => void;
}

function QueuePlaylistPanelComponent({
  compact = false,
  onTrackSelected,
}: QueuePlaylistPanelProps) {
  const tracks = useStore((s) => s.tracks);
  const currentTrackId = useStore((s) => s.currentTrackId);
  const isPlaying = useStore((s) => s.isPlaying);
  const upNextQueue = useStore((s) => s.upNextQueue);
  const playlists = useStore((s) => s.playlists);
  const activePlaylistId = useStore((s) => s.activePlaylistId);

  const selectTrack = useStore((s) => s.selectTrack);
  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const playNextInQueue = useStore((s) => s.playNextInQueue);
  const addToQueue = useStore((s) => s.addToQueue);
  const removeFromQueue = useStore((s) => s.removeFromQueue);
  const reorderQueue = useStore((s) => s.reorderQueue);
  const clearQueue = useStore((s) => s.clearQueue);
  const createPlaylist = useStore((s) => s.createPlaylist);
  const renamePlaylist = useStore((s) => s.renamePlaylist);
  const deletePlaylist = useStore((s) => s.deletePlaylist);
  const playPlaylist = useStore((s) => s.playPlaylist);
  const queuePlaylist = useStore((s) => s.queuePlaylist);
  const setActivePlaylistId = useStore((s) => s.setActivePlaylistId);
  const addTrackToPlaylist = useStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = useStore((s) => s.removeTrackFromPlaylist);
  const toggleTrackInPlaylist = useStore((s) => s.toggleTrackInPlaylist);
  const reorderPlaylistTracks = useStore((s) => s.reorderPlaylistTracks);

  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [renamingPlaylistId, setRenamingPlaylistId] = useState<string | null>(
    null
  );
  const [renameDraft, setRenameDraft] = useState("");
  const [showAddSongsPicker, setShowAddSongsPicker] = useState(false);
  const [openTrackPickerId, setOpenTrackPickerId] = useState<string | null>(
    null
  );
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleCreatePlaylist = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!newPlaylistName.trim()) return;
      createPlaylist(newPlaylistName.trim(), undefined, true);
      setNewPlaylistName("");
      setShowAddSongsPicker(true);
    },
    [createPlaylist, newPlaylistName]
  );

  const handleCommitRename = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!renamingPlaylistId) return;
      if (renamePlaylist(renamingPlaylistId, renameDraft)) {
        setRenamingPlaylistId(null);
        setRenameDraft("");
      }
    },
    [renameDraft, renamePlaylist, renamingPlaylistId]
  );

  const trackMap = useMemo(() => {
    const map = new Map<string, (typeof tracks)[number]>();
    for (const t of tracks) {
      map.set(t.id, t);
    }
    return map;
  }, [tracks]);

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) || null,
    [playlists, activePlaylistId]
  );

  const displayedTracks = useMemo(
    () =>
      activePlaylist
        ? activePlaylist.trackIds
            .map((id) => trackMap.get(id))
            .filter((t): t is NonNullable<typeof t> => Boolean(t))
        : tracks,
    [activePlaylist, trackMap, tracks]
  );

  const availableToAdd = useMemo(() => {
    if (!activePlaylist) return [];
    const existing = new Set(activePlaylist.trackIds);
    return tracks.filter((t) => !existing.has(t.id));
  }, [activePlaylist, tracks]);

  const queuedTracks = useMemo(
    () =>
      upNextQueue
        .map((id, idx) => ({
          queueIndex: idx,
          track: trackMap.get(id),
        }))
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

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>, index: number) => {
      setDragFromIndex(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dragOverIndex !== index) {
        setDragOverIndex(index);
      }
    },
    [dragOverIndex]
  );

  const handleDrop = useCallback(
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

  const handleDragEnd = useCallback(() => {
    setDragFromIndex(null);
    setDragOverIndex(null);
  }, []);

  return (
    <div
      data-testid="queue-playlist-panel"
      className={`rounded-2xl vibe-glass p-4 flex flex-col gap-3 ${
        compact ? "h-full min-h-0 overflow-y-auto" : ""
      }`}
    >
      {/* Up next queue */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <PlayNextIcon size={14} className="text-[#8F9CAD]" />
            <h3 className="text-[11px] font-medium text-[#F4F7FA] tabular-nums">
              Up next ({queuedTracks.length})
            </h3>
            {queuedTracks.length > 1 && (
              <span className="text-[11px] font-mono text-[#728094]">
                Drag to reorder
              </span>
            )}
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
            Queue is empty — tap Next or Queue on any song below
          </p>
        ) : (
          <div
            data-testid="queue-drop-list"
            className="space-y-1 max-h-44 overflow-y-auto pr-1"
          >
            {queuedTracks.map(({ queueIndex, track }) => {
              const title = track.metadata?.title || track.name;
              const isDragging = dragFromIndex === queueIndex;
              const isDragTarget =
                dragOverIndex === queueIndex && dragFromIndex !== queueIndex;
              return (
                <div
                  key={`${track.id}_${queueIndex}`}
                  data-testid={`queued-item-${queueIndex}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, queueIndex)}
                  onDragOver={(e) => handleDragOver(e, queueIndex)}
                  onDrop={(e) => handleDrop(e, queueIndex)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center justify-between gap-2 px-2.5 h-9 rounded-lg bg-white/[0.04] border text-[11px] cursor-grab active:cursor-grabbing transition-colors ${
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
                        selectTrack(track.id, true, { switchToPlayer: false });
                        onTrackSelected?.();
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
                          className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-30 rounded"
                        >
                          <ArrowUpIcon size={12} />
                        </button>
                        <button
                          type="button"
                          data-testid={`queue-move-down-${queueIndex}`}
                          disabled={queueIndex === queuedTracks.length - 1}
                          aria-label={`Move ${title} down in queue`}
                          onClick={() =>
                            reorderQueue(queueIndex, queueIndex + 1)
                          }
                          className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-30 rounded"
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
      </div>

      {/* Playlists */}
      <div className="space-y-2 pt-3 border-t border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <QueueIcon size={14} className="text-[#8F9CAD]" />
            <h3 className="text-[11px] font-medium text-[#F4F7FA] tabular-nums">
              Playlists ({playlists.length})
            </h3>
          </div>

          <form
            onSubmit={handleCreatePlaylist}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist"
              className="w-28 sm:w-36 px-2.5 h-7 text-[11px] text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 placeholder:text-[#728094]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] whitespace-nowrap transition-colors"
            >
              <FolderPlusIcon size={12} />
              <span>Create</span>
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActivePlaylistId(null);
              setShowAddSongsPicker(false);
            }}
            className={`px-2.5 h-7 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap ${
              activePlaylistId === null
                ? "bg-[#FF6B4A] text-[#140805] border-[#FF6B4A]"
                : "bg-white/[0.04] text-[#8F9CAD] border-white/[0.08] hover:text-[#F4F7FA]"
            }`}
          >
            All songs ({tracks.length})
          </button>

          {playlists.map((pl) => {
            const isSelected = activePlaylistId === pl.id;
            const isRenaming = renamingPlaylistId === pl.id;
            if (isRenaming) {
              return (
                <form
                  key={pl.id}
                  onSubmit={handleCommitRename}
                  className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white/[0.06] border border-white/25"
                >
                  <input
                    type="text"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    autoFocus
                    className="w-24 bg-transparent text-[11px] text-[#F4F7FA] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Save playlist name"
                    className="p-0.5 text-[#FF6B4A]"
                  >
                    <CheckIcon size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingPlaylistId(null)}
                    aria-label="Cancel rename"
                    className="p-0.5 text-[#8F9CAD]"
                  >
                    <CloseIcon size={12} />
                  </button>
                </form>
              );
            }

            return (
              <div
                key={pl.id}
                className={`inline-flex items-center rounded-lg border text-[11px] h-7 transition-colors ${
                  isSelected
                    ? "bg-white/[0.1] border-white/[0.2] text-[#F4F7FA]"
                    : "bg-white/[0.04] border-white/[0.08] text-[#8F9CAD]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActivePlaylistId(pl.id)}
                  className="px-2 font-medium hover:text-[#F4F7FA] whitespace-nowrap"
                >
                  {pl.name} ({pl.trackIds.length})
                </button>
                <button
                  type="button"
                  title={`Play ${pl.name}`}
                  aria-label={`Play ${pl.name}`}
                  onClick={() => playPlaylist(pl.id)}
                  className="px-1 text-[#FF6B4A] hover:opacity-80"
                >
                  <PlayIcon size={11} />
                </button>
                <button
                  type="button"
                  title={`Rename ${pl.name}`}
                  aria-label={`Rename ${pl.name}`}
                  onClick={() => {
                    setRenamingPlaylistId(pl.id);
                    setRenameDraft(pl.name);
                  }}
                  className="px-1 text-[#8F9CAD] hover:text-[#F4F7FA]"
                >
                  <EditIcon size={11} />
                </button>
                <button
                  type="button"
                  title={`Queue ${pl.name}`}
                  aria-label={`Queue ${pl.name}`}
                  onClick={() => queuePlaylist(pl.id)}
                  className="px-1 text-[#8F9CAD] hover:text-[#F4F7FA]"
                >
                  <AddQueueIcon size={11} />
                </button>
                <button
                  type="button"
                  title={`Delete ${pl.name}`}
                  aria-label={`Delete ${pl.name}`}
                  onClick={() => deletePlaylist(pl.id)}
                  className="px-1 text-[#8F9CAD] hover:text-red-400"
                >
                  <TrashIcon size={11} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Songs list (drawer and Zen sidebar) */}
      {compact && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pt-2 border-t border-white/[0.06]">
          {activePlaylist && (
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-[11px] font-medium text-[#F4F7FA] truncate">
                {activePlaylist.name} ({displayedTracks.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddSongsPicker((v) => !v)}
                className="inline-flex items-center gap-1 px-2 h-6 rounded text-[11px] font-medium bg-[rgba(255,107,74,0.14)] text-[#FFA892] border border-[rgba(255,107,74,0.38)] hover:bg-[rgba(255,107,74,0.22)] whitespace-nowrap"
              >
                <PlusIcon size={11} />
                <span>{showAddSongsPicker ? "Done" : "Add songs"}</span>
              </button>
            </div>
          )}

          {activePlaylist && showAddSongsPicker && (
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 space-y-1.5">
              <p className="text-[11px] font-medium text-[#8F9CAD]">
                Add from library ({availableToAdd.length} available)
              </p>
              {availableToAdd.length === 0 ? (
                <p className="text-[11px] text-[#728094]">
                  Every uploaded song is already in this playlist
                </p>
              ) : (
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {availableToAdd.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white/[0.04] text-[11px]"
                    >
                      <span className="text-[#F4F7FA] truncate">
                        {t.metadata?.title || t.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => addTrackToPlaylist(activePlaylist.id, t.id)}
                        className="px-2 h-6 rounded bg-[#FF6B4A] text-[#140805] font-medium text-[11px] shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {displayedTracks.length === 0 ? (
            <p className="text-[11px] text-[#728094] px-2 py-4 text-center">
              {activePlaylist
                ? "This playlist is empty — tap Add songs above"
                : "No songs uploaded yet"}
            </p>
          ) : (
            displayedTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrackId;
              const title = track.metadata?.title || track.name;
              const lockedPreset = track.customEnhancement?.preset;
              const lockedLabel = lockedPreset
                ? PRESET_CONFIGS[lockedPreset]?.label || lockedPreset
                : null;
              return (
                <div
                  key={track.id}
                  style={
                    isCurrent
                      ? {
                          borderColor:
                            "rgba(var(--vibe-song-rgb), var(--vibe-border-alpha))",
                        }
                      : undefined
                  }
                  className={`rounded-xl border transition-colors ${
                    isCurrent
                      ? "bg-white/[0.07]"
                      : "bg-white/[0.03] border-white/[0.07] hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 px-2.5 h-12 overflow-hidden">
                    <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                      <button
                        type="button"
                        aria-label={
                          isCurrent && isPlaying
                            ? `Pause ${title}`
                            : `Play ${title}`
                        }
                        onClick={() => {
                          if (isCurrent) {
                            setIsPlaying(!isPlaying);
                          } else {
                            selectTrack(track.id, true, {
                              switchToPlayer: false,
                            });
                            onTrackSelected?.();
                          }
                        }}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isCurrent
                            ? "bg-[#FF6B4A] text-[#140805]"
                            : "vibe-glass-control text-[#F4F7FA]"
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <PauseIcon size={13} />
                        ) : (
                          <PlayIcon size={13} className="ml-0.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isCurrent) {
                            setIsPlaying(!isPlaying);
                          } else {
                            selectTrack(track.id, true, {
                              switchToPlayer: false,
                            });
                            onTrackSelected?.();
                          }
                        }}
                        className="min-w-0 flex-1 overflow-hidden text-left"
                      >
                        <p className="text-[11px] font-medium text-[#F4F7FA] truncate leading-4">
                          {title}
                        </p>
                        <p className="text-[11px] truncate leading-3.5 flex items-center gap-1">
                          {lockedLabel ? (
                            <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                              <LockIcon size={10} className="shrink-0" />
                              <span className="truncate">{lockedLabel}</span>
                            </span>
                          ) : (
                            <span className="text-[#728094]">Auto</span>
                          )}
                        </p>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => playNextInQueue(track.id)}
                        title="Play next"
                        className="px-2 h-7 rounded-lg text-[11px] font-medium text-[#E4ECF2] vibe-glass-control inline-flex items-center gap-1"
                      >
                        <PlayNextIcon size={12} className="text-[#8F9CAD]" />
                        <span>Next</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addToQueue(track.id)}
                        title="Add to queue"
                        className="px-2 h-7 rounded-lg text-[11px] font-medium text-[#E4ECF2] vibe-glass-control inline-flex items-center gap-1"
                      >
                        <AddQueueIcon size={12} className="text-[#8F9CAD]" />
                        <span>Queue</span>
                      </button>
                      {activePlaylist ? (
                        <>
                          {displayedTracks.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label={`Move ${title} up`}
                                onClick={() =>
                                  reorderPlaylistTracks(
                                    activePlaylist.id,
                                    idx,
                                    idx - 1
                                  )
                                }
                                className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25"
                              >
                                <ArrowUpIcon size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx >= displayedTracks.length - 1}
                                aria-label={`Move ${title} down`}
                                onClick={() =>
                                  reorderPlaylistTracks(
                                    activePlaylist.id,
                                    idx,
                                    idx + 1
                                  )
                                }
                                className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25"
                              >
                                <ArrowDownIcon size={12} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            title="Remove from playlist"
                            onClick={() =>
                              removeTrackFromPlaylist(
                                activePlaylist.id,
                                track.id
                              )
                            }
                            className="p-1 text-[#8F9CAD] hover:text-red-400"
                          >
                            <CloseIcon size={12} />
                          </button>
                        </>
                      ) : (
                        playlists.length > 0 && (
                          <button
                            type="button"
                            title="Toggle playlists for this song"
                            onClick={() =>
                              setOpenTrackPickerId((prev) =>
                                prev === track.id ? null : track.id
                              )
                            }
                            className="p-1 text-[#8F9CAD] hover:text-[#FF6B4A]"
                          >
                            <FolderPlusIcon size={13} />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {!activePlaylist && openTrackPickerId === track.id && (
                    <div className="px-2.5 pb-2 pt-1.5 border-t border-white/[0.06] flex flex-wrap items-center gap-1.5">
                      {playlists.map((pl) => {
                        const included = pl.trackIds.includes(track.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() =>
                              toggleTrackInPlaylist(pl.id, track.id)
                            }
                            className={`inline-flex items-center gap-1 px-2 h-6 rounded text-[11px] font-medium border transition-colors ${
                              included
                                ? "bg-[rgba(255,107,74,0.14)] border-[rgba(255,107,74,0.52)] text-[#F4F7FA]"
                                : "bg-[#0D131C] border-white/[0.08] text-[#8F9CAD] hover:text-[#F4F7FA]"
                            }`}
                          >
                            {included && (
                              <CheckIcon size={11} className="text-[#FF6B4A]" />
                            )}
                            <span>{pl.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

const QueuePlaylistPanel = memo(QueuePlaylistPanelComponent);
export default QueuePlaylistPanel;

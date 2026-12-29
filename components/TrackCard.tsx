"use client";

import React, { memo, useEffect, useRef, useState } from "react";
import {
  AddQueueIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CloseIcon,
  EditIcon,
  FolderPlusIcon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  PlayNextIcon,
  PlusIcon,
  TrashIcon,
  VideoIcon,
} from "./Icons";
import { Playlist, Track } from "../lib/types";
import { PRESET_CONFIGS } from "../lib/presets";

interface TrackCardProps {
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  playlists?: Playlist[];
  canReorderInPlaylist?: boolean;
  playlistIndex?: number;
  playlistLength?: number;
  onSelect: () => void;
  onPlayNext?: () => void;
  onAddToQueue?: () => void;
  onToggleInPlaylist?: (playlistId: string) => void;
  onCreatePlaylistWithTrack?: (name: string) => void;
  onMoveUpInPlaylist?: () => void;
  onMoveDownInPlaylist?: () => void;
  onRemoveFromActivePlaylist?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function TrackCardComponent({
  track,
  isCurrent,
  isPlaying,
  playlists = [],
  canReorderInPlaylist = false,
  playlistIndex,
  playlistLength,
  onSelect,
  onPlayNext,
  onAddToQueue,
  onToggleInPlaylist,
  onCreatePlaylistWithTrack,
  onMoveUpInPlaylist,
  onMoveDownInPlaylist,
  onRemoveFromActivePlaylist,
  onEdit,
  onDelete,
}: TrackCardProps) {
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const menuRef = useRef<HTMLDivElement | null>(null);

  const title = track.metadata?.title || track.name;
  const lockedPreset = track.customEnhancement?.preset;
  const lockedLabel = lockedPreset
    ? PRESET_CONFIGS[lockedPreset]?.label || lockedPreset
    : null;

  useEffect(() => {
    if (!showPlaylistMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowPlaylistMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowPlaylistMenu(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPlaylistMenu]);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim() || !onCreatePlaylistWithTrack) return;
    onCreatePlaylistWithTrack(newPlaylistName.trim());
    setNewPlaylistName("");
    setShowPlaylistMenu(false);
  };

  return (
    <div
      data-testid={`track-card-${track.id}`}
      style={
        isCurrent
          ? {
              borderColor:
                "rgba(var(--vibe-song-rgb), var(--vibe-border-alpha))",
            }
          : undefined
      }
      className={`relative rounded-xl px-3 py-2 sm:py-0 sm:h-14 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
        showPlaylistMenu ? "z-40" : "z-0"
      } ${
        isCurrent
          ? "vibe-glass"
          : "vibe-glass-subtle hover:border-white/[0.15] hover:bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
        {canReorderInPlaylist &&
          typeof playlistIndex === "number" &&
          typeof playlistLength === "number" && (
            <div className="flex flex-col items-center gap-0.5 shrink-0">
              <button
                type="button"
                data-testid={`playlist-move-up-${track.id}`}
                disabled={playlistIndex === 0}
                onClick={onMoveUpInPlaylist}
                aria-label={`Move ${title} up in playlist`}
                className="p-0.5 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25 rounded transition-colors"
              >
                <ArrowUpIcon size={11} />
              </button>
              <span className="text-[11px] font-mono text-[#728094] tabular-nums leading-none">
                {playlistIndex + 1}
              </span>
              <button
                type="button"
                data-testid={`playlist-move-down-${track.id}`}
                disabled={playlistIndex >= playlistLength - 1}
                onClick={onMoveDownInPlaylist}
                aria-label={`Move ${title} down in playlist`}
                className="p-0.5 text-[#8F9CAD] hover:text-[#F4F7FA] disabled:opacity-25 rounded transition-colors"
              >
                <ArrowDownIcon size={11} />
              </button>
            </div>
          )}

        <button
          type="button"
          onClick={onSelect}
          aria-label={isCurrent && isPlaying ? `Pause ${title}` : `Play ${title}`}
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
            isCurrent
              ? "bg-[#FF6B4A] text-[#140805]"
              : "vibe-glass-control text-[#F4F7FA]"
          }`}
        >
          {isCurrent && isPlaying ? (
            <PauseIcon size={14} />
          ) : (
            <PlayIcon size={14} className="ml-0.5" />
          )}
        </button>

        <div className="min-w-0 flex-1 overflow-hidden">
          <button
            type="button"
            onClick={onSelect}
            className="text-xs font-medium text-[#F4F7FA] hover:text-white truncate text-left block w-full leading-4"
          >
            {title}
          </button>

          <p className="text-[11px] truncate leading-3.5 mt-0.5 flex items-center gap-1">
            {lockedLabel ? (
              <span className="inline-flex items-center gap-1 text-[#FFA892] truncate">
                <LockIcon size={10} className="shrink-0" />
                <span className="truncate">{lockedLabel}</span>
              </span>
            ) : (
              <span className="text-[#728094]">Auto</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 shrink-0">
        {onPlayNext && (
          <button
            type="button"
            data-testid={`play-next-btn-${track.id}`}
            onClick={onPlayNext}
            title="Play next"
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-medium text-[#E4ECF2] vibe-glass-control whitespace-nowrap"
          >
            <PlayNextIcon size={12} className="text-[#8F9CAD]" />
            <span>Next</span>
          </button>
        )}

        {onAddToQueue && (
          <button
            type="button"
            data-testid={`add-queue-btn-${track.id}`}
            onClick={onAddToQueue}
            title="Add to queue"
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-medium text-[#E4ECF2] vibe-glass-control whitespace-nowrap"
          >
            <AddQueueIcon size={12} className="text-[#8F9CAD]" />
            <span>Queue</span>
          </button>
        )}

        {(onToggleInPlaylist || onCreatePlaylistWithTrack) && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              data-testid={`playlist-menu-btn-${track.id}`}
              aria-expanded={showPlaylistMenu}
              onClick={() => setShowPlaylistMenu((v) => !v)}
              title="Playlists"
              className="inline-flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-medium text-[#E4ECF2] vibe-glass-control whitespace-nowrap"
            >
              <FolderPlusIcon size={12} className="text-[#8F9CAD]" />
              <span>Playlists</span>
            </button>

            {showPlaylistMenu && (
              <div
                data-testid={`playlist-menu-popover-${track.id}`}
                className="absolute right-0 mt-1.5 w-60 rounded-xl vibe-glass-modal p-3 z-30 space-y-2"
              >
                <div className="flex items-center justify-between px-0.5">
                  <p className="text-[11px] font-medium text-[#F4F7FA]">
                    Save to playlists
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPlaylistMenu(false)}
                    aria-label="Close playlist menu"
                    className="p-0.5 text-[#8F9CAD] hover:text-[#F4F7FA]"
                  >
                    <CloseIcon size={13} />
                  </button>
                </div>

                {playlists.length > 0 ? (
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {playlists.map((pl) => {
                      const inPlaylist = pl.trackIds.includes(track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          data-testid={`toggle-track-${track.id}-playlist-${pl.id}`}
                          onClick={() => onToggleInPlaylist?.(pl.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2 h-7 rounded-lg text-left text-[11px] transition-colors ${
                            inPlaylist
                              ? "bg-[rgba(255,107,74,0.16)] text-[#F4F7FA]"
                              : "text-[#E4ECF2] hover:bg-white/[0.06]"
                          }`}
                        >
                          <span className="truncate">{pl.name}</span>
                          {inPlaylist ? (
                            <CheckIcon size={12} className="text-[#FF6B4A] shrink-0" />
                          ) : (
                            <span className="text-[11px] text-[#728094] font-mono tabular-nums">
                              {pl.trackIds.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#728094] px-0.5">
                    No playlists yet
                  </p>
                )}

                {onCreatePlaylistWithTrack && (
                  <form
                    onSubmit={handleCreatePlaylist}
                    className="flex gap-1.5 pt-2 border-t border-white/[0.08]"
                  >
                    <input
                      type="text"
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      placeholder="New playlist"
                      className="flex-1 min-w-0 px-2 h-7 text-[11px] text-[#F4F7FA] bg-white/[0.05] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60"
                    />
                    <button
                      type="submit"
                      className="px-2 h-7 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] shrink-0 inline-flex items-center gap-1"
                    >
                      <PlusIcon size={11} />
                      <span>Create</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {onRemoveFromActivePlaylist && (
          <button
            type="button"
            data-testid={`remove-from-playlist-btn-${track.id}`}
            onClick={onRemoveFromActivePlaylist}
            title="Remove from playlist"
            aria-label={`Remove ${title} from this playlist`}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-medium text-[#8F9CAD] hover:text-amber-300 vibe-glass-control whitespace-nowrap"
          >
            <CloseIcon size={12} />
            <span>Remove</span>
          </button>
        )}

        {track.metadata?.youtubeUrl && (
          <a
            href={track.metadata.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Watch video"
            className="p-1.5 text-[#8F9CAD] hover:text-[#F4F7FA] hover:bg-white/[0.06] rounded-lg transition-colors"
          >
            <VideoIcon size={14} />
          </a>
        )}
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit info for ${title}`}
          className="p-1.5 text-[#8F9CAD] hover:text-[#F4F7FA] hover:bg-white/[0.06] rounded-lg transition-colors"
        >
          <EditIcon size={14} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${title} from library`}
          className="p-1.5 text-[#8F9CAD] hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <TrashIcon size={14} />
        </button>
      </div>
    </div>
  );
}

const TrackCard = memo(TrackCardComponent);
export default TrackCard;

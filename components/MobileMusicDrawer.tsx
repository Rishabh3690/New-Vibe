"use client";

import React, { memo } from "react";
import { CloseIcon, QueueIcon, UploadIcon } from "./Icons";
import QueuePlaylistPanel from "./QueuePlaylistPanel";

interface MobileMusicDrawerProps {
  open: boolean;
  onClose: () => void;
  onTriggerUpload?: () => void;
}

function MobileMusicDrawerComponent({
  open,
  onClose,
  onTriggerUpload,
}: MobileMusicDrawerProps) {
  if (!open) return null;

  return (
    <div
      data-testid="mobile-music-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Songs, queue and playlists"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="vibe-sheet-up relative z-10 w-full max-w-2xl mx-auto max-h-[84dvh] rounded-t-2xl vibe-glass-modal border-b-0 p-4 flex flex-col gap-3">
        <div className="w-8 h-1 bg-white/20 rounded-full mx-auto shrink-0" />

        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2">
            <QueueIcon size={15} className="text-[#FF6B4A]" />
            <h2 className="text-xs font-medium text-[#F4F7FA]">
              Songs, playlists and queue
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {onTriggerUpload && (
              <button
                type="button"
                onClick={() => {
                  onTriggerUpload();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors"
              >
                <UploadIcon size={13} />
                <span>Add song</span>
              </button>
            )}
            <button
              type="button"
              data-testid="close-music-drawer-btn"
              onClick={onClose}
              aria-label="Close songs and playlists drawer"
              className="w-8 h-8 rounded-lg vibe-glass-control flex items-center justify-center text-[#F4F7FA]"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <QueuePlaylistPanel compact={true} onTrackSelected={onClose} />
        </div>
      </div>
    </div>
  );
}

const MobileMusicDrawer = memo(MobileMusicDrawerComponent);
export default MobileMusicDrawer;

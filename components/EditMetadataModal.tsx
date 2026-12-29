"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckIcon, CloseIcon, ImageIcon, TrashIcon } from "./Icons";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "../store/useStore";

const MAX_COVER_IMAGE_BYTES = 2 * 1024 * 1024;

export default function EditMetadataModal() {
  const editingTrackId = useStore((s) => s.editingTrackId);
  const tracks = useStore((s) => s.tracks);
  const setEditingTrackId = useStore((s) => s.setEditingTrackId);
  const updateTrackMetadata = useStore((s) => s.updateTrackMetadata);
  const addToast = useStore((s) => s.addToast);

  const track = tracks.find((t) => t.id === editingTrackId) || null;

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [year, setYear] = useState("");
  const [coverArtDataUrl, setCoverArtDataUrl] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!track) return;
    const t = setTimeout(() => {
      setTitle(track.metadata?.title || track.name);
      setArtist(track.metadata?.artist || "");
      setAlbum(track.metadata?.album || "");
      setYear(track.metadata?.year || "");
      setCoverArtDataUrl(track.metadata?.coverArtDataUrl || null);
    }, 0);
    return () => clearTimeout(t);
  }, [track]);

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      addToast("Choose a valid image file", "error");
      return;
    }
    if (file.size > MAX_COVER_IMAGE_BYTES) {
      addToast("Cover image must be under 2 MB", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCoverArtDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!track) return;
    const cleanTitle = title.trim() || track.name;
    await updateTrackMetadata(track.id, {
      ...track.metadata,
      title: cleanTitle,
      artist: artist.trim() || undefined,
      album: album.trim() || undefined,
      year: year.trim() || undefined,
      coverArtDataUrl,
    });
    setEditingTrackId(null);
  };

  return (
    <AnimatePresence>
      {track && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-metadata-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-2xl vibe-glass-modal p-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2
                id="edit-metadata-modal-title"
                className="text-xs font-medium text-[#F4F7FA]"
              >
                Edit song info
              </h2>
              <button
                type="button"
                onClick={() => setEditingTrackId(null)}
                aria-label="Close edit metadata dialog"
                className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] rounded-lg hover:bg-white/[0.07] transition-colors"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-black/40 border border-white/[0.09] overflow-hidden flex items-center justify-center shrink-0">
                  {coverArtDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverArtDataUrl}
                      alt="Cover art preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon size={20} className="text-[#728094]" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="px-3 h-8 text-[11px] font-medium text-[#F4F7FA] vibe-glass-control rounded-lg"
                  >
                    Upload cover (≤ 2 MB)
                  </button>
                  {coverArtDataUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverArtDataUrl(null)}
                      aria-label="Remove cover art"
                      className="p-1.5 text-[#8F9CAD] hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                    >
                      <TrashIcon size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="meta-title-input"
                  className="block text-[11px] font-medium text-[#8F9CAD] mb-1"
                >
                  Title
                </label>
                <input
                  id="meta-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 h-9 text-xs text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 transition-colors"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="meta-artist-input"
                  className="block text-[11px] font-medium text-[#8F9CAD] mb-1"
                >
                  Artist
                </label>
                <input
                  id="meta-artist-input"
                  type="text"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 h-9 text-xs text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 transition-colors placeholder:text-[#728094]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label
                    htmlFor="meta-album-input"
                    className="block text-[11px] font-medium text-[#8F9CAD] mb-1"
                  >
                    Album
                  </label>
                  <input
                    id="meta-album-input"
                    type="text"
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 h-9 text-xs text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 transition-colors placeholder:text-[#728094]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="meta-year-input"
                    className="block text-[11px] font-medium text-[#8F9CAD] mb-1"
                  >
                    Year
                  </label>
                  <input
                    id="meta-year-input"
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2025"
                    className="w-full px-3 h-9 text-xs font-mono tabular-nums text-[#F4F7FA] bg-white/[0.04] border border-white/[0.09] rounded-lg focus:outline-none focus:border-[#FF6B4A]/60 transition-colors placeholder:text-[#728094]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setEditingTrackId(null)}
                  className="px-3 h-8 text-[11px] font-medium text-[#8F9CAD] hover:text-[#F4F7FA] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 h-8 text-[11px] font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] rounded-lg transition-colors"
                >
                  <CheckIcon size={13} />
                  <span>Save</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

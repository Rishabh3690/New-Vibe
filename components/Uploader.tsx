"use client";

import React, { useCallback, useState } from "react";
import { UploadIcon } from "./Icons";
import { useStore } from "../store/useStore";
import { AUDIO_FILE_ACCEPT, validateAudioFile } from "../lib/errors";
import { extractTrackMetadata } from "../lib/id3";
import { analyzeAudioBuffer, encodeWavSnippetBase64 } from "../lib/audioAnalyze";
import { Track } from "../lib/types";
import { useSongAnalysis } from "../hooks/useSongAnalysis";
import VibeMark from "./VibeMark";

interface UploaderProps {
  uploadInputRef: React.RefObject<HTMLInputElement | null>;
  compact?: boolean;
}

export function useAudioUploadHandler() {
  const addTrack = useStore((s) => s.addTrack);
  const selectTrack = useStore((s) => s.selectTrack);
  const setAnalyzingState = useStore((s) => s.setAnalyzingState);
  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const addToast = useStore((s) => s.addToast);
  const { analyzeTrackWithAPI } = useSongAnalysis();

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      let selectedFirstInBatch = false;

      for (const file of files) {
        const validation = validateAudioFile(file);
        if (!validation.valid) {
          addToast(validation.error || "Unsupported audio file", "error");
          continue;
        }
        if (validation.largeWarning) {
          addToast(
            `"${file.name}" is large (>100 MB) — decoding locally`,
            "info",
            3200
          );
        }

        setAnalyzingState(true, file.name);
        let decodeCtx: AudioContext | null = null;

        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          decodeCtx = new AudioCtx();

          const arrayBuf = await file.arrayBuffer();
          const audioBuffer = await decodeCtx.decodeAudioData(arrayBuf);

          const [metadata, analysis] = await Promise.all([
            extractTrackMetadata(file, file.name),
            Promise.resolve(analyzeAudioBuffer(audioBuffer)),
          ]);

          const wavSnippetBase64 = encodeWavSnippetBase64(audioBuffer, 8);

          const trackId =
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

          const newTrack: Track = {
            id: trackId,
            name: metadata.title || file.name,
            blob: file,
            duration: Number(audioBuffer.duration.toFixed(2)),
            createdAt: Date.now(),
            analysis,
            metadata,
          };

          const shouldPlayNow = !selectedFirstInBatch;
          const saved = await addTrack(newTrack, {
            selectAsCurrent: shouldPlayNow,
            switchToPlayer: false,
          });
          if (saved) {
            if (shouldPlayNow) {
              selectedFirstInBatch = true;
              selectTrack(newTrack.id, true);
              setIsPlaying(true);
            }
            addToast(
              `Loaded "${newTrack.metadata.title}"`,
              "success",
              2200
            );
            void analyzeTrackWithAPI(
              newTrack,
              wavSnippetBase64,
              "audio/wav",
              false
            );
          }
        } catch {
          addToast(
            `Could not decode "${file.name}". Try a standard MP3, WAV, FLAC, OGG, M4A, or Opus file.`,
            "error"
          );
        } finally {
          if (decodeCtx) {
            await decodeCtx.close().catch(() => {});
          }
          setAnalyzingState(false, null);
        }
      }
    },
    [
      addToast,
      addTrack,
      analyzeTrackWithAPI,
      selectTrack,
      setAnalyzingState,
      setIsPlaying,
    ]
  );

  return { processFiles };
}

export default function Uploader({
  uploadInputRef,
  compact = false,
}: UploaderProps) {
  const isAnalyzing = useStore((s) => s.isAnalyzing);
  const analyzingFileName = useStore((s) => s.analyzingFileName);
  const { processFiles } = useAudioUploadHandler();
  const [dragging, setDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl vibe-glass transition-colors duration-150 overflow-hidden ${
        dragging
          ? "border-[#FF6B4A]/70 bg-[rgba(255,107,74,0.08)]"
          : "hover:border-white/[0.16]"
      } ${compact ? "px-4 h-[60px] flex items-center" : "p-6 sm:p-10"}`}
    >
      <input
        ref={uploadInputRef}
        data-testid="file-upload-input"
        type="file"
        accept={AUDIO_FILE_ACCEPT}
        multiple
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload audio song file"
      />

      {compact ? (
        <div className="w-full flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <VibeMark size={22} className="shrink-0" />
            <p className="text-xs font-medium text-[#F4F7FA] truncate">
              {isAnalyzing && analyzingFileName
                ? `Loading "${analyzingFileName}"…`
                : "Drop audio files here"}
            </p>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] active:scale-[0.98] transition-colors disabled:opacity-55 whitespace-nowrap shrink-0"
          >
            <UploadIcon size={13} />
            <span>{isAnalyzing ? "Loading…" : "Add audio"}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <div className="space-y-4 min-w-0 max-w-lg">
            <VibeMark size={38} />

            <div className="space-y-2">
              <h1 className="text-xl sm:text-3xl font-medium text-[#F4F7FA] leading-tight">
                {isAnalyzing && analyzingFileName
                  ? `Loading "${analyzingFileName}"…`
                  : "Drop an audio file"}
              </h1>
              <p className="text-xs text-[#8F9CAD] leading-relaxed">
                Local playback with real-time mastering, sound boost, and reactive spectrum bars.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 h-9 rounded-lg text-xs font-medium text-[#140805] bg-[#FF6B4A] hover:bg-[#FF8B6F] active:scale-[0.98] transition-colors disabled:opacity-55 whitespace-nowrap"
              >
                <UploadIcon size={14} />
                <span>{isAnalyzing ? "Loading audio…" : "Open audio"}</span>
              </button>
              <span className="text-[11px] font-mono text-[#728094]">
                MP3 · WAV · FLAC · OGG · M4A · Opus · AIFF · WMA
              </span>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden sm:flex items-end gap-1.5 h-20 px-4 py-3 rounded-xl border border-white/[0.08] bg-black/25 shrink-0"
          >
            {[28, 52, 76, 44, 90, 64, 38, 72, 48, 30].map((pct, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-[#FF6B4A]"
                style={{ height: `${pct}%`, opacity: 0.25 + (pct / 100) * 0.65 }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

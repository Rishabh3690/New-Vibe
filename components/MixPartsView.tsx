"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  FlipIcon,
  LayersIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  ResetIcon,
  ScissorsIcon,
  ShuffleIcon,
  TrashIcon,
} from "./Icons";
import { useStore } from "../store/useStore";
import {
  buildMixExportPlan,
  buildPresetSegment,
  buildSegmentsFromSections,
  computeMixBpmRange,
  computeTotalActiveDuration,
  invertActiveSegments,
  mergeActiveSegments,
  MIN_SEGMENT_SEC,
  normalizeSegments,
  pruneMixTrackIds,
  SegmentPresetKind,
  sortMixTracksByBpm,
  VALID_CROSSFADES,
} from "../lib/segments";
import { exportMixToWav, MergeWavProgress } from "../lib/audioMerge";
import { formatTimestamp } from "../lib/format";
import { MixCrossfadeSec, SavedMix, SongSegment, Track } from "../lib/types";
import { DEFAULT_ANALYSIS } from "../lib/errors";

interface MixPartsViewProps {
  currentTime: number;
  isPlaying: boolean;
  currentTrackId: string | null;
  onSeek: (seconds: number) => void;
  onPlayTrackAt: (trackId: string, startSec: number) => void;
  onTogglePlay: () => void;
  onTriggerUpload?: () => void;
}

const PRESET_BUTTONS: Array<{ kind: SegmentPresetKind; label: string }> = [
  { kind: "intro", label: "Intro" },
  { kind: "drop", label: "Drop" },
  { kind: "hook", label: "Hook" },
  { kind: "body", label: "Trim ends" },
  { kind: "full", label: "Full song" },
];

const MIX_BLOCK_COLORS = [
  "bg-[#FF6B4A]/35 border-[#FF6B4A]/65",
  "bg-[#38BDF8]/25 border-[#38BDF8]/55",
  "bg-[#34D399]/25 border-[#34D399]/55",
  "bg-[#A78BFA]/25 border-[#A78BFA]/55",
  "bg-[#FBBF24]/25 border-[#FBBF24]/55",
];

function createSegmentId(): string {
  return `seg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

function createTrackExportMeta(prefix: string): { id: string; createdAt: number } {
  const now = Date.now();
  return {
    id: `${prefix}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  };
}

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function MixPartsView({
  currentTime,
  isPlaying,
  currentTrackId,
  onSeek,
  onPlayTrackAt,
  onTogglePlay,
  onTriggerUpload,
}: MixPartsViewProps) {
  const tracks = useStore((s) => s.tracks);
  const savedMixes = useStore((s) => s.savedMixes);
  const activeMixSession = useStore((s) => s.activeMixSession);
  const mode = useStore((s) => s.mixSubTab);
  const setMode = useStore((s) => s.setMixSubTab);
  const loopTrack = useStore((s) => s.loopTrack);
  const setLoopTrack = useStore((s) => s.setLoopTrack);
  const setTrackParts = useStore((s) => s.setTrackParts);
  const toggleTrackPartsEnabled = useStore((s) => s.toggleTrackPartsEnabled);
  const clearTrackParts = useStore((s) => s.clearTrackParts);
  const saveMix = useStore((s) => s.saveMix);
  const updateMix = useStore((s) => s.updateMix);
  const deleteMix = useStore((s) => s.deleteMix);
  const playMix = useStore((s) => s.playMix);
  const stopActiveMix = useStore((s) => s.stopActiveMix);
  const addTrack = useStore((s) => s.addTrack);
  const addToast = useStore((s) => s.addToast);

  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(
    currentTrackId || tracks[0]?.id || null
  );

  // Draft range inputs for Song Part Selector
  const [draftStart, setDraftStart] = useState<number>(0);
  const [draftEnd, setDraftEnd] = useState<number>(15);
  const [draftLabel, setDraftLabel] = useState<string>("");

  // Inline segment edit state
  const [editingSegId, setEditingSegId] = useState<string | null>(null);
  const [editSegLabel, setEditSegLabel] = useState<string>("");
  const [editSegStart, setEditSegStart] = useState<number>(0);
  const [editSegEnd, setEditSegEnd] = useState<number>(0);

  // Timeline drag selection state
  const dragOriginRef = useRef<number | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Merge Songs builder state
  const [editingMixId, setEditingMixId] = useState<string | null>(null);
  const [mixName, setMixName] = useState<string>("");
  const [mixTrackIds, setMixTrackIds] = useState<string[]>([]);
  const [crossfadeSec, setCrossfadeSec] = useState<MixCrossfadeSec>(2);
  const [respectParts, setRespectParts] = useState<boolean>(true);
  const [exportProgress, setExportProgress] = useState<MergeWavProgress | null>(
    null
  );
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportUrl, setLastExportUrl] = useState<{
    url: string;
    name: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const exportUrlRef = useRef<string | null>(null);

  const trackMap = useMemo(() => {
    const m = new Map<string, Track>();
    for (const t of tracks) m.set(t.id, t);
    return m;
  }, [tracks]);

  const effectiveSelectedTrackId =
    selectedTrackId && trackMap.has(selectedTrackId)
      ? selectedTrackId
      : currentTrackId && trackMap.has(currentTrackId)
      ? currentTrackId
      : tracks[0]?.id || null;

  const selectedTrack = effectiveSelectedTrackId
    ? trackMap.get(effectiveSelectedTrackId) || null
    : null;
  const trackDuration =
    selectedTrack && Number.isFinite(selectedTrack.duration)
      ? Math.max(0, selectedTrack.duration)
      : 0;

  const handleSelectTrack = (trackId: string) => {
    setSelectedTrackId(trackId);
    setEditingSegId(null);
    const next = trackMap.get(trackId);
    const dur = next && Number.isFinite(next.duration) ? Math.max(0, next.duration) : 0;
    setDraftStart(0);
    setDraftEnd(
      dur > 0 ? Number(Math.min(dur, Math.max(MIN_SEGMENT_SEC, Math.min(20, dur))).toFixed(1)) : 15
    );
    setDraftLabel("");
  };

  // Cleanup any in-flight export or object URL when leaving the tab
  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      if (exportUrlRef.current) {
        URL.revokeObjectURL(exportUrlRef.current);
        exportUrlRef.current = null;
      }
    };
  }, []);

  const customParts = selectedTrack?.customParts;
  const configuredSegments: SongSegment[] = customParts?.segments
    ? normalizeSegments(customParts.segments, trackDuration)
    : [];

  const partsEnabled = Boolean(customParts?.enabled);
  const activeMerged = partsEnabled
    ? mergeActiveSegments(configuredSegments, trackDuration)
    : [];
  const activePlayableSec = computeTotalActiveDuration(
    activeMerged,
    trackDuration
  );
  const keptPercent =
    trackDuration > 0 && partsEnabled && activeMerged.length > 0
      ? Math.min(100, Math.round((activePlayableSec / trackDuration) * 100))
      : 100;

  const isSelectedPlayingNow =
    selectedTrack !== null && currentTrackId === selectedTrack.id;
  const effectiveDraftStart =
    trackDuration > 0
      ? Math.max(0, Math.min(Math.max(0, trackDuration - MIN_SEGMENT_SEC), draftStart))
      : 0;
  const effectiveDraftEnd =
    trackDuration > 0
      ? Math.max(
          Math.min(trackDuration, effectiveDraftStart + MIN_SEGMENT_SEC),
          Math.min(trackDuration, draftEnd)
        )
      : draftEnd;
  const livePlayheadSec = isSelectedPlayingNow
    ? Math.max(0, Math.min(trackDuration, currentTime))
    : 0;

  // Prune deleted tracks from mix draft dynamically
  const validTrackIds = useMemo(() => new Set(tracks.map((t) => t.id)), [tracks]);
  const cleanMixTrackIds = useMemo(
    () => pruneMixTrackIds(mixTrackIds, validTrackIds),
    [mixTrackIds, validTrackIds]
  );

  const isMobileViewport =
    typeof window !== "undefined" ? window.innerWidth < 768 : false;

  const exportPlan = useMemo(
    () =>
      buildMixExportPlan(
        cleanMixTrackIds,
        trackMap,
        respectParts,
        crossfadeSec,
        isMobileViewport
      ),
    [cleanMixTrackIds, crossfadeSec, isMobileViewport, respectParts, trackMap]
  );

  const mixBpmRange = useMemo(
    () => computeMixBpmRange(cleanMixTrackIds, trackMap),
    [cleanMixTrackIds, trackMap]
  );

  const saveSegmentsList = async (
    nextList: SongSegment[],
    enableAfter = true,
    silent = false
  ) => {
    if (!selectedTrack) return;
    const normalized = normalizeSegments(nextList, trackDuration);
    if (normalized.length === 0) {
      await setTrackParts(selectedTrack.id, null, silent);
      return;
    }
    await setTrackParts(
      selectedTrack.id,
      {
        enabled: enableAfter,
        segments: normalized,
      },
      silent
    );
  };

  const handleAddDraftSegment = async () => {
    if (!selectedTrack || trackDuration < MIN_SEGMENT_SEC) return;
    const s = effectiveDraftStart;
    const e = effectiveDraftEnd;
    if (e - s < MIN_SEGMENT_SEC) {
      addToast("Select a part at least 0.3s long", "error", 2000);
      return;
    }
    const label = draftLabel.trim() || `Part ${configuredSegments.length + 1}`;
    const newSeg: SongSegment = {
      id: createSegmentId(),
      label: label.slice(0, 32),
      start: Number(s.toFixed(2)),
      end: Number(e.toFixed(2)),
      enabled: true,
    };
    await saveSegmentsList([...configuredSegments, newSeg], true);
    setDraftLabel("");
  };

  const handleApplyPreset = async (kind: SegmentPresetKind) => {
    if (!selectedTrack) return;
    if (kind === "full") {
      await clearTrackParts(selectedTrack.id);
      return;
    }
    const seg = buildPresetSegment(selectedTrack, kind, trackDuration);
    if (!seg) return;
    await saveSegmentsList([seg], true);
    setDraftStart(seg.start);
    setDraftEnd(seg.end);
  };

  const handleAutoDetectSections = async () => {
    if (!selectedTrack) return;
    const detected = buildSegmentsFromSections(selectedTrack, trackDuration);
    if (detected.length === 0) return;
    await saveSegmentsList(detected, true, true);
    addToast(`Loaded ${detected.length} detected sections`, "success", 2200);
  };

  const handleInvertSelection = async () => {
    if (!selectedTrack || trackDuration < MIN_SEGMENT_SEC) return;
    if (activeMerged.length === 0) {
      addToast("Add an active part first to invert", "info", 2000);
      return;
    }
    const inverted = invertActiveSegments(activeMerged, trackDuration);
    if (inverted.length === 0) {
      addToast("Nothing left after inverting full song", "info", 2000);
      return;
    }
    await saveSegmentsList(inverted, true, true);
    addToast(`Inverted to ${inverted.length} kept ${inverted.length === 1 ? "part" : "parts"}`, "success", 2000);
  };

  const handleDuplicateSegment = async (seg: SongSegment) => {
    const dur = Math.max(MIN_SEGMENT_SEC, seg.end - seg.start);
    const nextStart = Math.min(Math.max(0, trackDuration - dur), seg.end);
    const copy: SongSegment = {
      id: createSegmentId(),
      label: `${seg.label} copy`.slice(0, 32),
      start: Number(nextStart.toFixed(2)),
      end: Number(Math.min(trackDuration, nextStart + dur).toFixed(2)),
      enabled: true,
    };
    await saveSegmentsList([...configuredSegments, copy], true, true);
    addToast(`Duplicated "${seg.label}"`, "info", 1600);
  };

  const handleStartEditSegment = (seg: SongSegment) => {
    setEditingSegId(seg.id);
    setEditSegLabel(seg.label);
    setEditSegStart(seg.start);
    setEditSegEnd(seg.end);
  };

  const handleSaveEditSegment = async () => {
    if (!editingSegId) return;
    const s = Math.max(0, Math.min(trackDuration - MIN_SEGMENT_SEC, editSegStart));
    const e = Math.max(s + MIN_SEGMENT_SEC, Math.min(trackDuration, editSegEnd));
    const next = configuredSegments.map((seg) =>
      seg.id === editingSegId
        ? {
            ...seg,
            label: editSegLabel.trim().slice(0, 32) || seg.label,
            start: Number(s.toFixed(2)),
            end: Number(e.toFixed(2)),
          }
        : seg
    );
    await saveSegmentsList(next, partsEnabled || true, true);
    setEditingSegId(null);
    addToast("Updated part", "success", 1600);
  };

  const handleToggleSegment = async (segId: string) => {
    const next = configuredSegments.map((s) =>
      s.id === segId ? { ...s, enabled: !s.enabled } : s
    );
    const anyOn = next.some((s) => s.enabled);
    await saveSegmentsList(next, anyOn, true);
  };

  const handleRemoveSegment = async (segId: string) => {
    if (editingSegId === segId) setEditingSegId(null);
    const next = configuredSegments.filter((s) => s.id !== segId);
    await saveSegmentsList(next, next.some((s) => s.enabled), true);
  };

  const handlePreviewSegment = (seg: SongSegment) => {
    if (!selectedTrack) return;
    onPlayTrackAt(selectedTrack.id, seg.start);
  };

  const getTimelineSecFromClientX = (clientX: number): number => {
    const el = timelineRef.current;
    if (!el || trackDuration <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * trackDuration).toFixed(2));
  };

  const handleTimelinePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!selectedTrack || trackDuration <= 0) return;
    const sec = getTimelineSecFromClientX(e.clientX);
    dragOriginRef.current = sec;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDraftStart(sec);
    setDraftEnd(Number(Math.min(trackDuration, sec + MIN_SEGMENT_SEC).toFixed(2)));
  };

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current === null || trackDuration <= 0) return;
    const sec = getTimelineSecFromClientX(e.clientX);
    const origin = dragOriginRef.current;
    if (Math.abs(sec - origin) < 0.2) return;
    const s = Math.min(origin, sec);
    const end = Math.max(origin, sec);
    setDraftStart(Number(s.toFixed(2)));
    setDraftEnd(Number(Math.max(s + MIN_SEGMENT_SEC, end).toFixed(2)));
  };

  const handleTimelinePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current === null || !selectedTrack) return;
    const sec = getTimelineSecFromClientX(e.clientX);
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (Math.abs(sec - origin) < 0.35) {
      // Short click/tap seeks cleanly
      if (currentTrackId === selectedTrack.id) {
        onSeek(sec);
      } else {
        onPlayTrackAt(selectedTrack.id, sec);
      }
      setDraftStart(Math.min(sec, Math.max(0, trackDuration - MIN_SEGMENT_SEC)));
      if (effectiveDraftEnd <= sec + MIN_SEGMENT_SEC) {
        setDraftEnd(Number(Math.min(trackDuration, sec + 10).toFixed(1)));
      }
    }
  };

  const handleExportSingleCutWav = async () => {
    if (!selectedTrack || exportProgress) return;
    setExportError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await exportMixToWav({
        trackIds: [selectedTrack.id],
        trackMap,
        respectParts: true,
        crossfadeSec: 0,
        isMobile: isMobileViewport,
        signal: controller.signal,
        onProgress: setExportProgress,
      });
      const baseTitle = selectedTrack.metadata?.title || selectedTrack.name;
      const finalName = `${baseTitle} (Cut)`.slice(0, 80);
      if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
      const dlUrl = URL.createObjectURL(result.blob);
      exportUrlRef.current = dlUrl;
      setLastExportUrl({
        url: dlUrl,
        name: `${finalName.replace(/[^a-z0-9-_ ]+/gi, "").trim() || "vibe-cut"}.wav`,
      });
      const analysis = result.analysis
        ? { ...result.analysis, apiAnalyzed: false, apiAnalyzing: false }
        : { ...DEFAULT_ANALYSIS, apiAnalyzed: false, apiAnalyzing: false };
      const exportMeta = createTrackExportMeta("cutwav");
      await addTrack(
        {
          id: exportMeta.id,
          name: finalName,
          blob: result.blob,
          duration: result.durationSec,
          createdAt: exportMeta.createdAt,
          analysis,
          metadata: {
            title: finalName,
            artist: selectedTrack.metadata?.artist || "VIBE Cut",
            genre: selectedTrack.metadata?.genre || "Cut Edit",
          },
        },
        { selectAsCurrent: false, switchToPlayer: false }
      );
      addToast(`Saved cut WAV to Library (${formatTimestamp(result.durationSec)})`, "success", 2800);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        addToast("Export canceled", "info", 1800);
      } else {
        const msg = err instanceof Error ? err.message : "Could not export cut WAV";
        setExportError(msg);
        addToast(msg, "error", 3200);
      }
    } finally {
      abortRef.current = null;
      setExportProgress(null);
    }
  };

  const handleAddTrackToMix = (trackId: string) => {
    setMixTrackIds((prev) => [...prev, trackId]);
  };

  const handleAddAllToMix = () => {
    setMixTrackIds(tracks.map((t) => t.id));
    addToast(`Added all ${tracks.length} songs`, "info", 1800);
  };

  const handleSortMixByBpm = () => {
    setMixTrackIds((prev) => sortMixTracksByBpm(pruneMixTrackIds(prev, validTrackIds), trackMap));
    addToast("Sorted queue by BPM energy flow", "info", 1800);
  };

  const handleReverseMix = () => {
    setMixTrackIds((prev) => [...pruneMixTrackIds(prev, validTrackIds)].reverse());
  };

  const handleShuffleMix = () => {
    setMixTrackIds((prev) => shuffleList(pruneMixTrackIds(prev, validTrackIds)));
  };

  const handleMoveMixItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= cleanMixTrackIds.length) return;
    const copy = [...cleanMixTrackIds];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setMixTrackIds(copy);
  };

  const handleRemoveMixItem = (idx: number) => {
    setMixTrackIds(cleanMixTrackIds.filter((_, i) => i !== idx));
  };

  const handleLoadMixIntoEditor = (mix: SavedMix) => {
    setEditingMixId(mix.id);
    setMixName(mix.name);
    setMixTrackIds(pruneMixTrackIds(mix.trackIds, validTrackIds));
    setCrossfadeSec(mix.crossfadeSec);
    setRespectParts(mix.respectParts);
    addToast(`Editing "${mix.name}"`, "info", 1600);
  };

  const handleDuplicateMix = (mix: SavedMix) => {
    saveMix(
      `${mix.name} copy`.slice(0, 60),
      mix.trackIds,
      mix.crossfadeSec,
      mix.respectParts
    );
  };

  const handleSaveMix = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName =
      cleanMixTrackIds.length > 0
        ? `Mix (${cleanMixTrackIds.length} songs)`
        : "Untitled Mix";
    const finalName = mixName.trim() || fallbackName;
    if (editingMixId) {
      const updated = updateMix(editingMixId, {
        name: finalName,
        trackIds: cleanMixTrackIds,
        crossfadeSec,
        respectParts,
      });
      if (updated) {
        setEditingMixId(null);
        setMixName("");
      }
      return;
    }
    const created = saveMix(
      finalName,
      cleanMixTrackIds,
      crossfadeSec,
      respectParts
    );
    if (created) {
      setMixName("");
    }
  };

  const handleExportWav = async () => {
    if (exportProgress) return;
    setExportError(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await exportMixToWav({
        trackIds: cleanMixTrackIds,
        trackMap,
        respectParts,
        crossfadeSec,
        isMobile: isMobileViewport,
        signal: controller.signal,
        onProgress: setExportProgress,
      });

      const finalName = (
        mixName.trim() || `VIBE Mix (${cleanMixTrackIds.length} songs)`
      ).slice(0, 80);

      if (exportUrlRef.current) {
        URL.revokeObjectURL(exportUrlRef.current);
      }
      const dlUrl = URL.createObjectURL(result.blob);
      exportUrlRef.current = dlUrl;
      setLastExportUrl({
        url: dlUrl,
        name: `${finalName.replace(/[^a-z0-9-_ ]+/gi, "").trim() || "vibe-mix"}.wav`,
      });

      const analysis = result.analysis
        ? { ...result.analysis, apiAnalyzed: false, apiAnalyzing: false }
        : {
            ...DEFAULT_ANALYSIS,
            apiAnalyzed: false,
            apiAnalyzing: false,
          };

      const mergedTrack: Track = {
        id: `mixwav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: finalName,
        blob: result.blob,
        duration: result.durationSec,
        createdAt: Date.now(),
        analysis,
        metadata: {
          title: finalName,
          artist: "VIBE Mix",
          genre: "Merged Mix",
        },
      };

      const ok = await addTrack(mergedTrack, {
        selectAsCurrent: false,
        switchToPlayer: false,
      });
      if (ok) {
        addToast(
          `Merged WAV saved to Library (${formatTimestamp(result.durationSec)})`,
          "success",
          2800
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        addToast("Export canceled", "info", 1800);
      } else {
        const msg = err instanceof Error ? err.message : "Could not export WAV mix";
        setExportError(msg);
        addToast(msg, "error", 3200);
      }
    } finally {
      abortRef.current = null;
      setExportProgress(null);
    }
  };

  const handleCancelExport = () => {
    abortRef.current?.abort();
  };

  if (tracks.length === 0) {
    return (
      <section
        data-testid="mix-parts-empty"
        className="vibe-enter rounded-2xl vibe-glass p-6 sm:p-10 max-w-xl mx-auto my-auto text-center space-y-4"
      >
        <div className="w-12 h-12 rounded-xl bg-[#FF6B4A]/14 border border-[#FF6B4A]/35 text-[#FF6B4A] flex items-center justify-center mx-auto">
          <ScissorsIcon size={22} />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-base font-medium text-[#F4F7FA]">
            Cut parts &amp; merge songs
          </h1>
          <p className="text-xs text-[#8F9CAD] max-w-sm mx-auto">
            Upload audio tracks first to cut exact song sections or merge songs into one continuous auto-playing mix.
          </p>
        </div>
        {onTriggerUpload && (
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-lg text-xs font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors"
          >
            <PlusIcon size={15} />
            <span>Upload songs</span>
          </button>
        )}
      </section>
    );
  }

  return (
    <div
      data-testid="mix-parts-view"
      className="vibe-enter space-y-3 sm:space-y-4 pb-6 max-w-[1280px] w-full mx-auto"
    >
      {/* Header + Sub-mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-medium text-[#F4F7FA] leading-5">
            {mode === "parts" ? "Song Part Selector" : "Merge Songs"}
          </h1>
          <p className="text-[11px] text-[#8F9CAD] mt-0.5">
            {mode === "parts"
              ? "Drag on the timeline or use presets — unselected parts jump automatically"
              : "Combine songs & cut parts into one smooth continuous auto-playing mix"}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Cut and merge mode"
          className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl vibe-glass shrink-0 w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            data-testid="subtab-parts"
            aria-selected={mode === "parts"}
            onClick={() => setMode("parts")}
            className={`inline-flex items-center justify-center gap-1.5 px-3 h-9 sm:h-8 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === "parts"
                ? "bg-[#FF6B4A] text-[#140805]"
                : "text-[#8F9CAD] hover:text-[#F4F7FA]"
            }`}
          >
            <ScissorsIcon size={13} />
            <span>Song Parts</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="subtab-merge"
            aria-selected={mode === "merge"}
            onClick={() => setMode("merge")}
            className={`inline-flex items-center justify-center gap-1.5 px-3 h-9 sm:h-8 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === "merge"
                ? "bg-[#FF6B4A] text-[#140805]"
                : "text-[#8F9CAD] hover:text-[#F4F7FA]"
            }`}
          >
            <LayersIcon size={13} />
            <span>Merge ({savedMixes.length})</span>
          </button>
        </div>
      </div>

      {/* Mode 1: Song Part Selector */}
      {mode === "parts" && selectedTrack && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* Left: Track picker */}
          <aside className="lg:col-span-4 rounded-2xl vibe-glass p-3 sm:p-4 flex flex-col gap-2.5 max-h-[240px] lg:max-h-[640px]">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-medium text-[#F4F7FA]">
                Library tracks
              </span>
              <span className="text-[11px] font-mono text-[#728094] tabular-nums">
                {tracks.length}
              </span>
            </div>

            <div className="overflow-y-auto space-y-1.5 pr-0.5 min-h-0">
              {tracks.map((track) => {
                const isSelected = track.id === selectedTrack.id;
                const segCount = track.customParts?.enabled
                  ? track.customParts.segments.filter((s) => s.enabled).length
                  : 0;
                const title = track.metadata?.title || track.name;
                return (
                  <button
                    key={track.id}
                    type="button"
                    data-testid={`parts-track-option-${track.id}`}
                    onClick={() => handleSelectTrack(track.id)}
                    className={`w-full text-left flex items-center justify-between gap-2 px-2.5 h-10 rounded-xl border transition-colors ${
                      isSelected
                        ? "bg-[rgba(255,107,74,0.14)] border-[rgba(255,107,74,0.44)] text-[#F4F7FA]"
                        : "bg-white/[0.02] border-white/[0.06] text-[#8F9CAD] hover:bg-white/[0.05] hover:text-[#F4F7FA]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MusicIcon
                        size={13}
                        className={isSelected ? "text-[#FF6B4A] shrink-0" : "shrink-0"}
                      />
                      <span className="text-xs font-medium truncate">
                        {title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] tabular-nums">
                      {segCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FF6B4A]/20 text-[#FFA892]">
                          {segCount}
                        </span>
                      )}
                      <span className="text-[#728094]">
                        {formatTimestamp(track.duration)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right: Timeline & segment editor */}
          <section className="lg:col-span-8 rounded-2xl vibe-glass-song p-3.5 sm:p-5 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h2
                  data-testid="parts-selected-title"
                  className="text-sm font-medium text-[#F4F7FA] truncate"
                >
                  {selectedTrack.metadata?.title || selectedTrack.name}
                </h2>
                <p
                  data-testid="parts-duration-summary"
                  className="text-[11px] font-mono text-[#8F9CAD] tabular-nums mt-0.5"
                >
                  {partsEnabled && activeMerged.length > 0
                    ? `Keeping ${formatTimestamp(activePlayableSec)} of ${formatTimestamp(trackDuration)} (${keptPercent}%) · ${activeMerged.length} ${activeMerged.length === 1 ? "range" : "ranges"}`
                    : `Full track · ${formatTimestamp(trackDuration)}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="parts-play-track-btn"
                  onClick={() => {
                    if (isSelectedPlayingNow) {
                      onTogglePlay();
                    } else {
                      const startAt =
                        partsEnabled && activeMerged.length > 0
                          ? activeMerged[0].start
                          : 0;
                      onPlayTrackAt(selectedTrack.id, startAt);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors"
                >
                  {isSelectedPlayingNow && isPlaying ? (
                    <>
                      <PauseIcon size={12} />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <PlayIcon size={12} />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="parts-loop-toggle-btn"
                  aria-pressed={loopTrack}
                  onClick={() => setLoopTrack(!loopTrack)}
                  title="Loop kept parts continuously"
                  className={`inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium border transition-colors ${
                    loopTrack
                      ? "bg-[rgba(255,107,74,0.16)] border-[rgba(255,107,74,0.44)] text-[#FFA892]"
                      : "vibe-glass-control text-[#8F9CAD]"
                  }`}
                >
                  <RepeatIcon size={12} />
                  <span>Loop</span>
                </button>

                {configuredSegments.length > 0 && (
                  <button
                    type="button"
                    data-testid="parts-master-toggle-btn"
                    aria-pressed={partsEnabled}
                    onClick={() => void toggleTrackPartsEnabled(selectedTrack.id)}
                    className={`inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium border transition-colors ${
                      partsEnabled
                        ? "bg-[rgba(255,107,74,0.16)] border-[rgba(255,107,74,0.44)] text-[#FFA892]"
                        : "vibe-glass-control text-[#8F9CAD]"
                    }`}
                  >
                    <CheckIcon size={12} />
                    <span>{partsEnabled ? "Cut on" : "Cut off"}</span>
                  </button>
                )}

                {configuredSegments.length > 0 && (
                  <button
                    type="button"
                    data-testid="parts-clear-all-btn"
                    onClick={() => void clearTrackParts(selectedTrack.id)}
                    aria-label="Clear all custom parts"
                    className="inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#8F9CAD] hover:text-[#F4F7FA]"
                  >
                    <ResetIcon size={12} />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Drag-to-Select Timeline Bar */}
            <div className="space-y-1.5">
              <div
                ref={timelineRef}
                role="slider"
                tabIndex={0}
                aria-label="Song parts timeline"
                aria-valuemin={0}
                aria-valuemax={Math.round(trackDuration)}
                aria-valuenow={Math.round(livePlayheadSec)}
                data-testid="parts-timeline"
                onPointerDown={handleTimelinePointerDown}
                onPointerMove={handleTimelinePointerMove}
                onPointerUp={handleTimelinePointerUp}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") onSeek(Math.min(trackDuration, livePlayheadSec + 5));
                  if (e.key === "ArrowLeft") onSeek(Math.max(0, livePlayheadSec - 5));
                }}
                className="relative h-16 rounded-xl bg-[#06090F]/95 border border-white/[0.12] overflow-hidden cursor-crosshair select-none touch-none"
              >
                {/* Background loudness bars when available */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-1 inset-y-2 flex items-end gap-[2px] opacity-40"
                >
                  {(selectedTrack.analysis?.loudnessCurve?.length
                    ? selectedTrack.analysis.loudnessCurve.slice(0, 64)
                    : Array.from({ length: 48 }, (_, i) => 0.25 + 0.35 * Math.abs(Math.sin(i * 0.45)))
                  ).map((amp, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-t-sm bg-[#8F9CAD]"
                      style={{ height: `${Math.max(12, Math.round(amp * 100))}%` }}
                    />
                  ))}
                </div>

                {/* Dim skipped track areas slightly when active cuts exist */}
                {trackDuration > 0 && partsEnabled && activeMerged.length > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#020408]/45 pointer-events-none"
                  />
                )}

                {/* Active kept ranges overlay */}
                {trackDuration > 0 &&
                  partsEnabled &&
                  activeMerged.map((seg, i) => {
                    const leftPct = Math.max(0, Math.min(100, (seg.start / trackDuration) * 100));
                    const widthPct = Math.max(
                      1,
                      Math.min(100 - leftPct, ((seg.end - seg.start) / trackDuration) * 100)
                    );
                    return (
                      <div
                        key={`${i}_${seg.start}`}
                        aria-hidden="true"
                        data-testid="timeline-active-band"
                        className="absolute inset-y-0 bg-[#FF6B4A]/32 border-x border-[#FF6B4A]/90 pointer-events-none"
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      />
                    );
                  })}

                {/* Draft selection preview */}
                {trackDuration > 0 && effectiveDraftEnd > effectiveDraftStart && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 border-2 border-dashed border-[#FFD4C7]/85 bg-[#FFD4C7]/10 pointer-events-none"
                    style={{
                      left: `${Math.max(0, Math.min(100, (effectiveDraftStart / trackDuration) * 100))}%`,
                      width: `${Math.max(
                        1,
                        Math.min(100, ((effectiveDraftEnd - effectiveDraftStart) / trackDuration) * 100)
                      )}%`,
                    }}
                  />
                )}

                {/* Playhead marker with timestamp tag */}
                {isSelectedPlayingNow && trackDuration > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-[2px] bg-[#F4F7FA] pointer-events-none z-10"
                    style={{
                      left: `${Math.max(0, Math.min(100, (livePlayheadSec / trackDuration) * 100))}%`,
                    }}
                  >
                    <span className="absolute top-1 left-1 px-1 rounded bg-[#05080D]/90 text-[9px] font-mono text-[#F4F7FA] tabular-nums whitespace-nowrap">
                      {formatTimestamp(livePlayheadSec)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-[#728094] tabular-nums">
                <span>0:00</span>
                <span className="text-[#8F9CAD]/70 font-sans hidden sm:inline">
                  Drag to select a range · tap to seek
                </span>
                <span>{formatTimestamp(trackDuration * 0.5)}</span>
                <span>{formatTimestamp(trackDuration)}</span>
              </div>
            </div>

            {/* Quick Presets + Smart Studio Actions */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-[#8F9CAD]">Quick presets &amp; tools</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_BUTTONS.map((p) => (
                  <button
                    key={p.kind}
                    type="button"
                    data-testid={`parts-preset-${p.kind}`}
                    onClick={() => void handleApplyPreset(p.kind)}
                    className="px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap"
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  data-testid="parts-auto-sections-btn"
                  onClick={() => void handleAutoDetectSections()}
                  className="inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#FFA892] border-[rgba(255,107,74,0.3)] whitespace-nowrap"
                >
                  <LayersIcon size={12} />
                  <span>Auto-detect sections</span>
                </button>
                <button
                  type="button"
                  data-testid="parts-invert-btn"
                  disabled={activeMerged.length === 0}
                  onClick={() => void handleInvertSelection()}
                  className="inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#E4ECF2] disabled:opacity-35 whitespace-nowrap"
                >
                  <FlipIcon size={12} />
                  <span>Invert cut</span>
                </button>
              </div>
            </div>

            {/* Custom Range Builder */}
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#F4F7FA]">
                  Add kept range
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const t = Number(livePlayheadSec.toFixed(1));
                      setDraftStart(Math.min(t, Math.max(0, trackDuration - MIN_SEGMENT_SEC)));
                      if (effectiveDraftEnd <= t + MIN_SEGMENT_SEC) {
                        setDraftEnd(Number(Math.min(trackDuration, t + 10).toFixed(1)));
                      }
                    }}
                    className="px-2.5 h-8 sm:h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap"
                  >
                    Set Start
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const t = Number(livePlayheadSec.toFixed(1));
                      setDraftEnd(Math.max(effectiveDraftStart + MIN_SEGMENT_SEC, Math.min(trackDuration, t)));
                    }}
                    className="px-2.5 h-8 sm:h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap"
                  >
                    Set End
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="text-[10px] text-[#8F9CAD]">Start (sec)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Nudge start back 1 second"
                      onClick={() => setDraftStart(Math.max(0, Number((effectiveDraftStart - 1).toFixed(1))))}
                      className="w-8 h-9 shrink-0 rounded-lg vibe-glass-control text-[11px] font-mono text-[#E4ECF2]"
                    >
                      −1
                    </button>
                    <input
                      type="number"
                      data-testid="parts-start-input"
                      min={0}
                      max={Math.max(0, trackDuration)}
                      step={0.5}
                      value={effectiveDraftStart}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          setDraftStart(Math.max(0, Math.min(trackDuration, v)));
                        }
                      }}
                      className="w-full min-w-0 h-9 px-2 rounded-lg bg-[#05080D]/80 border border-white/[0.12] text-xs font-mono text-[#F4F7FA] tabular-nums focus:outline-none focus:border-[#FF6B4A]"
                    />
                    <button
                      type="button"
                      aria-label="Nudge start forward 1 second"
                      onClick={() =>
                        setDraftStart(
                          Math.min(
                            Math.max(0, effectiveDraftEnd - MIN_SEGMENT_SEC),
                            Number((effectiveDraftStart + 1).toFixed(1))
                          )
                        )
                      }
                      className="w-8 h-9 shrink-0 rounded-lg vibe-glass-control text-[11px] font-mono text-[#E4ECF2]"
                    >
                      +1
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] text-[#8F9CAD]">End (sec)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Nudge end back 1 second"
                      onClick={() =>
                        setDraftEnd(
                          Math.max(
                            effectiveDraftStart + MIN_SEGMENT_SEC,
                            Number((effectiveDraftEnd - 1).toFixed(1))
                          )
                        )
                      }
                      className="w-8 h-9 shrink-0 rounded-lg vibe-glass-control text-[11px] font-mono text-[#E4ECF2]"
                    >
                      −1
                    </button>
                    <input
                      type="number"
                      data-testid="parts-end-input"
                      min={0}
                      max={Math.max(0, trackDuration)}
                      step={0.5}
                      value={effectiveDraftEnd}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          setDraftEnd(Math.max(0, Math.min(trackDuration, v)));
                        }
                      }}
                      className="w-full min-w-0 h-9 px-2 rounded-lg bg-[#05080D]/80 border border-white/[0.12] text-xs font-mono text-[#F4F7FA] tabular-nums focus:outline-none focus:border-[#FF6B4A]"
                    />
                    <button
                      type="button"
                      aria-label="Nudge end forward 1 second"
                      onClick={() =>
                        setDraftEnd(Math.min(trackDuration, Number((effectiveDraftEnd + 1).toFixed(1))))
                      }
                      className="w-8 h-9 shrink-0 rounded-lg vibe-glass-control text-[11px] font-mono text-[#E4ECF2]"
                    >
                      +1
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] text-[#8F9CAD]">Label (optional)</span>
                  <input
                    type="text"
                    data-testid="parts-label-input"
                    placeholder="e.g. Drop"
                    maxLength={32}
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#05080D]/80 border border-white/[0.12] text-xs text-[#F4F7FA] placeholder:text-[#728094] focus:outline-none focus:border-[#FF6B4A]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] font-mono text-[#728094] tabular-nums">
                  {formatTimestamp(effectiveDraftStart)} – {formatTimestamp(effectiveDraftEnd)} (
                  {formatTimestamp(Math.max(0, effectiveDraftEnd - effectiveDraftStart))})
                </span>
                <div className="flex items-center gap-1.5">
                  {partsEnabled && activeMerged.length > 0 && !exportProgress && (
                    <button
                      type="button"
                      data-testid="parts-export-wav-btn"
                      onClick={() => void handleExportSingleCutWav()}
                      className="inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#E4ECF2] whitespace-nowrap"
                    >
                      <DownloadIcon size={12} />
                      <span>Export cut WAV</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="parts-add-segment-btn"
                    onClick={() => void handleAddDraftSegment()}
                    className="inline-flex items-center gap-1.5 px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] transition-colors whitespace-nowrap"
                  >
                    <PlusIcon size={13} />
                    <span>Add part</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Configured Ranges List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium text-[#F4F7FA]">
                  Kept parts ({configuredSegments.length})
                </h3>
                {configuredSegments.length > 0 && (
                  <span className="text-[10px] text-[#728094]">
                    Overlaps merge automatically
                  </span>
                )}
              </div>

              {configuredSegments.length === 0 ? (
                <p className="text-[11px] text-[#728094] py-3 text-center rounded-xl border border-dashed border-white/[0.1]">
                  No custom parts set — the full song plays normally.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {configuredSegments.map((seg) => {
                    const isEditing = editingSegId === seg.id;
                    return (
                      <li
                        key={seg.id}
                        data-testid="configured-segment-row"
                        className={`px-3 py-2 rounded-xl border transition-colors ${
                          seg.enabled && partsEnabled
                            ? "bg-[rgba(255,107,74,0.09)] border-[rgba(255,107,74,0.3)]"
                            : "bg-white/[0.02] border-white/[0.07] opacity-70"
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                              <input
                                type="text"
                                aria-label="Edit segment label"
                                value={editSegLabel}
                                onChange={(e) => setEditSegLabel(e.target.value)}
                                className="h-8 px-2 rounded-lg bg-[#05080D]/80 border border-white/[0.15] text-xs text-[#F4F7FA]"
                              />
                              <input
                                type="number"
                                aria-label="Edit segment start"
                                min={0}
                                max={trackDuration}
                                step={0.5}
                                value={editSegStart}
                                onChange={(e) => setEditSegStart(Number(e.target.value))}
                                className="h-8 px-2 rounded-lg bg-[#05080D]/80 border border-white/[0.15] text-xs font-mono text-[#F4F7FA]"
                              />
                              <input
                                type="number"
                                aria-label="Edit segment end"
                                min={0}
                                max={trackDuration}
                                step={0.5}
                                value={editSegEnd}
                                onChange={(e) => setEditSegEnd(Number(e.target.value))}
                                className="h-8 px-2 rounded-lg bg-[#05080D]/80 border border-white/[0.15] text-xs font-mono text-[#F4F7FA]"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingSegId(null)}
                                className="px-2.5 h-7 rounded-md text-[11px] vibe-glass-control text-[#8F9CAD]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSaveEditSegment()}
                                className="px-2.5 h-7 rounded-md text-[11px] font-medium bg-[#FF6B4A] text-[#140805]"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleSegment(seg.id)}
                                aria-label={seg.enabled ? `Disable ${seg.label}` : `Enable ${seg.label}`}
                                className={`w-6 h-6 sm:w-5 sm:h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                  seg.enabled
                                    ? "bg-[#FF6B4A] border-[#FF6B4A] text-[#140805]"
                                    : "border-white/25 text-transparent"
                                }`}
                              >
                                <CheckIcon size={11} />
                              </button>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-[#F4F7FA] truncate">
                                  {seg.label}
                                </p>
                                <p className="text-[10px] font-mono text-[#8F9CAD] tabular-nums">
                                  {formatTimestamp(seg.start)} – {formatTimestamp(seg.end)} ({formatTimestamp(seg.end - seg.start)})
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0 ml-auto">
                              <button
                                type="button"
                                onClick={() => handlePreviewSegment(seg)}
                                aria-label={`Preview ${seg.label}`}
                                className="inline-flex items-center gap-1 px-2 h-8 sm:h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2]"
                              >
                                <PlayIcon size={10} />
                                <span>Play</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEditSegment(seg)}
                                aria-label={`Edit ${seg.label}`}
                                className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center"
                              >
                                <EditIcon size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDuplicateSegment(seg)}
                                aria-label={`Duplicate ${seg.label}`}
                                className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center"
                              >
                                <CopyIcon size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveSegment(seg.id)}
                                aria-label={`Remove ${seg.label}`}
                                className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] hover:text-red-300 flex items-center justify-center"
                              >
                                <TrashIcon size={12} />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Mode 2: Merge Songs for Continuous Auto-Play */}
      {mode === "merge" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* Left: Pick tracks to add */}
          <aside className="lg:col-span-5 rounded-2xl vibe-glass p-3.5 sm:p-4 space-y-3 flex flex-col max-h-[300px] lg:max-h-[640px]">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <h2 className="text-xs font-medium text-[#F4F7FA]">
                Add songs to mix
              </h2>
              <button
                type="button"
                data-testid="merge-add-all-btn"
                onClick={handleAddAllToMix}
                className="text-[11px] font-medium text-[#FFA892] hover:text-[#FFD4C7]"
              >
                Add all ({tracks.length})
              </button>
            </div>

            <div className="overflow-y-auto space-y-1.5 pr-0.5 min-h-0">
              {tracks.map((track) => {
                const segCount = track.customParts?.enabled
                  ? track.customParts.segments.filter((s) => s.enabled).length
                  : 0;
                const title = track.metadata?.title || track.name;
                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/[0.025] border border-white/[0.07]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#F4F7FA] truncate">
                        {title}
                      </p>
                      <p className="text-[10px] font-mono text-[#728094] tabular-nums flex items-center gap-1.5">
                        <span>{formatTimestamp(track.duration)}</span>
                        {track.analysis?.bpm > 0 && (
                          <span>· {Math.round(track.analysis.bpm)} BPM</span>
                        )}
                        {segCount > 0 && (
                          <span className="text-[#FFA892]">
                            · {segCount} cut
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`merge-add-track-${track.id}`}
                      onClick={() => handleAddTrackToMix(track.id)}
                      aria-label={`Add ${title} to mix`}
                      className="inline-flex items-center gap-1 px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#F4F7FA] hover:border-[#FF6B4A]/50 shrink-0"
                    >
                      <PlusIcon size={12} />
                      <span>Add</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right: Mix builder + saved mixes */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4 min-w-0">
            <form
              onSubmit={handleSaveMix}
              className="rounded-2xl vibe-glass-song p-3.5 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs sm:text-sm font-medium text-[#F4F7FA]">
                    {editingMixId ? "Edit mix queue" : "Mix queue"} ({cleanMixTrackIds.length})
                  </h2>
                  <p className="text-[11px] font-mono text-[#8F9CAD] tabular-nums">
                    Total {formatTimestamp(exportPlan.outputTotalSec)}
                    {crossfadeSec > 0 && cleanMixTrackIds.length > 1
                      ? ` · ${crossfadeSec}s xfade`
                      : ""}
                    {mixBpmRange
                      ? ` · ${
                          mixBpmRange.min === mixBpmRange.max
                            ? `${mixBpmRange.min} BPM`
                            : `${mixBpmRange.min}–${mixBpmRange.max} BPM`
                        }`
                      : ""}
                  </p>
                </div>

                {cleanMixTrackIds.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {cleanMixTrackIds.length >= 2 && (
                      <>
                        <button
                          type="button"
                          data-testid="merge-sort-bpm-btn"
                          onClick={handleSortMixByBpm}
                          className="px-2 h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2]"
                        >
                          Sort BPM
                        </button>
                        <button
                          type="button"
                          onClick={handleReverseMix}
                          className="px-2 h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2]"
                        >
                          Reverse
                        </button>
                        <button
                          type="button"
                          aria-label="Shuffle mix order"
                          onClick={handleShuffleMix}
                          className="inline-flex items-center gap-1 px-2 h-7 rounded-md text-[10px] font-medium vibe-glass-control text-[#E4ECF2]"
                        >
                          <ShuffleIcon size={10} />
                          <span>Shuffle</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMixTrackIds([]);
                        setEditingMixId(null);
                      }}
                      className="text-[11px] text-[#8F9CAD] hover:text-[#F4F7FA] px-1.5"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {/* Visual proportional mix timeline strip */}
              {exportPlan.slices.length > 0 && exportPlan.rawTotalSec > 0 && (
                <div
                  aria-label="Visual mix timeline"
                  data-testid="merge-visual-timeline"
                  className="flex items-center gap-0.5 h-6 rounded-lg overflow-hidden bg-black/40 p-0.5 border border-white/[0.08]"
                >
                  {exportPlan.slices.map((slice, idx) => {
                    const widthPct = Math.max(
                      4,
                      (slice.duration / exportPlan.rawTotalSec) * 100
                    );
                    const colorClass = MIX_BLOCK_COLORS[idx % MIX_BLOCK_COLORS.length];
                    return (
                      <div
                        key={`${slice.trackId}_${idx}`}
                        title={`${slice.title} (${formatTimestamp(slice.duration)})`}
                        className={`h-full rounded-sm border flex items-center px-1.5 overflow-hidden ${colorClass}`}
                        style={{ width: `${widthPct}%` }}
                      >
                        <span className="text-[9px] font-medium text-[#F4F7FA] truncate">
                          {slice.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {cleanMixTrackIds.length === 0 ? (
                <p className="text-[11px] text-[#728094] py-4 text-center rounded-xl border border-dashed border-white/[0.1]">
                  Add 2 or more songs from the left to build a continuous auto-playing mix.
                </p>
              ) : (
                <ol className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5">
                  {cleanMixTrackIds.map((id, idx) => {
                    const t = trackMap.get(id);
                    if (!t) return null;
                    const title = t.metadata?.title || t.name;
                    const slicedCount =
                      respectParts && t.customParts?.enabled
                        ? mergeActiveSegments(t.customParts.segments, t.duration).length
                        : 0;
                    const effectiveDur =
                      slicedCount > 0
                        ? computeTotalActiveDuration(
                            mergeActiveSegments(t.customParts!.segments, t.duration),
                            t.duration
                          )
                        : t.duration;
                    return (
                      <li
                        key={`${id}_${idx}`}
                        data-testid="merge-draft-item"
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-mono text-[#728094] w-4 tabular-nums shrink-0">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F4F7FA] truncate">
                              {title}
                            </p>
                            <p className="text-[10px] font-mono text-[#8F9CAD] tabular-nums">
                              {formatTimestamp(effectiveDur)}
                              {t.analysis?.bpm > 0 ? ` · ${Math.round(t.analysis.bpm)} BPM` : ""}
                              {slicedCount > 0 ? ` · ${slicedCount} kept` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveMixItem(idx, -1)}
                            aria-label={`Move ${title} up`}
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] disabled:opacity-30 flex items-center justify-center"
                          >
                            <ArrowUpIcon size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === cleanMixTrackIds.length - 1}
                            onClick={() => handleMoveMixItem(idx, 1)}
                            aria-label={`Move ${title} down`}
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] disabled:opacity-30 flex items-center justify-center"
                          >
                            <ArrowDownIcon size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveMixItem(idx)}
                            aria-label={`Remove ${title} from mix`}
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-md vibe-glass-control text-[#8F9CAD] hover:text-red-300 flex items-center justify-center"
                          >
                            <CloseIcon size={12} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* Options row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] text-[#8F9CAD] mr-1">Crossfade</span>
                  {VALID_CROSSFADES.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      data-testid={`merge-crossfade-${sec}`}
                      aria-pressed={crossfadeSec === sec}
                      onClick={() => setCrossfadeSec(sec)}
                      className={`px-2.5 h-8 sm:h-7 rounded-md text-[11px] font-medium tabular-nums transition-colors ${
                        crossfadeSec === sec
                          ? "bg-[#FF6B4A] text-[#140805]"
                          : "vibe-glass-control text-[#E4ECF2]"
                      }`}
                    >
                      {sec === 0 ? "Off" : `${sec}s`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="merge-respect-parts-btn"
                  aria-pressed={respectParts}
                  onClick={() => setRespectParts((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-7 rounded-md text-[11px] font-medium border transition-colors ${
                    respectParts
                      ? "bg-[rgba(255,107,74,0.16)] border-[rgba(255,107,74,0.42)] text-[#FFA892]"
                      : "vibe-glass-control text-[#8F9CAD]"
                  }`}
                >
                  <CheckIcon size={11} />
                  <span>Use cut parts</span>
                </button>
              </div>

              {/* Save + optional WAV export */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  data-testid="merge-name-input"
                  placeholder="Mix name (e.g. Late Drive)"
                  maxLength={60}
                  value={mixName}
                  onChange={(e) => setMixName(e.target.value)}
                  className="flex-1 h-10 sm:h-9 px-3 rounded-lg bg-[#05080D]/80 border border-white/[0.12] text-xs text-[#F4F7FA] placeholder:text-[#728094] focus:outline-none focus:border-[#FF6B4A]"
                />
                <div className="flex items-center gap-1.5">
                  {editingMixId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMixId(null);
                        setMixName("");
                        setMixTrackIds([]);
                      }}
                      className="px-3 h-10 sm:h-9 rounded-lg text-xs font-medium vibe-glass-control text-[#8F9CAD]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    data-testid="merge-save-btn"
                    disabled={cleanMixTrackIds.length === 0}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 h-10 sm:h-9 rounded-lg text-xs font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <LayersIcon size={13} />
                    <span>{editingMixId ? "Update Mix" : "Save Auto-Play Mix"}</span>
                  </button>
                </div>
              </div>

              {/* Optional single-file WAV export */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#E4ECF2]">
                      Optional single-file WAV export
                    </p>
                    <p className="text-[10px] text-[#728094] font-mono tabular-nums">
                      {exportPlan.exceedsLimit
                        ? `Too long for single file (max ${Math.round(exportPlan.limitSec / 60)} min) — use Auto-Play Mix`
                        : `Est. ${(exportPlan.estimatedWavBytes / (1024 * 1024)).toFixed(1)} MB · equal-power crossfade`}
                    </p>
                  </div>

                  {exportProgress ? (
                    <button
                      type="button"
                      onClick={handleCancelExport}
                      className="px-3 h-8 rounded-md text-[11px] font-medium vibe-glass-control text-[#F4F7FA]"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="merge-export-wav-btn"
                      disabled={cleanMixTrackIds.length === 0 || exportPlan.exceedsLimit}
                      onClick={() => void handleExportWav()}
                      className="inline-flex items-center gap-1.5 px-3 h-9 sm:h-8 rounded-lg text-[11px] font-medium vibe-glass-control text-[#F4F7FA] disabled:opacity-35 whitespace-nowrap"
                    >
                      <DownloadIcon size={12} />
                      <span>Merge to WAV</span>
                    </button>
                  )}
                </div>

                {exportProgress && (
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B4A] transition-[width] duration-150"
                        style={{ width: `${exportProgress.percent}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-[#8F9CAD] capitalize tabular-nums">
                      {exportProgress.phase} ({exportProgress.current}/{exportProgress.total})
                    </p>
                  </div>
                )}

                {exportError && (
                  <p role="alert" className="text-[11px] text-red-300">
                    {exportError}
                  </p>
                )}

                {lastExportUrl && !exportProgress && (
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="text-[#8F9CAD] truncate">
                      Saved to Library: {lastExportUrl.name}
                    </span>
                    <a
                      href={lastExportUrl.url}
                      download={lastExportUrl.name}
                      className="inline-flex items-center gap-1 text-[#FFA892] hover:underline shrink-0"
                    >
                      <DownloadIcon size={11} />
                      <span>Download</span>
                    </a>
                  </div>
                )}
              </div>
            </form>

            {/* Saved Auto-Play Mixes */}
            <section className="rounded-2xl vibe-glass p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium text-[#F4F7FA]">
                  Saved mixes ({savedMixes.length})
                </h3>
                {activeMixSession && (
                  <button
                    type="button"
                    data-testid="stop-active-mix-btn"
                    onClick={stopActiveMix}
                    className="text-[11px] text-[#FFA892] hover:underline"
                  >
                    Stop: {activeMixSession.name}
                  </button>
                )}
              </div>

              {savedMixes.length === 0 ? (
                <p className="text-[11px] text-[#728094] py-2">
                  No saved mixes yet. Save one above for instant zero-wait continuous play.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {savedMixes.map((mix) => {
                    const validIds = pruneMixTrackIds(mix.trackIds, validTrackIds);
                    const isActive = activeMixSession?.mixId === mix.id;
                    return (
                      <li
                        key={mix.id}
                        data-testid="saved-mix-row"
                        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${
                          isActive
                            ? "bg-[rgba(255,107,74,0.12)] border-[rgba(255,107,74,0.4)]"
                            : "bg-white/[0.025] border-white/[0.07]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F4F7FA] truncate">
                            {mix.name}
                          </p>
                          <p className="text-[10px] font-mono text-[#8F9CAD] tabular-nums">
                            {validIds.length} {validIds.length === 1 ? "song" : "songs"}
                            {mix.crossfadeSec > 0 ? ` · ${mix.crossfadeSec}s xfade` : ""}
                            {mix.respectParts ? " · Cut on" : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                          <button
                            type="button"
                            data-testid={`play-mix-btn-${mix.id}`}
                            disabled={validIds.length === 0}
                            onClick={() => playMix(mix.id, { switchToPlayer: true })}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-[11px] font-medium bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F] disabled:opacity-35 transition-colors"
                          >
                            <PlayIcon size={11} />
                            <span>Play</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadMixIntoEditor(mix)}
                            aria-label={`Edit mix ${mix.name}`}
                            className="w-8 h-8 rounded-lg vibe-glass-control text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center"
                          >
                            <EditIcon size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateMix(mix)}
                            aria-label={`Duplicate mix ${mix.name}`}
                            className="w-8 h-8 rounded-lg vibe-glass-control text-[#8F9CAD] hover:text-[#F4F7FA] flex items-center justify-center"
                          >
                            <CopyIcon size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMix(mix.id)}
                            aria-label={`Delete mix ${mix.name}`}
                            className="w-8 h-8 rounded-lg vibe-glass-control text-[#8F9CAD] hover:text-red-300 flex items-center justify-center"
                          >
                            <TrashIcon size={12} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

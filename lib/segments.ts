import {
  MixCrossfadeSec,
  SavedMix,
  SongSegment,
  Track,
} from "./types";

export const MIN_SEGMENT_SEC = 0.25;
export const MAX_MERGE_EXPORT_SEC_DESKTOP = 360; // 6 min safety cap
export const MAX_MERGE_EXPORT_SEC_MOBILE = 240; // 4 min safety cap on phones
export const VALID_CROSSFADES: readonly MixCrossfadeSec[] = [0, 1, 2, 4, 6];

export interface ActiveSegment {
  start: number;
  end: number;
}

export interface SegmentPlaybackAction {
  action: "play" | "skip" | "end";
  targetTime: number;
  activeIndex: number;
}

export interface ExportSlice {
  trackId: string;
  title: string;
  start: number;
  end: number;
  duration: number;
}

export interface MixExportPlan {
  slices: ExportSlice[];
  rawTotalSec: number;
  outputTotalSec: number;
  crossfadeSec: number;
  exceedsLimit: boolean;
  limitSec: number;
  estimatedWavBytes: number;
}

function safeDuration(duration: number): number {
  return typeof duration === "number" && Number.isFinite(duration) && duration > 0
    ? duration
    : 0;
}

/**
 * Normalizes UI song segments: drops invalid/NaN/zero-length items,
 * clamps to [0, duration], and sorts by start ascending.
 */
export function normalizeSegments(
  raw: unknown,
  duration: number
): SongSegment[] {
  const maxDur = safeDuration(duration);
  if (!Array.isArray(raw) || maxDur <= 0) return [];

  const out: SongSegment[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const seg = item as Partial<SongSegment>;
    if (
      typeof seg.start !== "number" ||
      typeof seg.end !== "number" ||
      !Number.isFinite(seg.start) ||
      !Number.isFinite(seg.end)
    ) {
      continue;
    }

    const start = Math.max(0, Math.min(maxDur, seg.start));
    const end = Math.max(0, Math.min(maxDur, seg.end));
    if (end - start < MIN_SEGMENT_SEC) continue;

    out.push({
      id:
        typeof seg.id === "string" && seg.id.trim()
          ? seg.id.trim()
          : `seg_${i}_${Math.round(start * 100)}`,
      label:
        typeof seg.label === "string" && seg.label.trim()
          ? seg.label.trim().slice(0, 32)
          : `Part ${out.length + 1}`,
      start: Number(start.toFixed(2)),
      end: Number(end.toFixed(2)),
      enabled: typeof seg.enabled === "boolean" ? seg.enabled : true,
    });
  }

  out.sort((a, b) => (a.start !== b.start ? a.start - b.start : b.end - a.end));
  return out;
}

/**
 * Returns sorted, non-overlapping, merged active intervals clamped to [0, duration].
 * Ready for O(log n) binary search during playback.
 */
export function mergeActiveSegments(
  raw: unknown,
  duration: number
): ActiveSegment[] {
  const normalized = normalizeSegments(raw, duration);
  if (normalized.length === 0) return [];

  const merged: ActiveSegment[] = [];
  for (const seg of normalized) {
    if (!seg.enabled) continue;
    if (merged.length === 0) {
      merged.push({ start: seg.start, end: seg.end });
      continue;
    }
    const prev = merged[merged.length - 1];
    if (seg.start <= prev.end + 0.05) {
      prev.end = Math.max(prev.end, seg.end);
    } else {
      merged.push({ start: seg.start, end: seg.end });
    }
  }
  return merged;
}

/**
 * Returns active merged segments for a track if customParts is enabled, else [].
 */
export function getActiveSegmentsForTrack(
  track: Track | null | undefined,
  durationOverride?: number
): ActiveSegment[] {
  if (!track?.customParts?.enabled) return [];
  const dur =
    typeof durationOverride === "number" &&
    Number.isFinite(durationOverride) &&
    durationOverride > 0
      ? durationOverride
      : track.duration;
  return mergeActiveSegments(track.customParts.segments, dur);
}

/**
 * O(log n) lookup over sorted disjoint active segments.
 * Decides whether playback at `currentTime` should keep playing, skip forward
 * to the next active segment, or end/advance to the next track.
 */
export function findSegmentAction(
  activeSegments: ActiveSegment[],
  currentTime: number,
  duration: number
): SegmentPlaybackAction {
  const n = activeSegments.length;
  const maxDur = safeDuration(duration);
  const t = Number.isFinite(currentTime)
    ? Math.max(0, maxDur > 0 ? Math.min(maxDur, currentTime) : currentTime)
    : 0;

  if (n === 0) {
    return { action: "play", targetTime: t, activeIndex: -1 };
  }

  const endEpsilon = 0.08;
  const last = activeSegments[n - 1];
  if (t >= last.end - endEpsilon) {
    return { action: "end", targetTime: last.end, activeIndex: -1 };
  }

  // Binary search for the first segment whose end > t + endEpsilon
  let lo = 0;
  let hi = n - 1;
  let candidate = n - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (activeSegments[mid].end - endEpsilon > t) {
      candidate = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  const seg = activeSegments[candidate];
  if (t >= seg.start - 0.02) {
    return { action: "play", targetTime: t, activeIndex: candidate };
  }
  return { action: "skip", targetTime: seg.start, activeIndex: candidate };
}

/**
 * Snaps a user seek position cleanly into an active segment so seeking into a
 * disabled gap immediately jumps to the next active range (or last range start).
 */
export function snapSeekToActiveSegment(
  activeSegments: ActiveSegment[],
  seekTime: number,
  duration: number
): number {
  const maxDur = safeDuration(duration);
  const clamped = Number.isFinite(seekTime)
    ? Math.max(0, maxDur > 0 ? Math.min(maxDur, seekTime) : seekTime)
    : 0;

  if (activeSegments.length === 0) return clamped;

  const res = findSegmentAction(activeSegments, clamped, maxDur);
  if (res.action === "play") return clamped;
  if (res.action === "skip") return res.targetTime;

  // Past end of last active segment -> land just near the start of last active segment
  // or keep inside active range so playback doesn't stall in a dead tail.
  const last = activeSegments[activeSegments.length - 1];
  return Math.max(last.start, last.end - Math.min(1, (last.end - last.start) * 0.5));
}

export function computeTotalActiveDuration(
  activeSegments: ActiveSegment[],
  fallbackDuration: number
): number {
  if (activeSegments.length === 0) return safeDuration(fallbackDuration);
  let sum = 0;
  for (const s of activeSegments) {
    sum += Math.max(0, s.end - s.start);
  }
  return Number(sum.toFixed(2));
}

export type SegmentPresetKind = "intro" | "drop" | "hook" | "body" | "full";

export function buildPresetSegment(
  track: Track,
  kind: SegmentPresetKind,
  durationOverride?: number
): SongSegment | null {
  const dur = safeDuration(durationOverride ?? track.duration);
  if (dur < MIN_SEGMENT_SEC) return null;

  const id = `seg_${kind}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  const clampSeg = (label: string, start: number, end: number): SongSegment => {
    const s = Number(Math.max(0, Math.min(dur - MIN_SEGMENT_SEC, start)).toFixed(2));
    const e = Number(Math.max(s + MIN_SEGMENT_SEC, Math.min(dur, end)).toFixed(2));
    return { id, label, start: s, end: e, enabled: true };
  };

  const sections = track.analysis?.sections || [];

  switch (kind) {
    case "intro": {
      const introSec = sections.find((s) => s.label === "intro");
      if (introSec && introSec.end - introSec.start >= 1) {
        return clampSeg("Intro", introSec.start, introSec.end);
      }
      return clampSeg("Intro", 0, Math.min(dur, Math.max(8, dur * 0.18)));
    }
    case "drop": {
      const dropSec = sections.find((s) => s.label === "drop");
      if (dropSec && dropSec.end - dropSec.start >= 1) {
        return clampSeg("Drop", dropSec.start, dropSec.end);
      }
      const peakT =
        typeof track.analysis?.peakDropTimeSec === "number" &&
        Number.isFinite(track.analysis.peakDropTimeSec)
          ? track.analysis.peakDropTimeSec
          : dur * 0.35;
      const winStart = Math.max(0, peakT - 4);
      const winEnd = Math.min(dur, Math.max(winStart + 12, peakT + 18));
      return clampSeg("Drop", winStart, winEnd);
    }
    case "hook": {
      const chorus = sections.find((s) => s.label === "chorus");
      if (chorus && chorus.end - chorus.start >= 1) {
        return clampSeg("Hook", chorus.start, chorus.end);
      }
      const loudest = (track.analysis?.loudParts || []).slice().sort((a, b) => b.intensity - a.intensity)[0];
      if (loudest && loudest.end - loudest.start >= 2) {
        return clampSeg("Hook", loudest.start, loudest.end);
      }
      return clampSeg("Hook", dur * 0.25, Math.min(dur, dur * 0.55));
    }
    case "body": {
      const trim = Math.min(dur * 0.1, 8);
      return clampSeg("No intro/outro", trim, Math.max(trim + 1, dur - trim));
    }
    case "full":
    default:
      return clampSeg("Full song", 0, dur);
  }
}

export function normalizeCrossfadeSec(raw: unknown): MixCrossfadeSec {
  if (raw === 1) return 1;
  if (raw === 2) return 2;
  if (raw === 4) return 4;
  if (raw === 6) return 6;
  return 0;
}

/**
 * Inverts active kept segments into their complement ranges across [0, duration].
 * Handy when a user wants to cut out a single section (e.g. a spoken skit or long outro).
 */
export function invertActiveSegments(
  activeSegments: ActiveSegment[],
  duration: number
): SongSegment[] {
  const dur = safeDuration(duration);
  if (dur < MIN_SEGMENT_SEC) return [];
  if (activeSegments.length === 0) {
    return [
      {
        id: `seg_inv_0_${Date.now().toString(36)}`,
        label: "Full song",
        start: 0,
        end: Number(dur.toFixed(2)),
        enabled: true,
      },
    ];
  }

  const out: SongSegment[] = [];
  let cursor = 0;
  const stamp = Date.now().toString(36);
  for (let i = 0; i < activeSegments.length; i++) {
    const seg = activeSegments[i];
    const start = Math.max(cursor, 0);
    const end = Math.min(dur, seg.start);
    if (end - start >= MIN_SEGMENT_SEC) {
      out.push({
        id: `seg_inv_${i}_${stamp}`,
        label: `Keep ${out.length + 1}`,
        start: Number(start.toFixed(2)),
        end: Number(end.toFixed(2)),
        enabled: true,
      });
    }
    cursor = Math.max(cursor, seg.end);
  }
  if (dur - cursor >= MIN_SEGMENT_SEC) {
    out.push({
      id: `seg_inv_tail_${stamp}`,
      label: `Keep ${out.length + 1}`,
      start: Number(cursor.toFixed(2)),
      end: Number(dur.toFixed(2)),
      enabled: true,
    });
  }
  return out;
}

/**
 * Imports detected structural sections (or loud peaks) from track analysis as toggleable segments.
 */
export function buildSegmentsFromSections(
  track: Track,
  durationOverride?: number
): SongSegment[] {
  const dur = safeDuration(durationOverride ?? track.duration);
  if (dur < MIN_SEGMENT_SEC) return [];
  const stamp = Date.now().toString(36);

  const sections = track.analysis?.sections || [];
  if (sections.length >= 2) {
    const out: SongSegment[] = [];
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      const start = Math.max(0, Math.min(dur, s.start));
      const end = Math.max(0, Math.min(dur, s.end));
      if (end - start < MIN_SEGMENT_SEC) continue;
      const label = s.label
        ? s.label.charAt(0).toUpperCase() + s.label.slice(1)
        : `Section ${i + 1}`;
      out.push({
        id: `seg_sec_${i}_${stamp}`,
        label: label.slice(0, 32),
        start: Number(start.toFixed(2)),
        end: Number(end.toFixed(2)),
        enabled: true,
      });
    }
    if (out.length > 0) return out;
  }

  const loudParts = track.analysis?.loudParts || [];
  if (loudParts.length > 0) {
    return loudParts
      .map((p, i) => ({
        id: `seg_loud_${i}_${stamp}`,
        label: (p.label || `Peak ${i + 1}`).slice(0, 32),
        start: Number(Math.max(0, Math.min(dur, p.start)).toFixed(2)),
        end: Number(Math.max(0, Math.min(dur, p.end)).toFixed(2)),
        enabled: true,
      }))
      .filter((seg) => seg.end - seg.start >= MIN_SEGMENT_SEC);
  }

  // Clean fallback: split track into Intro / Body / Outro
  const introEnd = Math.min(dur * 0.2, 20);
  const outroStart = Math.max(introEnd + MIN_SEGMENT_SEC, dur - Math.min(dur * 0.2, 20));
  return normalizeSegments(
    [
      { id: `seg_fb_0_${stamp}`, label: "Intro", start: 0, end: introEnd, enabled: true },
      { id: `seg_fb_1_${stamp}`, label: "Main", start: introEnd, end: outroStart, enabled: true },
      { id: `seg_fb_2_${stamp}`, label: "Outro", start: outroStart, end: dur, enabled: true },
    ],
    dur
  );
}

/**
 * Sorts a mix queue by BPM ascending (fallback to original index for equal/missing BPM).
 */
export function sortMixTracksByBpm(
  trackIds: string[],
  trackMap: Map<string, Track>
): string[] {
  return trackIds
    .map((id, idx) => {
      const bpm = trackMap.get(id)?.analysis?.bpm;
      const validBpm = typeof bpm === "number" && Number.isFinite(bpm) && bpm > 0 ? bpm : 9999;
      return { id, idx, bpm: validBpm };
    })
    .sort((a, b) => (a.bpm !== b.bpm ? a.bpm - b.bpm : a.idx - b.idx))
    .map((x) => x.id);
}

export function computeMixBpmRange(
  trackIds: string[],
  trackMap: Map<string, Track>
): { min: number; max: number } | null {
  let min = Infinity;
  let max = -Infinity;
  for (const id of trackIds) {
    const bpm = trackMap.get(id)?.analysis?.bpm;
    if (typeof bpm === "number" && Number.isFinite(bpm) && bpm >= 40 && bpm <= 240) {
      if (bpm < min) min = bpm;
      if (bpm > max) max = bpm;
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return { min: Math.round(min), max: Math.round(max) };
}

export function normalizeSavedMixes(raw: unknown): SavedMix[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedMix[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const m = item as Partial<SavedMix>;
    if (typeof m.id !== "string" || !m.id.trim() || typeof m.name !== "string") {
      continue;
    }
    const trackIds = Array.isArray(m.trackIds)
      ? m.trackIds.filter(
          (id): id is string => typeof id === "string" && id.trim().length > 0
        )
      : [];
    out.push({
      id: m.id.trim(),
      name: m.name.trim().slice(0, 60) || "Untitled Mix",
      trackIds,
      crossfadeSec: normalizeCrossfadeSec(m.crossfadeSec),
      respectParts: typeof m.respectParts === "boolean" ? m.respectParts : true,
      createdAt:
        typeof m.createdAt === "number" && Number.isFinite(m.createdAt)
          ? m.createdAt
          : Date.now(),
    });
  }
  return out;
}

export function pruneMixTrackIds(
  trackIds: string[],
  validTrackIds: Set<string>
): string[] {
  return trackIds.filter((id) => validTrackIds.has(id));
}

export function resolveMixNextIndex(
  currentIndex: number,
  totalTracks: number,
  loopMix = false
): number {
  if (totalTracks <= 0) return -1;
  const next = currentIndex + 1;
  if (next < totalTracks) return next;
  return loopMix ? 0 : -1;
}

export function computeMixSlices(
  trackIds: string[],
  trackMap: Map<string, Track>,
  respectParts: boolean
): ExportSlice[] {
  const slices: ExportSlice[] = [];
  for (const id of trackIds) {
    const track = trackMap.get(id);
    if (!track) continue;
    const dur = safeDuration(track.duration);
    if (dur <= 0) continue;
    const title = track.metadata?.title || track.name || "Untitled Song";
    const active = respectParts ? getActiveSegmentsForTrack(track, dur) : [];
    if (active.length === 0) {
      slices.push({ trackId: track.id, title, start: 0, end: dur, duration: dur });
    } else {
      for (const seg of active) {
        const segDur = seg.end - seg.start;
        if (segDur >= MIN_SEGMENT_SEC) {
          slices.push({
            trackId: track.id,
            title,
            start: seg.start,
            end: seg.end,
            duration: Number(segDur.toFixed(2)),
          });
        }
      }
    }
  }
  return slices;
}

export function computeMixTotalDuration(
  trackIds: string[],
  trackMap: Map<string, Track>,
  respectParts: boolean,
  crossfadeSec: MixCrossfadeSec = 0
): number {
  const slices = computeMixSlices(trackIds, trackMap, respectParts);
  if (slices.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < slices.length; i++) {
    total += slices[i].duration;
    if (i > 0 && crossfadeSec > 0) {
      const overlap = Math.min(
        crossfadeSec,
        slices[i - 1].duration * 0.45,
        slices[i].duration * 0.45
      );
      total -= overlap;
    }
  }
  return Number(Math.max(0, total).toFixed(2));
}

export function buildMixExportPlan(
  trackIds: string[],
  trackMap: Map<string, Track>,
  respectParts: boolean,
  crossfadeSec: MixCrossfadeSec,
  isMobile = false,
  sampleRate = 44100
): MixExportPlan {
  const slices = computeMixSlices(trackIds, trackMap, respectParts);
  const rawTotalSec = Number(
    slices.reduce((acc, s) => acc + s.duration, 0).toFixed(2)
  );
  const outputTotalSec = computeMixTotalDuration(
    trackIds,
    trackMap,
    respectParts,
    crossfadeSec
  );
  const limitSec = isMobile
    ? MAX_MERGE_EXPORT_SEC_MOBILE
    : MAX_MERGE_EXPORT_SEC_DESKTOP;
  // Stereo 16-bit PCM = 4 bytes per frame + 44 byte WAV header
  const estimatedWavBytes = Math.ceil(outputTotalSec * sampleRate * 4) + 44;

  return {
    slices,
    rawTotalSec,
    outputTotalSec,
    crossfadeSec,
    exceedsLimit: outputTotalSec > limitSec,
    limitSec,
    estimatedWavBytes,
  };
}

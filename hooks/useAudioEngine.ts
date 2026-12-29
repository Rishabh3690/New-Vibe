"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  applyEnhancementToSlot,
  createDoubleChainAudioGraph,
  DoubleChainAudioGraph,
  getSpeedVibeMode,
} from "../lib/dsp";
import {
  ABRepeatState,
  EnhancementSettings,
  PlaybackSpeed,
  Track,
  VisualizerLevels,
} from "../lib/types";
import {
  ActiveSegment,
  findSegmentAction,
  snapSeekToActiveSegment,
} from "../lib/segments";

function applyPreservesPitch(audio: HTMLAudioElement, preserves: boolean) {
  const el = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
    mozPreservesPitch?: boolean;
  };
  if ("preservesPitch" in el) el.preservesPitch = preserves;
  if ("webkitPreservesPitch" in el) el.webkitPreservesPitch = preserves;
  if ("mozPreservesPitch" in el) el.mozPreservesPitch = preserves;
}

interface UseAudioEngineOptions {
  currentTrack: Track | null;
  isPlaying: boolean;
  volume: number;
  playbackSpeed: PlaybackSpeed;
  loopTrack: boolean;
  abRepeat: ABRepeatState;
  enhancement: EnhancementSettings;
  activeSegments?: ActiveSegment[];
  crossfadeSec?: number;
  restoredPosition: number | null;
  onRestoredPositionApplied: () => void;
  onTimeUpdate: (time: number) => void;
  onDurationChange: (duration: number) => void;
  onAutoAdvance: () => void;
  onDecodeError: (msg: string) => void;
  onAutoplayBlocked: (blocked: boolean) => void;
}

export interface AudioEngineController {
  seek: (seconds: number) => void;
  getCurrentTime: () => number;
  getAnalyserNode: () => AnalyserNode | null;
  getVisualizerLevels: () => VisualizerLevels;
  resumeAudioContext: () => Promise<boolean>;
}

/**
 * Streaming HTMLAudioElement routed into a single Web Audio mastering chain.
 * Starts playback immediately without copying/decoding the entire audio file into RAM,
 * and throttles React time updates to 4 Hz to eliminate 60fps full-tree re-renders.
 */
export function useAudioEngine({
  currentTrack,
  isPlaying,
  volume,
  playbackSpeed,
  loopTrack,
  abRepeat,
  enhancement,
  activeSegments = [],
  crossfadeSec = 0,
  restoredPosition,
  onRestoredPositionApplied,
  onTimeUpdate,
  onDurationChange,
  onAutoAdvance,
  onDecodeError,
  onAutoplayBlocked,
}: UseAudioEngineOptions): AudioEngineController {
  const graphRef = useRef<DoubleChainAudioGraph | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const objectUrlCacheRef = useRef<Map<string, string>>(new Map());
  const loadedTrackIdRef = useRef<string | null>(null);
  const activeTrackRef = useRef<Track | null>(null);

  const isPlayingRef = useRef(isPlaying);
  const playbackSpeedRef = useRef(playbackSpeed);
  const loopTrackRef = useRef(loopTrack);
  const abRepeatRef = useRef(abRepeat);
  const enhancementRef = useRef(enhancement);
  const activeSegmentsRef = useRef<ActiveSegment[]>(activeSegments);
  const crossfadeSecRef = useRef<number>(crossfadeSec);
  const restoredPositionRef = useRef<number | null>(restoredPosition);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastMomentAdaptMsRef = useRef<number>(0);
  const lastSegmentSkipMsRef = useRef<number>(0);
  const endAdvanceGuardRef = useRef<boolean>(false);
  const freqScratchRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const prevBassEnergyRef = useRef<number>(0);
  const beatPulseHoldRef = useRef<number>(0);

  const callbacksRef = useRef({
    onRestoredPositionApplied,
    onTimeUpdate,
    onDurationChange,
    onAutoAdvance,
    onDecodeError,
    onAutoplayBlocked,
  });

  useEffect(() => {
    callbacksRef.current = {
      onRestoredPositionApplied,
      onTimeUpdate,
      onDurationChange,
      onAutoAdvance,
      onDecodeError,
      onAutoplayBlocked,
    };
  }, [
    onRestoredPositionApplied,
    onTimeUpdate,
    onDurationChange,
    onAutoAdvance,
    onDecodeError,
    onAutoplayBlocked,
  ]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    loopTrackRef.current = loopTrack;
    if (audioElRef.current) {
      audioElRef.current.loop = loopTrack;
    }
  }, [loopTrack]);

  useEffect(() => {
    abRepeatRef.current = abRepeat;
  }, [abRepeat]);

  useEffect(() => {
    enhancementRef.current = enhancement;
  }, [enhancement]);

  useEffect(() => {
    activeSegmentsRef.current = activeSegments;
  }, [activeSegments]);

  useEffect(() => {
    crossfadeSecRef.current = crossfadeSec;
  }, [crossfadeSec]);

  useEffect(() => {
    restoredPositionRef.current = restoredPosition;
  }, [restoredPosition]);

  const ensureAudioGraph = useCallback((): {
    audio: HTMLAudioElement;
    graph: DoubleChainAudioGraph;
  } | null => {
    if (typeof window === "undefined") return null;

    if (!audioElRef.current) {
      const audio = new Audio();
      audio.preload = "auto";
      audio.volume = 1.0;
      audio.loop = loopTrackRef.current;
      audio.playbackRate = playbackSpeedRef.current;
      const initMode = getSpeedVibeMode(playbackSpeedRef.current);
      applyPreservesPitch(audio, initMode.preservesPitch);

      audio.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          callbacksRef.current.onDurationChange(audio.duration);
        }
      });

      audio.addEventListener("ended", () => {
        const ab = abRepeatRef.current;
        if (ab.active && ab.a !== null && ab.b !== null) {
          audio.currentTime = ab.a;
          audio.play().catch(() => {});
          return;
        }
        if (loopTrackRef.current) {
          const segs = activeSegmentsRef.current;
          const startPos = segs.length > 0 ? segs[0].start : 0;
          audio.currentTime = startPos;
          callbacksRef.current.onTimeUpdate(startPos);
          audio.play().catch(() => {});
          return;
        }
        callbacksRef.current.onTimeUpdate(0);
        callbacksRef.current.onAutoAdvance();
      });

      audio.addEventListener("error", () => {
        const track = activeTrackRef.current;
        if (!track || !audio.getAttribute("src")) return;
        callbacksRef.current.onDecodeError(
          `Could not play "${track.name}". Ensure your browser supports this format.`
        );
      });

      audioElRef.current = audio;
    }

    if (!graphRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      let ctx: AudioContext;
      try {
        ctx = new AudioCtx({ latencyHint: "playback" });
      } catch {
        ctx = new AudioCtx();
      }
      const graph = createDoubleChainAudioGraph(ctx);
      graph.masterGain.gain.value = 1.0;
      const source = ctx.createMediaElementSource(audioElRef.current);
      source.connect(graph.slotA.inputGain);
      mediaSourceRef.current = source;
      graphRef.current = graph;
    }

    return { audio: audioElRef.current, graph: graphRef.current };
  }, []);

  const getObjectUrl = useCallback((track: Track): string => {
    const cache = objectUrlCacheRef.current;
    const existing = cache.get(track.id);
    if (existing) {
      cache.delete(track.id);
      cache.set(track.id, existing);
      return existing;
    }
    const url = URL.createObjectURL(track.blob);
    if (cache.size >= 16) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) {
        const oldUrl = cache.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        cache.delete(oldestKey);
      }
    }
    cache.set(track.id, url);
    return url;
  }, []);

  const resumeAudioContext = useCallback(async (): Promise<boolean> => {
    const pair = ensureAudioGraph();
    if (!pair) return false;
    try {
      if (pair.graph.context.state === "suspended") {
        await pair.graph.context.resume();
      }
      const resumed = pair.graph.context.state === "running";
      callbacksRef.current.onAutoplayBlocked(!resumed);
      return resumed;
    } catch {
      callbacksRef.current.onAutoplayBlocked(true);
      return false;
    }
  }, [ensureAudioGraph]);

  // Keep audio element playbackRate, pitch preservation, and speed-tuned EQ synced
  useEffect(() => {
    const mode = getSpeedVibeMode(playbackSpeed);
    const audio = audioElRef.current;
    if (audio) {
      audio.playbackRate = playbackSpeed;
      applyPreservesPitch(audio, mode.preservesPitch);
    }
    const graph = graphRef.current;
    if (graph) {
      applyEnhancementToSlot(
        graph.slotA,
        activeTrackRef.current?.analysis ?? null,
        enhancementRef.current,
        audio?.currentTime || 0,
        playbackSpeed
      );
    }
  }, [playbackSpeed]);

  // Load current track via instant blob URL streaming
  useEffect(() => {
    activeTrackRef.current = currentTrack;
    if (!currentTrack) {
      loadedTrackIdRef.current = null;
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.removeAttribute("src");
        audioElRef.current.load();
      }
      return;
    }

    const pair = ensureAudioGraph();
    if (!pair) return;
    const { audio, graph } = pair;

    if (loadedTrackIdRef.current === currentTrack.id) {
      applyEnhancementToSlot(
        graph.slotA,
        currentTrack.analysis,
        enhancementRef.current,
        audio.currentTime || 0,
        playbackSpeedRef.current
      );
      return;
    }

    loadedTrackIdRef.current = currentTrack.id;
    endAdvanceGuardRef.current = false;
    const rawInitialPos = restoredPositionRef.current ?? 0;
    if (restoredPositionRef.current !== null) {
      callbacksRef.current.onRestoredPositionApplied();
    }
    const segs = activeSegmentsRef.current;
    const initialPos =
      segs.length > 0
        ? snapSeekToActiveSegment(segs, rawInitialPos, currentTrack.duration)
        : rawInitialPos;

    const url = getObjectUrl(currentTrack);
    audio.src = url;
    audio.playbackRate = playbackSpeedRef.current;
    applyPreservesPitch(
      audio,
      getSpeedVibeMode(playbackSpeedRef.current).preservesPitch
    );
    audio.volume = 1.0;

    if (initialPos > 0) {
      const applyInitialSeek = () => {
        try {
          audio.currentTime = Math.min(
            initialPos,
            Number.isFinite(audio.duration) ? audio.duration : initialPos
          );
        } catch {
          // ignore
        }
      };
      if (audio.readyState >= 1) {
        applyInitialSeek();
      } else {
        audio.addEventListener("loadedmetadata", applyInitialSeek, {
          once: true,
        });
      }
    }

    // Smooth fade-in on mix crossfade transitions
    const xfade = crossfadeSecRef.current;
    if (xfade > 0 && isPlayingRef.current) {
      const now = graph.context.currentTime;
      graph.masterGain.gain.cancelScheduledValues(now);
      graph.masterGain.gain.setValueAtTime(0.08, now);
      graph.masterGain.gain.linearRampToValueAtTime(
        1.0,
        now + Math.min(xfade * 0.6, 1.8)
      );
    } else {
      graph.masterGain.gain.setTargetAtTime(1.0, graph.context.currentTime, 0.02);
    }

    callbacksRef.current.onTimeUpdate(initialPos);
    applyEnhancementToSlot(
      graph.slotA,
      currentTrack.analysis,
      enhancementRef.current,
      initialPos,
      playbackSpeedRef.current
    );

    if (isPlayingRef.current) {
      if (graph.context.state === "suspended") {
        graph.context.resume().catch(() => {});
      }
      audio
        .play()
        .then(() => {
          callbacksRef.current.onAutoplayBlocked(false);
        })
        .catch((err: unknown) => {
          const name = err instanceof Error ? err.name : "";
          if (name === "NotAllowedError") {
            callbacksRef.current.onAutoplayBlocked(true);
          }
        });
    }
  }, [currentTrack, ensureAudioGraph, getObjectUrl]);

  // Play / Pause synchronization
  useEffect(() => {
    if (!currentTrack) return;
    const pair = ensureAudioGraph();
    if (!pair) return;
    const { audio, graph } = pair;

    if (isPlaying) {
      if (graph.context.state === "suspended") {
        graph.context
          .resume()
          .then(() => {
            callbacksRef.current.onAutoplayBlocked(
              graph.context.state !== "running"
            );
          })
          .catch(() => {
            callbacksRef.current.onAutoplayBlocked(true);
          });
      }
      audio
        .play()
        .then(() => {
          callbacksRef.current.onAutoplayBlocked(false);
        })
        .catch((err: unknown) => {
          const name = err instanceof Error ? err.name : "";
          if (name === "NotAllowedError") {
            callbacksRef.current.onAutoplayBlocked(true);
          }
        });
    } else {
      audio.pause();
    }
  }, [currentTrack, ensureAudioGraph, isPlaying]);

  // Apply enhancement parameter updates to the single active chain
  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    const t = audioElRef.current?.currentTime || 0;
    applyEnhancementToSlot(
      graph.slotA,
      currentTrack?.analysis ?? null,
      enhancement,
      t,
      playbackSpeedRef.current
    );
  }, [currentTrack?.analysis, enhancement]);

  // Keep output volume permanently full (1.0)
  useEffect(() => {
    void volume;
    if (audioElRef.current) {
      audioElRef.current.volume = 1.0;
    }
    const graph = graphRef.current;
    if (graph) {
      graph.masterGain.gain.setTargetAtTime(1.0, graph.context.currentTime, 0.02);
    }
  }, [volume]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioElRef.current;
      const maxDur =
        audio && Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : currentTrack?.duration || 0;
      const segs = activeSegmentsRef.current;
      const rawTarget = Math.max(0, Math.min(seconds, maxDur));
      const target =
        segs.length > 0
          ? snapSeekToActiveSegment(segs, rawTarget, maxDur)
          : rawTarget;
      endAdvanceGuardRef.current = false;
      if (audio) {
        try {
          audio.currentTime = target;
        } catch {
          // ignore if metadata not yet loaded
        }
      }
      callbacksRef.current.onTimeUpdate(target);
    },
    [currentTrack?.duration]
  );

  // Throttled timeupdate + O(log n) segment skip + A-B repeat + mix crossfade + vibeCurve adaptation
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const pollMs = activeSegments.length > 0 || crossfadeSec > 0 ? 150 : 250;

    timerRef.current = setInterval(() => {
      const audio = audioElRef.current;
      const graph = graphRef.current;
      if (!audio || audio.paused) return;

      const current = audio.currentTime || 0;
      const track = activeTrackRef.current;
      const maxDur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : track?.duration || 0;

      const segs = activeSegmentsRef.current;
      if (segs.length > 0) {
        const res = findSegmentAction(segs, current, maxDur);
        if (res.action === "skip") {
          const nowMs = performance.now();
          if (nowMs - lastSegmentSkipMsRef.current > 180) {
            lastSegmentSkipMsRef.current = nowMs;
            try {
              audio.currentTime = res.targetTime;
            } catch {
              // ignore
            }
            callbacksRef.current.onTimeUpdate(res.targetTime);
            return;
          }
        } else if (res.action === "end") {
          if (loopTrackRef.current) {
            try {
              audio.currentTime = segs[0].start;
            } catch {
              // ignore
            }
            callbacksRef.current.onTimeUpdate(segs[0].start);
            return;
          }
          if (!endAdvanceGuardRef.current) {
            endAdvanceGuardRef.current = true;
            callbacksRef.current.onAutoAdvance();
            return;
          }
        }
      }

      // Smooth fade-out envelope near track/segment end during continuous mix playback
      const xfade = crossfadeSecRef.current;
      if (graph && xfade > 0 && !loopTrackRef.current && maxDur > 0) {
        const effectiveEnd =
          segs.length > 0 ? segs[segs.length - 1].end : maxDur;
        const remaining = effectiveEnd - current;
        if (remaining > 0 && remaining <= xfade) {
          const ratio = Math.max(0.12, Math.min(1, remaining / xfade));
          graph.masterGain.gain.setTargetAtTime(
            Math.sin(ratio * Math.PI * 0.5),
            graph.context.currentTime,
            0.05
          );
        }
      }

      callbacksRef.current.onTimeUpdate(current);

      const ab = abRepeatRef.current;
      if (ab.active && ab.a !== null && ab.b !== null && current >= ab.b) {
        seek(ab.a);
        return;
      }

      const nowMs = performance.now();
      if (
        graph &&
        enhancementRef.current.enabled &&
        track?.analysis?.vibeCurve?.length &&
        nowMs - lastMomentAdaptMsRef.current >= 400
      ) {
        lastMomentAdaptMsRef.current = nowMs;
        applyEnhancementToSlot(
          graph.slotA,
          track.analysis,
          enhancementRef.current,
          current,
          playbackSpeedRef.current
        );
      }
    }, pollMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activeSegments.length, crossfadeSec, isPlaying, seek]);

  // Cleanup on unmount
  useEffect(() => {
    const cache = objectUrlCacheRef.current;
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.removeAttribute("src");
        audioElRef.current = null;
      }
      if (mediaSourceRef.current) {
        try {
          mediaSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        mediaSourceRef.current = null;
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
      if (graphRef.current) {
        graphRef.current.context.close().catch(() => {});
        graphRef.current = null;
      }
    };
  }, []);

  const getCurrentTime = useCallback((): number => {
    return audioElRef.current?.currentTime || 0;
  }, []);

  const getVisualizerLevels = useCallback((): VisualizerLevels => {
    const analyser = graphRef.current?.masterAnalyser;
    if (!analyser || !isPlayingRef.current) {
      return { bass: 0.06, mid: 0.06, high: 0.06, energy: 0.08, beatPulse: 0 };
    }
    const binCount = analyser.frequencyBinCount;
    if (!freqScratchRef.current || freqScratchRef.current.length !== binCount) {
      freqScratchRef.current = new Uint8Array(binCount);
    }
    analyser.getByteFrequencyData(freqScratchRef.current);

    let bassSum = 0;
    let bassPeak = 0;
    for (let i = 0; i <= 10 && i < binCount; i++) {
      const v = freqScratchRef.current[i];
      bassSum += v;
      if (v > bassPeak) bassPeak = v;
    }
    const bass = Math.min(
      1,
      (bassSum / (11 * 255)) * 0.55 + (bassPeak / 255) * 0.6
    );

    let midSum = 0;
    for (let i = 11; i <= 75 && i < binCount; i++) {
      midSum += freqScratchRef.current[i];
    }
    const mid = Math.min(1, (midSum / (65 * 255)) * 1.25);

    let highSum = 0;
    const highEnd = Math.min(260, binCount - 1);
    for (let i = 76; i <= highEnd; i++) {
      highSum += freqScratchRef.current[i];
    }
    const high = Math.min(
      1,
      (highSum / (Math.max(1, highEnd - 75) * 255)) * 1.45
    );

    const energy = Math.min(1, bass * 0.45 + mid * 0.35 + high * 0.2);

    const delta = bass - prevBassEnergyRef.current;
    prevBassEnergyRef.current = bass * 0.72 + prevBassEnergyRef.current * 0.28;
    if (delta > 0.06 || bass > 0.72) {
      beatPulseHoldRef.current = Math.min(
        1,
        Math.max(beatPulseHoldRef.current, bass * 0.95 + delta * 1.8)
      );
    } else {
      beatPulseHoldRef.current *= 0.84;
    }

    return {
      bass,
      mid,
      high,
      energy,
      beatPulse: Math.max(0, Math.min(1, beatPulseHoldRef.current)),
    };
  }, []);

  const getAnalyserNode = useCallback((): AnalyserNode | null => {
    return graphRef.current?.masterAnalyser || null;
  }, []);

  return {
    seek,
    getCurrentTime,
    getAnalyserNode,
    getVisualizerLevels,
    resumeAudioContext,
  };
}

"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useStore } from "../store/useStore";
import { useAudioEngine } from "./useAudioEngine";
import { useSongAnalysis } from "./useSongAnalysis";
import { getActiveSegmentsForTrack } from "../lib/segments";
import { Track } from "../lib/types";

export function usePlayer() {
  const tracks = useStore((s) => s.tracks);
  const currentTrackId = useStore((s) => s.currentTrackId);
  const isPlaying = useStore((s) => s.isPlaying);
  const currentTime = useStore((s) => s.currentTime);
  const restoredPosition = useStore((s) => s.restoredPosition);
  const duration = useStore((s) => s.duration);
  const volume = useStore((s) => s.volume);
  const playbackSpeed = useStore((s) => s.playbackSpeed);
  const loopTrack = useStore((s) => s.loopTrack);
  const abRepeat = useStore((s) => s.abRepeat);
  const enhancement = useStore((s) => s.enhancement);
  const visualsEnabled = useStore((s) => s.visualsEnabled);
  const barStyle = useStore((s) => s.barStyle);
  const isFullscreenVibe = useStore((s) => s.isFullscreenVibe);
  const zenShuffleEnabled = useStore((s) => s.zenShuffleEnabled);
  const activeMixSession = useStore((s) => s.activeMixSession);

  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const setCurrentTime = useStore((s) => s.setCurrentTime);
  const clearRestoredPosition = useStore((s) => s.clearRestoredPosition);
  const setDuration = useStore((s) => s.setDuration);
  const setVolume = useStore((s) => s.setVolume);
  const setPlaybackSpeed = useStore((s) => s.setPlaybackSpeed);
  const setLoopTrack = useStore((s) => s.setLoopTrack);
  const setEnhancement = useStore((s) => s.setEnhancement);
  const selectEnhancementPreset = useStore((s) => s.selectEnhancementPreset);
  const applySmartOptimalEnhancement = useStore(
    (s) => s.applySmartOptimalEnhancement
  );
  const saveTrackEnhancement = useStore((s) => s.saveTrackEnhancement);
  const clearTrackEnhancement = useStore((s) => s.clearTrackEnhancement);
  const setTrackSongType = useStore((s) => s.setTrackSongType);
  const reorderQueue = useStore((s) => s.reorderQueue);
  const toggleEnhancementEnabled = useStore((s) => s.toggleEnhancementEnabled);
  const toggleAbOriginal = useStore((s) => s.toggleAbOriginal);
  const setLoudnessBoosterLevel = useStore((s) => s.setLoudnessBoosterLevel);
  const cycleLoudnessBooster = useStore((s) => s.cycleLoudnessBooster);
  const toggleLoudness200 = useStore((s) => s.toggleLoudness200);
  const setVisualsEnabled = useStore((s) => s.setVisualsEnabled);
  const setBarStyle = useStore((s) => s.setBarStyle);
  const setFullscreenVibe = useStore((s) => s.setFullscreenVibe);
  const toggleFullscreenVibe = useStore((s) => s.toggleFullscreenVibe);
  const toggleZenShuffle = useStore((s) => s.toggleZenShuffle);
  const setAutoplayBlocked = useStore((s) => s.setAutoplayBlocked);
  const selectTrack = useStore((s) => s.selectTrack);
  const advanceToNextTrack = useStore((s) => s.advanceToNextTrack);
  const stepToPrevTrack = useStore((s) => s.stepToPrevTrack);
  const persistSessionSnapshot = useStore((s) => s.persistSessionSnapshot);
  const stopActiveMix = useStore((s) => s.stopActiveMix);
  const addToast = useStore((s) => s.addToast);

  const currentTrack: Track | null = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) || null,
    [tracks, currentTrackId]
  );

  const respectParts = activeMixSession ? activeMixSession.respectParts : true;
  const activeSegments = useMemo(
    () =>
      respectParts
        ? getActiveSegmentsForTrack(currentTrack, duration || currentTrack?.duration)
        : [],
    [currentTrack, duration, respectParts]
  );
  const crossfadeSec = activeMixSession?.crossfadeSec ?? 0;

  const { analyzeTrackWithAPI } = useSongAnalysis();
  const autoAnalyzedIdsRef = useRef<Set<string>>(new Set());

  // Send unanalyzed track metadata + acoustic data to Gemini to pick color shelf & preset
  useEffect(() => {
    if (!currentTrack) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (
      currentTrack.analysis.apiAnalyzed ||
      currentTrack.analysis.apiAnalyzing ||
      currentTrack.analysis.apiError
    ) {
      return;
    }
    if (autoAnalyzedIdsRef.current.has(currentTrack.id)) return;
    autoAnalyzedIdsRef.current.add(currentTrack.id);
    void analyzeTrackWithAPI(
      currentTrack,
      undefined,
      currentTrack.blob?.type || "audio/wav",
      false
    );
  }, [currentTrack, analyzeTrackWithAPI]);

  const onDecodeError = useCallback(
    (msg: string) => {
      setIsPlaying(false);
      addToast(msg, "error");
    },
    [addToast, setIsPlaying]
  );

  const advanceRef = useRef<() => void>(() => {});

  const engine = useAudioEngine({
    currentTrack,
    isPlaying,
    volume,
    playbackSpeed,
    loopTrack,
    abRepeat,
    enhancement,
    activeSegments,
    crossfadeSec,
    restoredPosition,
    onRestoredPositionApplied: clearRestoredPosition,
    onTimeUpdate: setCurrentTime,
    onDurationChange: setDuration,
    onAutoAdvance: () => advanceRef.current(),
    onDecodeError,
    onAutoplayBlocked: setAutoplayBlocked,
  });

  useEffect(() => {
    if (!currentTrackId) return;
    const interval = setInterval(() => {
      if (isPlaying) {
        void persistSessionSnapshot();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [currentTrackId, isPlaying, persistSessionSnapshot]);

  useEffect(() => {
    if (!isPlaying && currentTrackId) {
      void persistSessionSnapshot();
    }
  }, [currentTrackId, isPlaying, persistSessionSnapshot]);

  useEffect(() => {
    const handleUnload = () => {
      void persistSessionSnapshot();
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [persistSessionSnapshot]);

  const playNextTrack = useCallback(() => {
    const keepMix = Boolean(useStore.getState().activeMixSession);
    const next = advanceToNextTrack();
    if (!next) return;
    if (next.id === currentTrack?.id) {
      const startPos = activeSegments.length > 0 ? activeSegments[0].start : 0;
      engine.seek(startPos);
      setIsPlaying(true);
      return;
    }
    selectTrack(next.id, true, { keepMixSession: keepMix });
  }, [activeSegments, advanceToNextTrack, currentTrack?.id, engine, selectTrack, setIsPlaying]);

  useEffect(() => {
    advanceRef.current = playNextTrack;
  }, [playNextTrack]);

  const playPrevTrack = useCallback(() => {
    const t = engine.getCurrentTime();
    const startPos = activeSegments.length > 0 ? activeSegments[0].start : 0;
    if (t > startPos + 3 && currentTrack) {
      engine.seek(startPos);
      return;
    }
    const keepMix = Boolean(useStore.getState().activeMixSession);
    const prev = stepToPrevTrack();
    if (!prev) return;
    if (prev.id === currentTrack?.id) {
      engine.seek(startPos);
      setIsPlaying(true);
      return;
    }
    selectTrack(prev.id, true, { keepMixSession: keepMix });
  }, [activeSegments, currentTrack, engine, selectTrack, setIsPlaying, stepToPrevTrack]);

  const togglePlay = useCallback(() => {
    if (!currentTrack && tracks.length > 0) {
      selectTrack(tracks[0].id, true);
      return;
    }
    if (!currentTrack) return;
    setIsPlaying(!isPlaying);
  }, [currentTrack, isPlaying, selectTrack, setIsPlaying, tracks]);

  return {
    currentTrack,
    isPlaying,
    currentTime,
    duration: duration || currentTrack?.duration || 0,
    volume,
    playbackSpeed,
    loopTrack,
    abRepeat,
    enhancement,
    visualsEnabled,
    barStyle,
    isFullscreenVibe,
    zenShuffleEnabled,
    activeSegments,
    activeMixSession,
    stopActiveMix,
    togglePlay,
    seek: engine.seek,
    getCurrentTime: engine.getCurrentTime,
    getAnalyserNode: engine.getAnalyserNode,
    getVisualizerLevels: engine.getVisualizerLevels,
    resumeAudioContext: engine.resumeAudioContext,
    setVolume,
    setPlaybackSpeed,
    setLoopTrack,
    setEnhancement,
    selectEnhancementPreset,
    applySmartOptimalEnhancement,
    saveTrackEnhancement,
    clearTrackEnhancement,
    setTrackSongType,
    reorderQueue,
    toggleEnhancementEnabled,
    toggleAbOriginal,
    setLoudnessBoosterLevel,
    cycleLoudnessBooster,
    toggleLoudness200,
    setVisualsEnabled,
    setBarStyle,
    setFullscreenVibe,
    toggleFullscreenVibe,
    toggleZenShuffle,
    playNextTrack,
    playPrevTrack,
    selectTrack,
  };
}

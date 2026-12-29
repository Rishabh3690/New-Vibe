"use client";

import React, { memo, useEffect, useRef } from "react";
import {
  BarStyleMode,
  FeelingMood,
  VisualizerLevels,
} from "../lib/types";
import type { SongTypePalette } from "../lib/songTypePalettes";

interface VisualizerProps {
  getAnalyserNode: () => AnalyserNode | null;
  getVisualizerLevels?: () => VisualizerLevels;
  getCurrentTime?: () => number;
  beatTimestamps?: number[];
  accentColor?: string;
  feelingMood?: FeelingMood;
  songTypePalette?: SongTypePalette;
  barStyle?: BarStyleMode;
  loudnessPercent?: number;
  beatImpact?: number;
  crossfadeDuration?: number;
  visualsEnabled: boolean;
  isPlaying: boolean;
  fullscreen?: boolean;
}

interface ShockwaveRing {
  active: boolean;
  radius: number;
  maxRadius: number;
  alpha: number;
  r: number;
  g: number;
  b: number;
}

interface VibeEmber {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  r: number;
  g: number;
  b: number;
}

/** O(log n) binary search returning the beat index inside [-0.03s, +0.075s] of curSec, or -1. */
export function findActiveBeatIndex(beats: number[], curSec: number): number {
  const n = beats.length;
  if (n === 0 || !Number.isFinite(curSec)) return -1;

  let lo = 0;
  let hi = n - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const t = beats[mid];
    if (curSec < t - 0.03) {
      hi = mid - 1;
    } else if (curSec > t + 0.075) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  return -1;
}

/**
 * Pure log-scale spectrum column mapper:
 * Maps normalized horizontal column [col0, col1] logarithmically across [28 Hz .. 15500 Hz].
 */
export function computeLogSpectrumMagnitude(
  freqData: Uint8Array,
  col0: number,
  col1: number,
  sampleRate = 44100,
  fftSize = 2048
): number {
  const binCount = freqData.length;
  if (binCount === 0) return 0;

  const minFreq = 28;
  const maxFreq = Math.min(15500, sampleRate * 0.48);
  const logRatio = maxFreq / minFreq;

  const fStart = minFreq * Math.pow(logRatio, Math.max(0, Math.min(1, col0)));
  const fEnd = minFreq * Math.pow(logRatio, Math.max(0, Math.min(1, col1)));
  const fCenter = (fStart + fEnd) * 0.5;

  const binHz = sampleRate / fftSize;

  if (fCenter < 260) {
    const exactBin = Math.max(0, Math.min(binCount - 1, fCenter / binHz));
    const lowBin = Math.floor(exactBin);
    const highBin = Math.min(binCount - 1, lowBin + 1);
    const frac = exactBin - lowBin;
    const v0 = freqData[lowBin] || 0;
    const v1 = freqData[highBin] || 0;
    return (v0 * (1 - frac) + v1 * frac) / 255;
  }

  const startBin = Math.max(0, Math.min(binCount - 1, Math.floor(fStart / binHz)));
  const endBin = Math.max(startBin, Math.min(binCount - 1, Math.ceil(fEnd / binHz)));

  let maxVal = 0;
  let sum = 0;
  let count = 0;
  for (let b = startBin; b <= endBin; b++) {
    const v = freqData[b] || 0;
    if (v > maxVal) maxVal = v;
    sum += v;
    count++;
  }
  const avgVal = count > 0 ? sum / count : 0;
  return (maxVal * 0.78 + avgVal * 0.22) / 255;
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "").replace("#", "");
  if (clean.length !== 6) return [255, 107, 74];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [255, 107, 74];
  }
  return [r, g, b];
}

function lerpColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

export function getFeelingPalette(
  mood: FeelingMood | undefined,
  baseHex: string,
  bass: number,
  energy: number
): {
  lowRgb: [number, number, number];
  peakRgb: [number, number, number];
  capRgb: [number, number, number];
} {
  const base = parseHexToRgb(baseHex);
  const presets: Record<
    FeelingMood,
    { top: [number, number, number]; hot: [number, number, number] }
  > = {
    euphoric: { top: [45, 212, 191], hot: [56, 189, 248] },
    "bass-heavy": { top: [249, 115, 22], hot: [251, 191, 36] },
    "warm-chill": { top: [245, 158, 11], hot: [253, 186, 116] },
    electric: { top: [168, 85, 247], hot: [34, 211, 238] },
    cinematic: { top: [59, 130, 246], hot: [129, 140, 248] },
    "bright-pop": { top: [236, 72, 153], hot: [45, 212, 191] },
  };

  const chosen = presets[mood || "euphoric"] || presets.euphoric;
  const surgeMix = Math.max(0, Math.min(1, bass * 0.65 + energy * 0.35));
  const peakRgb = lerpColor(chosen.top, chosen.hot, surgeMix);
  const capRgb = lerpColor(peakRgb, [255, 255, 255], 0.35 + energy * 0.25);

  return {
    lowRgb: base,
    peakRgb,
    capRgb,
  };
}

const NUM_BARS = 64;

function VisualizerComponent({
  getAnalyserNode,
  getVisualizerLevels,
  getCurrentTime,
  beatTimestamps = [],
  accentColor = "#FF6B4A",
  feelingMood = "euphoric",
  songTypePalette,
  loudnessPercent = 100,
  beatImpact = 0.75,
  crossfadeDuration = 0.5,
  visualsEnabled,
  isPlaying,
  fullscreen = false,
}: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Persistent animation state across play/pause toggles enables smooth stop deceleration
  const simRef = useRef({
    smoothedBars: new Float32Array(NUM_BARS),
    peakCaps: new Float32Array(NUM_BARS),
    peakHoldMs: new Float32Array(NUM_BARS),
    peakVel: new Float32Array(NUM_BARS),
    peakFlash: new Float32Array(NUM_BARS),
    rawCols: new Float32Array(NUM_BARS),
    transientKick: 0,
    prevBass: 0,
    runningPeak: 0.34,
    lastBeatIdx: -1,
    lastShockwaveMs: 0,
    settleBlend: 0, // 1 = active/settling, glides down smoothly to 0 (idle wave) on pause
    wasPlaying: false,
    pauseTimestampMs: 0,
  });

  const propsRef = useRef({
    getAnalyserNode,
    getVisualizerLevels,
    getCurrentTime,
    beatTimestamps,
    accentColor,
    feelingMood,
    songTypePalette,
    loudnessPercent,
    beatImpact,
    crossfadeDuration,
    visualsEnabled,
    isPlaying,
  });

  useEffect(() => {
    const prev = propsRef.current.isPlaying;
    propsRef.current = {
      getAnalyserNode,
      getVisualizerLevels,
      getCurrentTime,
      beatTimestamps,
      accentColor,
      feelingMood,
      songTypePalette,
      loudnessPercent,
      beatImpact,
      crossfadeDuration,
      visualsEnabled,
      isPlaying,
    };
    if (prev && !isPlaying) {
      // Smooth stop deceleration transition instead of instant snap
      simRef.current.pauseTimestampMs = performance.now();
    }
    simRef.current.wasPlaying = isPlaying;
  }, [
    getAnalyserNode,
    getVisualizerLevels,
    getCurrentTime,
    beatTimestamps,
    accentColor,
    feelingMood,
    songTypePalette,
    loudnessPercent,
    beatImpact,
    crossfadeDuration,
    visualsEnabled,
    isPlaying,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;

    let disposed = false;
    let rafId = 0;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d", {
        alpha: false,
      }) as CanvasRenderingContext2D | null;
    } catch {
      ctx = null;
    }
    if (!ctx) ctx = canvas.getContext("2d");

    const sim = simRef.current;
    const mirrorMap = new Uint8Array(NUM_BARS);
    for (let c = 0; c < NUM_BARS; c++) {
      mirrorMap[c] = Math.min(
        NUM_BARS - 1,
        Math.floor(
          (Math.abs(c - (NUM_BARS - 1) * 0.5) / (NUM_BARS * 0.5)) *
            (NUM_BARS * 0.88)
        )
      );
    }

    let freqData = new Uint8Array(1024);

    const MAX_SHOCKWAVES = 4;
    const shockwaves: ShockwaveRing[] = Array.from(
      { length: MAX_SHOCKWAVES },
      () => ({
        active: false,
        radius: 0,
        maxRadius: 0,
        alpha: 0,
        r: 255,
        g: 107,
        b: 74,
      })
    );

    const MAX_EMBERS = 32;
    const embers: VibeEmber[] = Array.from({ length: MAX_EMBERS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      alpha: 0,
      r: 255,
      g: 107,
      b: 74,
    }));

    const initialPal = propsRef.current.songTypePalette;
    let activeColorKey = initialPal
      ? `${initialPal.primary}|${initialPal.secondary}|${initialPal.accent}`
      : propsRef.current.accentColor || "#FF6B4A";
    let fromLowRgb = parseHexToRgb(
      initialPal?.primary || propsRef.current.accentColor || "#FF6B4A"
    );
    let toLowRgb = fromLowRgb;
    let curLowRgb = fromLowRgb;

    let fromPeakRgb = parseHexToRgb(
      initialPal?.secondary || propsRef.current.accentColor || "#FF8B6F"
    );
    let toPeakRgb = fromPeakRgb;
    let curPeakRgb = fromPeakRgb;

    let fromCapRgb = parseHexToRgb(initialPal?.accent || "#FFD4C7");
    let toCapRgb = fromCapRgb;
    let curCapRgb = fromCapRgb;

    let fadeStartMs = performance.now();
    let fadeDurMs = 420;
    let lastRenderMs = 0;

    let cachedBarGrad: CanvasGradient | null = null;
    let gradCacheKey = "";

    let isVisible =
      typeof document === "undefined"
        ? true
        : document.visibilityState !== "hidden";

    const syncCanvasSize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr =
        window.innerWidth < 768
          ? 1
          : Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(280, Math.round(rect.width * dpr));
      const targetH = Math.max(140, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        cachedBarGrad = null;
      }
    };

    syncCanvasSize();
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => syncCanvasSize())
        : null;
    if (resizeObserver) resizeObserver.observe(canvas);
    window.addEventListener("resize", syncCanvasSize, { passive: true });

    const draw = (nowMs: number) => {
      if (disposed || !isVisible) {
        rafId = 0;
        return;
      }

      const {
        getAnalyserNode: getAnalyser,
        getVisualizerLevels: getLevels,
        getCurrentTime: getTime,
        beatTimestamps: beats,
        accentColor: desiredHexProp,
        feelingMood: mood,
        songTypePalette: activeSongPalette,
        loudnessPercent: loudnessPct,
        beatImpact: impactAmt,
        crossfadeDuration: xfadeSec,
        visualsEnabled: enabled,
        isPlaying: playing,
      } = propsRef.current;

      if (!enabled || !ctx) {
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(draw);

      // Battery-smart throttle: lively while playing, calm low-power breath when idle
      const isNarrow = window.innerWidth < 768;
      const stoppingRecently = !playing && sim.settleBlend > 0.02;
      const minIntervalMs = playing
        ? isNarrow
          ? 28
          : 16
        : stoppingRecently
        ? isNarrow
          ? 30
          : 18
        : isNarrow
        ? 66
        : 40;

      const elapsedMs = nowMs - lastRenderMs;
      if (elapsedMs < minIntervalMs) return;
      const dtScale = Math.min(2.4, Math.max(0.5, elapsedMs / 16.667));
      lastRenderMs = nowMs;

      // Crossfade song bar palette smoothly
      const desiredKey = activeSongPalette
        ? `${activeSongPalette.primary}|${activeSongPalette.secondary}|${activeSongPalette.accent}`
        : desiredHexProp || "#FF6B4A";
      if (desiredKey !== activeColorKey) {
        activeColorKey = desiredKey;
        fromLowRgb = curLowRgb;
        fromPeakRgb = curPeakRgb;
        fromCapRgb = curCapRgb;
        if (activeSongPalette) {
          toLowRgb = parseHexToRgb(activeSongPalette.primary);
          toPeakRgb = parseHexToRgb(activeSongPalette.secondary);
          toCapRgb = parseHexToRgb(activeSongPalette.accent);
        } else {
          const fallback = getFeelingPalette(
            mood,
            desiredHexProp || "#FF6B4A",
            0.35,
            0.4
          );
          toLowRgb = fallback.lowRgb;
          toPeakRgb = fallback.peakRgb;
          toCapRgb = fallback.capRgb;
        }
        fadeStartMs = nowMs;
        fadeDurMs = Math.max(260, (xfadeSec || 0.45) * 1000);
      }

      const fadeT = Math.min(1, Math.max(0, (nowMs - fadeStartMs) / fadeDurMs));
      const eased = fadeT * fadeT * (3 - 2 * fadeT);
      curLowRgb = lerpColor(fromLowRgb, toLowRgb, eased);
      curPeakRgb = lerpColor(fromPeakRgb, toPeakRgb, eased);
      curCapRgb = lerpColor(fromCapRgb, toCapRgb, eased);

      const cw = canvas.width;
      const ch = canvas.height;
      const dpr = cw / Math.max(1, canvas.clientWidth || 640);
      const reserveBottom = 22 * dpr;
      const usableH = Math.max(40 * dpr, ch - reserveBottom);
      const centerY = usableH * 0.52;
      ctx.fillStyle = "#06080c";
      ctx.fillRect(0, 0, cw, ch);

      let bassNorm = 0.08;
      let totalEnergy = 0.1;
      let beatPulse = 0;

      if (playing && getLevels) {
        const lvls = getLevels();
        bassNorm = lvls.bass;
        totalEnergy = lvls.energy;
        beatPulse = lvls.beatPulse;
      }

      const surgeMix = Math.max(0, Math.min(1, bassNorm * 0.55 + totalEnergy * 0.35));
      const palette = {
        lowRgb: curLowRgb,
        peakRgb: lerpColor(curPeakRgb, curCapRgb, surgeMix * 0.4),
        capRgb: lerpColor(curCapRgb, [255, 255, 255], 0.22 + totalEnergy * 0.28),
      };

      // Update stop/idle blend smoothly
      if (playing) {
        sim.settleBlend = Math.min(1, sim.settleBlend + 0.18 * dtScale);
      } else {
        sim.settleBlend *= Math.pow(0.91, dtScale);
        if (sim.settleBlend < 0.005) sim.settleBlend = 0;
      }

      // Beat detection with O(log n) binary search on analyzed beatTimestamps
      const bassRise = Math.max(0, bassNorm - sim.prevBass);
      sim.prevBass = bassNorm * 0.65 + sim.prevBass * 0.35;
      let beatTriggeredThisFrame = false;

      if (playing && (bassRise > 0.035 || beatPulse > 0.3)) {
        sim.transientKick = Math.min(
          1,
          Math.max(
            sim.transientKick,
            0.55 + bassRise * 5.2 + beatPulse * 0.48 + (impactAmt ?? 0.75) * 0.16
          )
        );
        if (nowMs - sim.lastShockwaveMs > 165 && bassRise > 0.048) {
          beatTriggeredThisFrame = true;
        }
      } else {
        sim.transientKick *= Math.pow(playing ? 0.82 : 0.88, dtScale);
      }

      if (playing && getTime && beats.length > 0) {
        const curSec = getTime();
        const foundIdx = findActiveBeatIndex(beats, curSec);
        if (foundIdx !== -1 && foundIdx !== sim.lastBeatIdx) {
          sim.lastBeatIdx = foundIdx;
          sim.transientKick = Math.max(sim.transientKick, 0.88);
          beatTriggeredThisFrame = true;
        }
      } else if (!playing) {
        sim.lastBeatIdx = -1;
      }

      if (playing && beatTriggeredThisFrame && nowMs - sim.lastShockwaveMs > 155) {
        sim.lastShockwaveMs = nowMs;
        for (let i = 0; i < MAX_SHOCKWAVES; i++) {
          if (!shockwaves[i].active) {
            shockwaves[i].active = true;
            shockwaves[i].radius = Math.min(cw, ch) * 0.05;
            shockwaves[i].maxRadius = Math.max(cw, ch) * 0.62;
            shockwaves[i].alpha = 0.4 + Math.min(0.28, sim.transientKick * 0.25);
            shockwaves[i].r = palette.peakRgb[0];
            shockwaves[i].g = palette.peakRgb[1];
            shockwaves[i].b = palette.peakRgb[2];
            break;
          }
        }
      }

      // Compute idle breathing wave target (used when paused and during smooth stop fade)
      const tSec = nowMs * 0.0014;
      const analyser = playing ? getAnalyser() : null;

      if (analyser && playing) {
        const binCount = analyser.frequencyBinCount;
        if (freqData.length !== binCount) freqData = new Uint8Array(binCount);
        analyser.getByteFrequencyData(freqData);

        const sr = analyser.context.sampleRate || 44100;
        const fft = analyser.fftSize || 2048;

        let frameMax = 0.08;
        for (let c = 0; c < NUM_BARS; c++) {
          const col0 = c / NUM_BARS;
          const col1 = (c + 1) / NUM_BARS;
          // Rich treble & vocal tilt so the entire spectrum dances, not just sub-bass
          const freqTilt = 1.0 + Math.pow(col0, 0.78) * 1.15;
          const mag = computeLogSpectrumMagnitude(freqData, col0, col1, sr, fft) * freqTilt;
          sim.rawCols[c] = mag;
          if (mag > frameMax) frameMax = mag;
        }

        // Responsive auto-gain so both verses and big drops feel vivid
        if (frameMax > sim.runningPeak) {
          sim.runningPeak = sim.runningPeak * 0.45 + frameMax * 0.55;
        } else {
          sim.runningPeak = Math.max(0.22, sim.runningPeak * Math.pow(0.98, dtScale));
        }

        const boostBonus = loudnessPct > 100 ? 0.22 : 0;
        const vibeGain = 1.08 + boostBonus + (impactAmt ?? 0.75) * 0.14;
        const invPeak = 1 / Math.max(0.2, sim.runningPeak);

        for (let c = 0; c < NUM_BARS; c++) {
          const norm = sim.rawCols[c] * invPeak;
          const bassZone = c < 34 ? Math.pow(1 - c / 34, 1.05) : 0.22;
          const kickAdd = sim.transientKick * bassZone * 0.46;
          // Small harmonic ripple keeps quiet passages alive with the beat
          const microWave = 0.04 * (0.5 + 0.5 * Math.sin(tSec * 2.4 + c * 0.36));
          const boosted = Math.min(
            1.0,
            Math.pow(Math.max(0, norm), 0.78) * vibeGain + kickAdd + microWave
          );

          if (boosted >= sim.smoothedBars[c]) {
            sim.smoothedBars[c] = sim.smoothedBars[c] * 0.14 + boosted * 0.86;
          } else {
            sim.smoothedBars[c] = sim.smoothedBars[c] * 0.74 + boosted * 0.26;
          }

          // Hardware-style peak-hold physics: catch peak, hold ~320ms, then accelerate downward smoothly
          if (sim.smoothedBars[c] >= sim.peakCaps[c] - 0.002) {
            const jumped = sim.smoothedBars[c] - sim.peakCaps[c];
            sim.peakCaps[c] = sim.smoothedBars[c];
            sim.peakHoldMs[c] = nowMs + (jumped > 0.08 ? 360 : 240);
            sim.peakVel[c] = 0;
            sim.peakFlash[c] = Math.min(1, 0.55 + jumped * 4.5);
          } else if (nowMs >= sim.peakHoldMs[c]) {
            sim.peakVel[c] = Math.min(0.024, sim.peakVel[c] + 0.00058 * dtScale);
            sim.peakCaps[c] = Math.max(
              sim.smoothedBars[c],
              sim.peakCaps[c] - sim.peakVel[c] * dtScale
            );
            if (sim.peakCaps[c] <= sim.smoothedBars[c] + 0.002) {
              sim.peakVel[c] = 0;
            }
          }
          sim.peakFlash[c] *= Math.pow(0.9, dtScale);
        }
      } else {
        // Smooth deceleration from live heights into serene breathing wave!
        const pauseAge = (nowMs - sim.pauseTimestampMs) * 0.001;
        for (let c = 0; c < NUM_BARS; c++) {
          const centerDist = Math.abs(c - NUM_BARS * 0.5) / (NUM_BARS * 0.5);
          const envelope = 0.35 + 0.65 * (1 - centerDist * centerDist * 0.8);
          const idleTarget =
            0.055 +
            0.085 *
              envelope *
              (0.5 +
                0.5 * Math.sin(tSec * 1.25 - centerDist * 3.1) *
                  Math.cos(tSec * 0.55 + c * 0.12));
          // Staggered outer-to-inner damping creates a silky curtain-settle when pausing
          const damp = Math.pow(0.87 + (1 - centerDist) * 0.055, dtScale);
          sim.smoothedBars[c] =
            sim.smoothedBars[c] * damp + idleTarget * (1 - damp);

          if (sim.smoothedBars[c] + 0.012 >= sim.peakCaps[c]) {
            sim.peakCaps[c] = sim.smoothedBars[c] + 0.012;
            sim.peakVel[c] = 0;
          } else {
            const accel = pauseAge < 1.2 ? 0.00048 : 0.00028;
            sim.peakVel[c] = Math.min(0.018, sim.peakVel[c] + accel * dtScale);
            sim.peakCaps[c] = Math.max(
              sim.smoothedBars[c] + 0.012,
              sim.peakCaps[c] - sim.peakVel[c] * dtScale
            );
          }
          sim.peakFlash[c] *= Math.pow(0.88, dtScale);
        }
      }

      // 1. Living Center Horizon Aura (breathes softly when idle, surges on beats when playing)
      const idleGlow = 0.12 + 0.05 * Math.sin(tSec * 1.1);
      const kineticBreath = playing
        ? Math.max(
            0,
            Math.min(1, bassNorm * 0.55 + totalEnergy * 0.3 + sim.transientKick * 0.72)
          )
        : idleGlow + sim.settleBlend * 0.2;
      const outerRadius = cw * (0.24 + kineticBreath * 0.55);
      const glowAlpha = Math.min(0.5, 0.08 + kineticBreath * 0.38);

      const bgGlow = ctx.createRadialGradient(
        cw * 0.5,
        centerY,
        cw * 0.012,
        cw * 0.5,
        centerY,
        outerRadius
      );
      bgGlow.addColorStop(
        0,
        `rgba(${palette.peakRgb[0]}, ${palette.peakRgb[1]}, ${palette.peakRgb[2]}, ${glowAlpha.toFixed(3)})`
      );
      bgGlow.addColorStop(
        0.5,
        `rgba(${palette.lowRgb[0]}, ${palette.lowRgb[1]}, ${palette.lowRgb[2]}, ${(glowAlpha * 0.42).toFixed(3)})`
      );
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, cw, ch);

      // 2. Expanding Kick Shockwave Rings (fade gracefully even after pausing)
      for (let i = 0; i < MAX_SHOCKWAVES; i++) {
        const sw = shockwaves[i];
        if (!sw.active) continue;
        sw.radius += ((sw.maxRadius - sw.radius) * 0.09 + 3.0 * dpr) * dtScale;
        sw.alpha *= Math.pow(0.915, dtScale);
        if (sw.alpha <= 0.014 || sw.radius >= sw.maxRadius) {
          sw.active = false;
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(
          cw * 0.5,
          centerY,
          sw.radius,
          sw.radius * 0.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = `rgba(${sw.r}, ${sw.g}, ${sw.b}, ${sw.alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.3 * dpr, 2.4 * dpr * sw.alpha);
        ctx.stroke();
      }

      const padX = 10 * dpr;
      const drawW = cw - padX * 2;
      const slotW = drawW / NUM_BARS;
      const gap = Math.max(1.6 * dpr, slotW * 0.28);
      const barW = Math.max(2 * dpr, slotW - gap);
      const maxHalfH = usableH * 0.39;

      // Kinetic Embers on high-energy beats
      if (playing && (sim.transientKick > 0.38 || totalEnergy > 0.46)) {
        const barIdx = Math.floor(Math.random() * NUM_BARS);
        const val = sim.smoothedBars[mirrorMap[barIdx]];
        if (val > 0.4) {
          for (let e = 0; e < MAX_EMBERS; e++) {
            if (!embers[e].active) {
              const upper = Math.random() > 0.45;
              const rgb = Math.random() > 0.35 ? palette.capRgb : palette.peakRgb;
              embers[e].active = true;
              embers[e].x = padX + barIdx * slotW + barW * 0.5;
              embers[e].y = upper
                ? centerY - val * maxHalfH
                : centerY + val * maxHalfH;
              embers[e].vx = (Math.random() - 0.5) * 0.9 * dpr;
              embers[e].vy =
                (upper ? -1 : 1) *
                (0.75 + Math.random() * 1.5 + sim.transientKick * 1.2) *
                dpr;
              embers[e].size = (1.2 + Math.random() * 1.7) * dpr;
              embers[e].alpha = 0.65 + Math.random() * 0.3;
              embers[e].r = rgb[0];
              embers[e].g = rgb[1];
              embers[e].b = rgb[2];
              break;
            }
          }
        }
      }

      for (let i = 0; i < MAX_EMBERS; i++) {
        const em = embers[i];
        if (!em.active) continue;
        em.x += em.vx * dtScale;
        em.y += em.vy * dtScale;
        em.alpha *= Math.pow(0.945, dtScale);
        if (em.alpha <= 0.03 || em.y < 0 || em.y > ch) {
          em.active = false;
          continue;
        }
        ctx.fillStyle = `rgba(${em.r}, ${em.g}, ${em.b}, ${em.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Rebuild shared vertical gradients only on resize or color step
      const nextGradKey = `${cw}x${ch}:${palette.lowRgb.join(",")}:${palette.peakRgb.join(",")}:${palette.capRgb.join(",")}`;
      if (!cachedBarGrad || gradCacheKey !== nextGradKey) {
        gradCacheKey = nextGradKey;
        const grad = ctx.createLinearGradient(0, usableH * 0.05, 0, usableH * 0.95);
        grad.addColorStop(
          0,
          `rgba(${palette.capRgb[0]}, ${palette.capRgb[1]}, ${palette.capRgb[2]}, 1)`
        );
        grad.addColorStop(
          0.2,
          `rgba(${palette.peakRgb[0]}, ${palette.peakRgb[1]}, ${palette.peakRgb[2]}, 0.96)`
        );
        grad.addColorStop(
          0.5,
          `rgba(${palette.lowRgb[0]}, ${palette.lowRgb[1]}, ${palette.lowRgb[2]}, 0.78)`
        );
        grad.addColorStop(
          0.78,
          `rgba(${palette.peakRgb[0]}, ${palette.peakRgb[1]}, ${palette.peakRgb[2]}, 0.56)`
        );
        grad.addColorStop(
          1,
          `rgba(${palette.capRgb[0]}, ${palette.capRgb[1]}, ${palette.capRgb[2]}, 0.34)`
        );
        cachedBarGrad = grad;
      }

      // 3b. Subtle studio dB guide hairlines behind the spectrum bars
      ctx.fillStyle = "rgba(148, 163, 184, 0.08)";
      const gridLevels = [0.35, 0.72];
      for (let g = 0; g < gridLevels.length; g++) {
        const dy = gridLevels[g] * maxHalfH;
        ctx.fillRect(padX, Math.round(centerY - dy), drawW, Math.max(1, Math.round(dpr * 0.75)));
        ctx.fillRect(padX, Math.round(centerY + dy), drawW, Math.max(1, Math.round(dpr * 0.75)));
      }

      // 4. Mirror Wave studio bars — crisp bright upper half + softer stereo floor reflection
      const radius = Math.min(barW * 0.45, 4 * dpr);
      const hasRoundRect = typeof ctx.roundRect === "function";

      ctx.fillStyle = cachedBarGrad;
      ctx.beginPath();
      for (let c = 0; c < NUM_BARS; c++) {
        const val = Math.max(0.035, Math.min(1, sim.smoothedBars[mirrorMap[c]]));
        const x = padX + c * slotW + gap * 0.5;
        const barTop = centerY - val * maxHalfH;
        const upH = Math.max(2.5 * dpr, val * maxHalfH);
        const downH = Math.max(2 * dpr, val * maxHalfH * 0.76);
        if (hasRoundRect) {
          ctx.roundRect(x, barTop, barW, upH + downH, radius);
        } else {
          ctx.rect(x, barTop, barW, upH + downH);
        }
      }
      ctx.fill();

      // 4b. Subtle horizontal LED segment cuts across bars for tactile studio hardware look
      ctx.fillStyle = "rgba(6, 8, 12, 0.46)";
      const segStep = Math.max(4 * dpr, 5.2 * dpr);
      const segGap = Math.max(1 * dpr, 1.35 * dpr);
      for (let sy = centerY - maxHalfH; sy <= centerY + maxHalfH * 0.8; sy += segStep) {
        ctx.fillRect(padX, Math.round(sy), drawW, segGap);
      }

      // 5. Studio Peak-Hold Caps with hold delay, quadratic gravity decay, and peak-hit flash
      const capH = Math.max(2 * dpr, 2.5 * dpr);
      const baseCapAlpha = playing ? 0.72 : 0.28 + sim.settleBlend * 0.4;
      const capMinY = 3 * dpr;
      const capMaxY = Math.max(capMinY, usableH - capH);

      for (let c = 0; c < NUM_BARS; c++) {
        const idx = mirrorMap[c];
        const capVal = Math.max(0.055, Math.min(1, sim.peakCaps[idx]));
        const flash = sim.peakFlash[idx];
        const x = padX + c * slotW + gap * 0.5;
        const topY = Math.max(capMinY, centerY - capVal * maxHalfH - capH - 2 * dpr);
        const botY = Math.min(capMaxY, centerY + capVal * maxHalfH * 0.76 + 2 * dpr);
        const alpha = Math.min(1, baseCapAlpha + flash * 0.28);

        // Hot peak halo when a bar freshly hits a peak
        if (flash > 0.22 && playing) {
          ctx.fillStyle = `rgba(${palette.capRgb[0]}, ${palette.capRgb[1]}, ${palette.capRgb[2]}, ${(flash * 0.28).toFixed(3)})`;
          ctx.fillRect(x - dpr * 0.5, Math.max(1, topY - dpr), barW + dpr, capH + 2 * dpr);
        }

        const capRgb =
          flash > 0.15
            ? lerpColor(palette.capRgb, [255, 255, 255], Math.min(0.8, flash * 0.85))
            : palette.capRgb;
        ctx.fillStyle = `rgba(${capRgb[0]}, ${capRgb[1]}, ${capRgb[2]}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x, topY, barW, capH);

        // Subtle mirrored lower peak tick
        ctx.fillStyle = `rgba(${capRgb[0]}, ${capRgb[1]}, ${capRgb[2]}, ${(alpha * 0.45).toFixed(3)})`;
        ctx.fillRect(x, botY, barW, Math.max(1.5 * dpr, capH * 0.75));
      }

      // 6. Smooth Peak-Hold Envelope Ribbon & Symmetrical Crest Line
      ctx.beginPath();
      for (let c = 0; c < NUM_BARS; c++) {
        const capVal = Math.max(0.055, Math.min(1, sim.peakCaps[mirrorMap[c]]));
        const x = padX + c * slotW + gap * 0.5 + barW * 0.5;
        const y = Math.max(capMinY, centerY - capVal * maxHalfH - capH - 2 * dpr);
        if (c === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevCap = Math.max(
            0.055,
            Math.min(1, sim.peakCaps[mirrorMap[c - 1]])
          );
          const prevX = padX + (c - 1) * slotW + gap * 0.5 + barW * 0.5;
          const prevY = Math.max(capMinY, centerY - prevCap * maxHalfH - capH - 2 * dpr);
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.strokeStyle = `rgba(${palette.peakRgb[0]}, ${palette.peakRgb[1]}, ${palette.peakRgb[2]}, ${(playing ? 0.24 : 0.1).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 1.15 * dpr);
      ctx.stroke();

      ctx.beginPath();
      for (let c = 0; c < NUM_BARS; c++) {
        const val = Math.max(0.035, Math.min(1, sim.smoothedBars[mirrorMap[c]]));
        const x = padX + c * slotW + gap * 0.5 + barW * 0.5;
        const y = centerY - val * maxHalfH;
        if (c === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevVal = Math.max(
            0.035,
            Math.min(1, sim.smoothedBars[mirrorMap[c - 1]])
          );
          const prevX = padX + (c - 1) * slotW + gap * 0.5 + barW * 0.5;
          const prevY = centerY - prevVal * maxHalfH;
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      const lineAlpha = playing ? 0.42 + sim.transientKick * 0.3 : 0.18;
      ctx.strokeStyle = `rgba(${palette.capRgb[0]}, ${palette.capRgb[1]}, ${palette.capRgb[2]}, ${lineAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.45 * dpr;
      ctx.stroke();

      // Center horizon hair-line
      ctx.fillStyle = `rgba(${palette.capRgb[0]}, ${palette.capRgb[1]}, ${palette.capRgb[2]}, ${(0.18 + sim.transientKick * 0.28).toFixed(3)})`;
      ctx.fillRect(padX, centerY - 0.5 * dpr, drawW, Math.max(1, dpr));
    };

    const handleVisibility = () => {
      isVisible = document.visibilityState !== "hidden";
      if (isVisible && propsRef.current.visualsEnabled && !rafId) {
        lastRenderMs = 0;
        rafId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    if (propsRef.current.visualsEnabled) {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", syncCanvasSize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [visualsEnabled]);

  const displayColor = songTypePalette?.secondary || accentColor;

  return (
    <div
      data-testid="bars-visualizer"
      data-visuals-enabled={visualsEnabled ? "true" : "false"}
      data-bar-style="mirror-wave"
      data-feeling-mood={feelingMood}
      data-song-type={songTypePalette?.id || "auto"}
      data-bar-color={displayColor}
      style={{
        borderColor: `rgba(var(--vibe-song-rgb), calc(var(--vibe-border-alpha) * 0.9))`,
      }}
      className={`relative w-full pointer-events-none overflow-hidden rounded-xl bg-[#05070B]/80 border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-[border-color] duration-200 ${
        fullscreen
          ? "flex-1 min-h-[200px] sm:min-h-[260px] h-full"
          : "h-[144px] sm:h-[184px] shrink-0"
      }`}
    >
      <canvas
        ref={canvasRef}
        data-testid="frequency-bars-canvas"
        className={`w-full h-full block transition-opacity duration-200 ${
          visualsEnabled ? "opacity-100" : "opacity-0"
        }`}
      />

      {visualsEnabled && (
        <div className="absolute bottom-2 left-3 right-3 z-10 flex items-center justify-between text-[10px] font-mono text-[#8F9CAD]/65 tabular-nums select-none whitespace-nowrap">
          <span>32 Hz</span>
          <span className="hidden sm:inline">64 Hz</span>
          <span>125 Hz</span>
          <span className="hidden sm:inline">250 Hz</span>
          <span>500 Hz</span>
          <span className="hidden sm:inline">1 kHz</span>
          <span>2.2 kHz</span>
          <span className="hidden sm:inline">4.5 kHz</span>
          <span>9.5 kHz</span>
          <span>16 kHz</span>
        </div>
      )}
    </div>
  );
}

const Visualizer = memo(VisualizerComponent);
export default Visualizer;

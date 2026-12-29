import { MixCrossfadeSec, SongAnalysis, Track } from "./types";
import { buildMixExportPlan, ExportSlice } from "./segments";
import { analyzePcmSync } from "./audioAnalyze";

export interface MergeWavProgress {
  phase: "decoding" | "mixing" | "encoding";
  current: number;
  total: number;
  percent: number;
}

export interface MergeWavResult {
  blob: Blob;
  durationSec: number;
  sampleRate: number;
  slicesUsed: number;
  analysis?: SongAnalysis;
}

/**
 * Pure equal-power crossfade concatenation helper (unit-testable without Web Audio).
 * Takes stereo Float32Array pairs per slice and merges them with cos/sin crossfade ramps.
 */
export function mergePcmSlicesWithCrossfade(
  slices: Array<{ left: Float32Array; right: Float32Array }>,
  sampleRate: number,
  crossfadeSec: number
): { left: Float32Array; right: Float32Array; durationSec: number } {
  if (slices.length === 0) {
    return {
      left: new Float32Array(0),
      right: new Float32Array(0),
      durationSec: 0,
    };
  }

  const maxXfadeSamples = Math.max(0, Math.floor(crossfadeSec * sampleRate));
  const overlaps: number[] = new Array(Math.max(0, slices.length - 1)).fill(0);
  let totalSamples = slices[0].left.length;

  for (let i = 1; i < slices.length; i++) {
    const prevLen = slices[i - 1].left.length;
    const curLen = slices[i].left.length;
    const overlap = Math.min(
      maxXfadeSamples,
      Math.floor(prevLen * 0.45),
      Math.floor(curLen * 0.45)
    );
    overlaps[i - 1] = overlap;
    totalSamples += curLen - overlap;
  }

  const outL = new Float32Array(totalSamples);
  const outR = new Float32Array(totalSamples);

  let writePos = 0;
  for (let s = 0; s < slices.length; s++) {
    const cur = slices[s];
    const len = cur.left.length;
    const fadeInLen = s > 0 ? overlaps[s - 1] : 0;
    const fadeOutLen = s < slices.length - 1 ? overlaps[s] : 0;

    if (s > 0 && fadeInLen > 0) {
      writePos -= fadeInLen;
    }

    for (let i = 0; i < len; i++) {
      let gain = 1.0;
      if (fadeInLen > 0 && i < fadeInLen) {
        const t = i / fadeInLen;
        gain = Math.sin(t * Math.PI * 0.5);
      } else if (fadeOutLen > 0 && i >= len - fadeOutLen) {
        const t = (len - 1 - i) / fadeOutLen;
        gain = Math.sin(Math.max(0, t) * Math.PI * 0.5);
      }
      const idx = writePos + i;
      if (idx >= 0 && idx < totalSamples) {
        outL[idx] += cur.left[i] * gain;
        outR[idx] += cur.right[i] * gain;
      }
    }

    writePos += len;
  }

  // Soft ceiling clamp so overlapping peaks never wrap/distort in int16 WAV
  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    const aL = Math.abs(outL[i]);
    const aR = Math.abs(outR[i]);
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }
  if (peak > 0.98) {
    const scale = 0.98 / peak;
    for (let i = 0; i < totalSamples; i++) {
      outL[i] *= scale;
      outR[i] *= scale;
    }
  }

  return {
    left: outL,
    right: outR,
    durationSec: totalSamples / sampleRate,
  };
}

/**
 * Encodes stereo Float32Array PCM into a standard 16-bit signed PCM RIFF/WAVE Blob.
 */
export function encodeStereoWavBlob(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Blob {
  const numFrames = Math.min(left.length, right.length);
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function resampleChannelLinear(
  src: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (fromRate === toRate || src.length === 0) return src;
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.round(src.length / ratio));
  const out = new Float32Array(outLen);
  const lastIdx = src.length - 1;
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.min(lastIdx, Math.floor(pos));
    const i1 = Math.min(lastIdx, i0 + 1);
    const frac = pos - i0;
    out[i] = src[i0] * (1 - frac) + src[i1] * frac;
  }
  return out;
}

function sliceAudioBuffer(
  buffer: AudioBuffer,
  slice: ExportSlice,
  targetRate: number
): { left: Float32Array; right: Float32Array } {
  const sr = buffer.sampleRate;
  const startIdx = Math.max(0, Math.min(buffer.length, Math.floor(slice.start * sr)));
  const endIdx = Math.max(startIdx, Math.min(buffer.length, Math.floor(slice.end * sr)));
  const rawL = buffer.getChannelData(0).subarray(startIdx, endIdx);
  const rawR =
    buffer.numberOfChannels > 1
      ? buffer.getChannelData(1).subarray(startIdx, endIdx)
      : rawL;

  const left = resampleChannelLinear(rawL, sr, targetRate);
  const right = rawR === rawL ? left.slice() : resampleChannelLinear(rawR, sr, targetRate);
  return { left, right };
}

/**
 * Decodes and merges selected tracks/parts into a single downloadable/playable WAV Blob.
 * Enforces memory duration guard and supports AbortSignal cancellation.
 */
export async function exportMixToWav(options: {
  trackIds: string[];
  trackMap: Map<string, Track>;
  respectParts: boolean;
  crossfadeSec: MixCrossfadeSec;
  isMobile?: boolean;
  signal?: AbortSignal;
  onProgress?: (p: MergeWavProgress) => void;
}): Promise<MergeWavResult> {
  const {
    trackIds,
    trackMap,
    respectParts,
    crossfadeSec,
    isMobile = false,
    signal,
    onProgress,
  } = options;

  const targetRate = isMobile ? 22050 : 44100;
  const plan = buildMixExportPlan(
    trackIds,
    trackMap,
    respectParts,
    crossfadeSec,
    isMobile,
    targetRate
  );

  if (plan.slices.length === 0) {
    throw new Error("Add at least one valid song before exporting.");
  }
  if (plan.exceedsLimit) {
    const mins = Math.round(plan.limitSec / 60);
    throw new Error(
      `Mix exceeds the ${mins}-minute single-file memory limit. Trim parts or use Auto-Play Mix instead.`
    );
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio is not available in this browser.");
  }

  const ctx = new AudioCtx();
  const decodedCache = new Map<string, AudioBuffer>();
  const pcmSlices: Array<{ left: Float32Array; right: Float32Array }> = [];

  try {
    for (let i = 0; i < plan.slices.length; i++) {
      if (signal?.aborted) {
        throw new DOMException("Export canceled", "AbortError");
      }
      const slice = plan.slices[i];
      onProgress?.({
        phase: "decoding",
        current: i + 1,
        total: plan.slices.length,
        percent: Math.round(((i + 0.5) / plan.slices.length) * 70),
      });

      let audioBuf = decodedCache.get(slice.trackId);
      if (!audioBuf) {
        const track = trackMap.get(slice.trackId);
        if (!track || !track.blob || track.blob.size === 0) continue;
        const arrBuf = await track.blob.arrayBuffer();
        if (signal?.aborted) {
          throw new DOMException("Export canceled", "AbortError");
        }
        audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
        decodedCache.set(slice.trackId, audioBuf);
      }

      pcmSlices.push(sliceAudioBuffer(audioBuf, slice, targetRate));
    }

    if (signal?.aborted) {
      throw new DOMException("Export canceled", "AbortError");
    }
    if (pcmSlices.length === 0) {
      throw new Error("No decodable audio found in the selected songs.");
    }

    onProgress?.({
      phase: "mixing",
      current: pcmSlices.length,
      total: pcmSlices.length,
      percent: 82,
    });

    const merged = mergePcmSlicesWithCrossfade(
      pcmSlices,
      targetRate,
      crossfadeSec
    );

    // Release decoded buffers promptly
    decodedCache.clear();
    pcmSlices.length = 0;

    if (signal?.aborted) {
      throw new DOMException("Export canceled", "AbortError");
    }

    onProgress?.({
      phase: "encoding",
      current: 1,
      total: 1,
      percent: 94,
    });

    let analysis: SongAnalysis | undefined;
    try {
      analysis = analyzePcmSync({
        left: merged.left,
        right: merged.right,
        sampleRate: targetRate,
        duration: merged.durationSec,
      });
    } catch {
      analysis = undefined;
    }

    const blob = encodeStereoWavBlob(merged.left, merged.right, targetRate);
    return {
      blob,
      durationSec: Number(merged.durationSec.toFixed(2)),
      sampleRate: targetRate,
      slicesUsed: plan.slices.length,
      analysis,
    };
  } finally {
    ctx.close().catch(() => {});
  }
}

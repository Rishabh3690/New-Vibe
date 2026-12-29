import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  analyzePcmSync,
  encodeWavSnippetBase64,
  resampleLanczos3Mono,
} from "./audioAnalyze";
import {
  computeLoudnessBoostGain,
  computePsychoacousticLoudnessPlan,
  computeSafeMakeupGain,
  computeTransparentGainStaging,
  findNearestVibePoint,
  getSpeedVibeMode,
  OUTPUT_PROFILE_INFO,
  SPEED_VIBE_MODES,
} from "./dsp";
import { findActiveBeatIndex } from "../components/Visualizer";
import {
  buildPresetEnhancement,
  computeAutoEnhancementForAnalysis,
  normalizePresetName,
  PRESET_CONFIGS,
  PRESET_LIST,
} from "./presets";
import {
  ALLOWED_AUDIO_EXTENSIONS,
  BOOSTER_LEVELS,
  DEFAULT_ANALYSIS,
  DEFAULT_ENHANCEMENT,
  normalizeAnalysis,
  normalizeEnhancement,
  validateAudioFile,
} from "./errors";
import {
  FEELING_MOOD_ORDER,
  buildZenShuffleDeck,
  computeTotalDurationSec,
  countTracksByMood,
  filterTracksByLibraryCriteria,
  getMoodMeta,
  popNextZenShuffleTrack,
  reorderArrayItems,
  shuffleArrayItems,
  toggleMoodInSelection,
} from "./libraryFilter";
import {
  SONG_TYPE_PALETTES,
  ZEN_THEME_CYCLE_IDS,
  buildEnhancerRecommendation,
  computeBeatPulseIntensity,
  computeVibeAuraMotion,
  detectSongTypeForTrack,
  filterSongTypePalettes,
  getNextCyclePaletteId,
  resolveSongTypePalette,
} from "./songTypePalettes";
import type { FeelingMood, Track } from "./types";
import { useStore } from "../store/useStore";
import {
  buildMixExportPlan,
  buildPresetSegment,
  buildSegmentsFromSections,
  computeMixBpmRange,
  computeTotalActiveDuration,
  findSegmentAction,
  invertActiveSegments,
  mergeActiveSegments,
  normalizeCrossfadeSec,
  normalizeSavedMixes,
  normalizeSegments,
  pruneMixTrackIds,
  resolveMixNextIndex,
  snapSeekToActiveSegment,
  sortMixTracksByBpm,
} from "./segments";
import { encodeStereoWavBlob, mergePcmSlicesWithCrossfade } from "./audioMerge";

function makeTestTrack(
  id: string,
  title: string,
  feelingMood: FeelingMood,
  overrides?: {
    artist?: string;
    bpm?: number;
    energy?: number;
    duration?: number;
    key?: string;
  }
): Track {
  return {
    id,
    name: `${title}.wav`,
    size: 1024,
    type: "audio/wav",
    duration: overrides?.duration ?? 180,
    blob: new Blob([]),
    createdAt: Date.now(),
    metadata: {
      title,
      artist: overrides?.artist,
    },
    analysis: {
      ...DEFAULT_ANALYSIS,
      feelingMood,
      bpm: overrides?.bpm ?? 120,
      energy: overrides?.energy ?? 0.65,
      key: overrides?.key ?? "A Minor",
    },
  };
}

describe("analyzePcmSync — internal loud/quiet, beats, vibeCurve & psychoacoustic metrics", () => {
  it("computes vibeCurve, crestFactorDb, beatPunchScore, spectral ratios & psychoacoustic health", () => {
    const sampleRate = 16000;
    const duration = 20;
    const totalSamples = sampleRate * duration;
    const pcm = new Float32Array(totalSamples);

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const tone = Math.sin(2 * Math.PI * 220 * t);
      const isLoud = (t >= 5 && t < 12) || t >= 16;
      const amp = isLoud ? 0.72 : 0.04;
      pcm[i] = tone * amp;
    }

    const res = analyzePcmSync({
      left: pcm,
      sampleRate,
      duration,
    });

    assert.equal(res.loudnessCurve.length, 20);
    assert.ok(res.vibeCurve.length >= 10, "Expected moment-by-moment vibeCurve");
    assert.ok(res.optimalProfile, "Expected optimal DSP profile");
    assert.ok(res.crestFactorDb >= 0);
    assert.ok(res.beatPunchScore >= 0 && res.beatPunchScore <= 1);
    assert.ok(res.feelingColor.startsWith("#"));
    assert.ok(res.lra > 3, `Expected LRA > 3 dB, got ${res.lra}`);
    assert.ok(
      res.spectralCentroidHz > 100,
      `Expected spectralCentroidHz > 100, got ${res.spectralCentroidHz}`
    );
    assert.ok(res.dynamicHealthScore >= 15 && res.dynamicHealthScore <= 100);
    assert.ok(
      Array.isArray(res.smartTechniquesApplied) &&
        res.smartTechniquesApplied.length >= 2
    );
    assert.equal(res.stereoCorrelation, 0.92);

    const bandSum =
      res.subEnergyRatio +
      res.lowMidEnergyRatio +
      res.highMidEnergyRatio +
      res.highEnergyRatio;
    assert.ok(
      Math.abs(bandSum - 1) < 0.02,
      `Spectral ratios should sum to ~1, got ${bandSum}`
    );
  });

  it("estimates ~120 BPM and transientDensity on a 2 Hz periodic pulse train", () => {
    const sampleRate = 16000;
    const duration = 12;
    const totalSamples = sampleRate * duration;
    const pcm = new Float32Array(totalSamples);

    for (let beatSec = 0; beatSec < duration; beatSec += 0.5) {
      const startSample = Math.floor(beatSec * sampleRate);
      const decayLen = Math.floor(0.08 * sampleRate);
      for (let k = 0; k < decayLen && startSample + k < totalSamples; k++) {
        const env = Math.exp(-k / (0.02 * sampleRate));
        pcm[startSample + k] =
          env * 0.85 * Math.sin((2 * Math.PI * 90 * k) / sampleRate);
      }
    }

    const res = analyzePcmSync({ left: pcm, sampleRate, duration });
    assert.ok(
      Math.abs(res.bpm - 120) <= 4,
      `Expected ~120 BPM, got ${res.bpm}`
    );
    assert.ok(res.beatTimestamps.length >= 15);
    assert.ok(
      res.transientDensity >= 1.2,
      `Expected transientDensity >= 1.2/s, got ${res.transientDensity}`
    );
  });
});

describe("encodeWavSnippetBase64 & Python DSP v3 analyzer", () => {
  it("writes a valid RIFF/WAVE header and analyzes cleanly via Python DSP v3", () => {
    const sampleRate = 16000;
    const duration = 4;
    const samples = new Float32Array(sampleRate * duration);
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate;
      const beat = t % 0.5 < 0.06 ? 0.8 * Math.sin(2 * Math.PI * 65 * t) : 0;
      samples[i] = beat + 0.15 * Math.sin(2 * Math.PI * 440 * t);
    }

    const fakeBuffer = {
      sampleRate,
      numberOfChannels: 1,
      duration,
      getChannelData: () => samples,
    } as unknown as AudioBuffer;

    const b64 = encodeWavSnippetBase64(fakeBuffer, 4);
    const bytes = Buffer.from(b64, "base64");
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
    assert.equal(bytes.toString("ascii", 36, 40), "data");

    const scriptPath = path.resolve(
      process.cwd(),
      "lib/python/analyze_audio.py"
    );
    const py = spawnSync("python3", [scriptPath], {
      input: JSON.stringify({ audioSnippetBase64: b64 }),
      encoding: "utf-8",
      timeout: 8000,
    });
    assert.equal(py.status, 0, `Python stderr: ${py.stderr}`);
    const parsed = JSON.parse(py.stdout);
    assert.equal(parsed.engine, "python-dsp-v4");
    assert.ok(parsed.optimalProfile);
    assert.equal(parsed.optimalProfile.beatImpact, 0.75);
    assert.ok(
      typeof parsed.grooveScore === "number" &&
        parsed.grooveScore >= 0 &&
        parsed.grooveScore <= 1
    );
    assert.ok([0.75, 1, 1.25, 1.5, 2].includes(parsed.recommendedSpeed));
    assert.ok(Array.isArray(parsed.vibeCurve) && parsed.vibeCurve.length > 0);
    assert.ok(parsed.recommendedMode in PRESET_CONFIGS);
    assert.ok(
      typeof parsed.spectralCentroidHz === "number" &&
        parsed.spectralCentroidHz > 50
    );
    assert.ok(
      typeof parsed.dynamicHealthScore === "number" &&
        parsed.dynamicHealthScore >= 15
    );
    assert.ok(
      Array.isArray(parsed.smartTechniquesApplied) &&
        parsed.smartTechniquesApplied.length >= 2
    );
  });
});

describe("Psychoacoustic 4-Level Loudness Plan (100% / 200% / 250% / 400%), Device Profiles & 25 Enhancement Modes", () => {
  it("provides exactly 25 enhancement modes across 5 categories and 5 output device profiles", () => {
    assert.equal(PRESET_LIST.length, 25);
    assert.equal(Object.keys(OUTPUT_PROFILE_INFO).length, 5);
    assert.equal(normalizePresetName("bass"), "deep-bass");
    assert.equal(normalizePresetName("vocal"), "vocal-focus");
    assert.equal(normalizePresetName("unknown-mode"), "auto");

    for (const id of PRESET_LIST) {
      const cfg = PRESET_CONFIGS[id];
      assert.ok(cfg.label.length > 0);
      assert.ok(cfg.subDb >= -4 && cfg.subDb <= 8);
      assert.ok(cfg.bassDb >= -6 && cfg.bassDb <= 8);
      assert.ok(cfg.stereoWidth >= 0.5 && cfg.stereoWidth <= 1.6);
    }
  });

  it("computes distortion-free psychoacoustic 4-level loudness plan (100%, 200%, 250%, 400%) without raw clipping", () => {
    const plan100 = computePsychoacousticLoudnessPlan(
      100,
      DEFAULT_ANALYSIS,
      true
    );
    assert.equal(plan100.safePreLimiterGain, 1.0);
    assert.equal(plan100.fletcherPresenceLiftDb, 0);

    const plan200 = computePsychoacousticLoudnessPlan(
      200,
      { ...DEFAULT_ANALYSIS, mudRatio: 0.34, harshnessRatio: 0.25 },
      true
    );
    const plan250 = computePsychoacousticLoudnessPlan(
      250,
      { ...DEFAULT_ANALYSIS, mudRatio: 0.34, harshnessRatio: 0.25 },
      true
    );
    const plan400 = computePsychoacousticLoudnessPlan(
      400,
      { ...DEFAULT_ANALYSIS, mudRatio: 0.34, harshnessRatio: 0.25 },
      true
    );
    assert.ok(
      plan200.safePreLimiterGain > 1.35 &&
        plan200.safePreLimiterGain < plan250.safePreLimiterGain
    );
    assert.ok(
      plan250.safePreLimiterGain < plan400.safePreLimiterGain &&
        plan400.safePreLimiterGain <= 2.5
    );
    assert.ok(plan400.upwardDensityDb > plan200.upwardDensityDb);
    assert.ok(plan400.fletcherPresenceLiftDb > plan200.fletcherPresenceLiftDb);
    assert.ok(plan400.deMudCutDb < plan200.deMudCutDb);
    assert.ok(plan400.deHarshCutDb < plan200.deHarshCutDb);

    assert.equal(computeLoudnessBoostGain(100, true, false), 1.0);
    assert.equal(computeLoudnessBoostGain(200, true, false), 2.0);
    assert.equal(computeLoudnessBoostGain(250, true, false), 2.5);
    assert.equal(computeLoudnessBoostGain(400, true, false), 4.0);
    assert.equal(computeLoudnessBoostGain(400, false, false), 1.0);
    assert.equal(computeLoudnessBoostGain(400, true, true), 1.0);
  });

  it("clamps normalization gain cleanly into safe distortion-free [0.55, 1.85] range", () => {
    assert.equal(
      computeSafeMakeupGain(
        { ...DEFAULT_ANALYSIS, lufs: -14, truePeak: -1 },
        true
      ),
      1
    );
    assert.ok(
      computeSafeMakeupGain(
        { ...DEFAULT_ANALYSIS, lufs: -30, truePeak: -12 },
        true
      ) <= 1.85
    );
    assert.ok(
      computeSafeMakeupGain(
        { ...DEFAULT_ANALYSIS, lufs: -30, truePeak: -12 },
        true
      ) > 1.5
    );
    assert.equal(
      computeSafeMakeupGain(
        { ...DEFAULT_ANALYSIS, lufs: -4, truePeak: -0.2 },
        true
      ),
      0.5623413251903491
    );
    assert.equal(
      computeSafeMakeupGain(
        { ...DEFAULT_ANALYSIS, lufs: -30, truePeak: -12 },
        false
      ),
      1
    );
  });

  it("adapts Auto Master based on track analysis and applies named preset", () => {
    const bassThinAnalysis = analyzePcmSync({
      left: new Float32Array(16000 * 4).map(
        (_, i) => Math.sin((2 * Math.PI * 5000 * i) / 16000) * 0.3
      ),
      sampleRate: 16000,
      duration: 4,
    });
    const autoCfg = computeAutoEnhancementForAnalysis(bassThinAnalysis);
    assert.ok(autoCfg.bassDb > 1.0);

    const bassPreset = buildPresetEnhancement(
      "deep-bass",
      DEFAULT_ENHANCEMENT,
      bassThinAnalysis
    );
    assert.equal(bassPreset.preset, "deep-bass");
    assert.equal(bassPreset.subDb, 4.8);
  });

  it("computes clean, transparent gain-staging pre-trim and booster ceiling without internal overload", () => {
    const bypassStage = computeTransparentGainStaging({
      subDb: 6,
      beatImpactDb: 3,
      bassDb: 6,
      warmthDb: 2,
      clarityDb: 4,
      airDb: 4,
      upwardDetailDb: 1.5,
      safePreLimiterGain: 2.0,
      isEnhanced: false,
    });
    assert.equal(bypassStage.preTrimLinear, 1.0);
    assert.equal(bypassStage.totalBoosterLinear, 1.0);

    const activeStage = computeTransparentGainStaging({
      subDb: 5.5,
      beatImpactDb: 2.8,
      bassDb: 5.0,
      warmthDb: 1.0,
      clarityDb: 3.0,
      airDb: 2.5,
      upwardDetailDb: 1.2,
      safePreLimiterGain: 1.65,
      isEnhanced: true,
    });
    assert.ok(activeStage.preTrimDb <= -1.5 && activeStage.preTrimDb >= -4.8);
    assert.ok(
      activeStage.preTrimLinear < 0.85 && activeStage.preTrimLinear > 0.5
    );
    assert.ok(
      activeStage.totalBoosterLinear > 1.65 &&
        activeStage.totalBoosterLinear <= 2.35
    );
  });

  it("resamples via Lanczos-3 windowed-sinc anti-aliasing filter without clipping or DC drift", () => {
    const sr = 44100;
    const len = 4096;
    const left = new Float32Array(len);
    const right = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      left[i] = 0.6 * Math.sin((2 * Math.PI * 440 * i) / sr);
      right[i] = 0.6 * Math.sin((2 * Math.PI * 440 * i) / sr);
    }
    const sample = resampleLanczos3Mono(left, right, 512.37, 11025 / 44100);
    assert.ok(Number.isFinite(sample) && Math.abs(sample) <= 0.65);
  });
});

describe("Library Mood Filter System & Playlist Pure Utilities", () => {
  const sampleTracks: Track[] = [
    makeTestTrack("t1", "Subwoofer Drive", "bass-heavy", {
      artist: "Night Pulse",
      bpm: 142,
      energy: 0.91,
      duration: 210,
      key: "F Minor",
    }),
    makeTestTrack("t2", "Velvet Horizon", "warm-chill", {
      artist: "Solaris",
      bpm: 88,
      energy: 0.35,
      duration: 195,
      key: "C Major",
    }),
    makeTestTrack("t3", "Neon Voltage", "electric", {
      artist: "Circuitry",
      bpm: 132,
      energy: 0.84,
      duration: 175,
      key: "D Minor",
    }),
    makeTestTrack("t4", "Golden Sky", "euphoric", {
      artist: "Aurora",
      bpm: 126,
      energy: 0.78,
      duration: 225,
      key: "G Major",
    }),
    makeTestTrack("t5", "Deep Thunder", "bass-heavy", {
      artist: "Night Pulse",
      bpm: 150,
      energy: 0.94,
      duration: 200,
      key: "E Minor",
    }),
  ];

  it("toggles moods cleanly and counts all 6 feelingMood buckets accurately", () => {
    assert.equal(FEELING_MOOD_ORDER.length, 6);
    assert.equal(getMoodMeta("bass-heavy").label, "Bass-Heavy");
    assert.equal(getMoodMeta(undefined).id, "euphoric");

    let selected: FeelingMood[] = [];
    selected = toggleMoodInSelection(selected, "bass-heavy");
    assert.deepEqual(selected, ["bass-heavy"]);
    selected = toggleMoodInSelection(selected, "warm-chill");
    assert.deepEqual(selected, ["bass-heavy", "warm-chill"]);
    selected = toggleMoodInSelection(selected, "bass-heavy");
    assert.deepEqual(selected, ["warm-chill"]);

    const counts = countTracksByMood(sampleTracks);
    assert.equal(counts["bass-heavy"], 2);
    assert.equal(counts["warm-chill"], 1);
    assert.equal(counts.electric, 1);
    assert.equal(counts.euphoric, 1);
    assert.equal(counts.cinematic, 0);
    assert.equal(counts["bright-pop"], 0);
  });

  it("filters by single/multi mood, combines with search query, and sorts by BPM, energy, and title", () => {
    const bassOnly = filterTracksByLibraryCriteria(sampleTracks, {
      selectedMoods: ["bass-heavy"],
    });
    assert.deepEqual(
      bassOnly.map((t) => t.id),
      ["t1", "t5"]
    );

    const bassAndChill = filterTracksByLibraryCriteria(sampleTracks, {
      selectedMoods: ["bass-heavy", "warm-chill"],
      sortBy: "bpm",
    });
    assert.deepEqual(
      bassAndChill.map((t) => t.id),
      ["t5", "t1", "t2"]
    );

    const searchAndMood = filterTracksByLibraryCriteria(sampleTracks, {
      selectedMoods: ["bass-heavy"],
      searchQuery: "thunder",
    });
    assert.deepEqual(
      searchAndMood.map((t) => t.id),
      ["t5"]
    );

    const searchByMoodLabel = filterTracksByLibraryCriteria(sampleTracks, {
      searchQuery: "warm chill",
    });
    assert.deepEqual(
      searchByMoodLabel.map((t) => t.id),
      ["t2"]
    );

    const sortedByTitle = filterTracksByLibraryCriteria(sampleTracks, {
      sortBy: "title",
    });
    assert.equal(sortedByTitle[0].id, "t5"); // Deep Thunder
    assert.equal(sortedByTitle[sortedByTitle.length - 1].id, "t2"); // Velvet Horizon

    const sortedByEnergy = filterTracksByLibraryCriteria(sampleTracks, {
      sortBy: "energy",
    });
    assert.equal(sortedByEnergy[0].id, "t5");
    assert.equal(sortedByEnergy[sortedByEnergy.length - 1].id, "t2");
  });

  it("reorders, shuffles deterministically, and sums total playlist duration", () => {
    assert.deepEqual(reorderArrayItems(["a", "b", "c", "d"], 0, 2), [
      "b",
      "c",
      "a",
      "d",
    ]);
    assert.deepEqual(reorderArrayItems(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
    assert.deepEqual(reorderArrayItems(["a", "b"], -1, 1), ["a", "b"]);

    const shuffled = shuffleArrayItems([1, 2, 3, 4], () => 0);
    assert.equal(shuffled.length, 4);
    assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4]);

    assert.equal(computeTotalDurationSec(sampleTracks), 1005);
  });
});

describe("108+ Song Type Color Palettes, Beat-Reactive Glow Pulse & Enhancer Recommendations", () => {
  it("provides 100+ unique valid song-type palettes with red Phonk and blue/light-blue Chill themes", () => {
    assert.ok(
      SONG_TYPE_PALETTES.length >= 100,
      `Expected >= 100 song-type palettes, got ${SONG_TYPE_PALETTES.length}`
    );

    const ids = new Set<string>();
    const hexRe = /^#[0-9A-Fa-f]{6}$/;
    for (const p of SONG_TYPE_PALETTES) {
      assert.ok(!ids.has(p.id), `Duplicate palette id: ${p.id}`);
      ids.add(p.id);
      assert.match(p.primary, hexRe);
      assert.match(p.secondary, hexRe);
      assert.match(p.accent, hexRe);
      assert.match(p.glow, hexRe);
      assert.ok(
        p.recommendedPreset in PRESET_CONFIGS,
        `Invalid recommendedPreset ${p.recommendedPreset} on ${p.id}`
      );
    }

    const phonk = detectSongTypeForTrack(DEFAULT_ANALYSIS, {
      title: "Midnight Drift Phonk",
    });
    assert.equal(phonk.category, "phonk");
    // Verify red dominance in Phonk secondary/glow hex
    const phonkR = parseInt(phonk.secondary.slice(1, 3), 16);
    const phonkG = parseInt(phonk.secondary.slice(3, 5), 16);
    assert.ok(phonkR > 200 && phonkR > phonkG * 2, `Expected red Phonk color, got ${phonk.secondary}`);

    const chill = detectSongTypeForTrack(DEFAULT_ANALYSIS, {
      title: "Ocean Chill Vibes",
    });
    assert.equal(chill.category, "chill");
    const chillR = parseInt(chill.secondary.slice(1, 3), 16);
    const chillB = parseInt(chill.secondary.slice(5, 7), 16);
    assert.ok(chillB > 200 && chillB > chillR * 2, `Expected blue/light-blue Chill color, got ${chill.secondary}`);

    const customResolved = resolveSongTypePalette("light-blue-chill", DEFAULT_ANALYSIS, {
      title: "Midnight Drift Phonk",
    });
    assert.equal(customResolved.isCustom, true);
    assert.equal(customResolved.palette.id, "light-blue-chill");
  });

  it("filters 108+ song types by search query and category cleanly", () => {
    const phonkMatches = filterSongTypePalettes("phonk", "all");
    assert.ok(phonkMatches.length >= 8);
    const chillMatches = filterSongTypePalettes("light blue", "chill");
    assert.ok(chillMatches.some((p) => p.id === "light-blue-chill"));
    const allCount = filterSongTypePalettes("", "all").length;
    assert.equal(allCount, SONG_TYPE_PALETTES.length);
  });

  it("computes beat-reactive glow pulse intensity from beatTimestamps with smooth decay and pause zeroing", () => {
    const beats = [0.5, 1.0, 1.5, 2.0];
    // Paused -> always 0
    assert.equal(computeBeatPulseIntensity(1.0, beats, false, 120), 0);
    // Exactly on a beat -> peak 1.0
    const onBeat = computeBeatPulseIntensity(1.0, beats, true, 120);
    assert.ok(onBeat >= 0.99, `Expected peak ~1 on beat, got ${onBeat}`);
    // 100ms after beat -> decaying smoothly
    const midDecay = computeBeatPulseIntensity(1.1, beats, true, 120);
    assert.ok(midDecay > 0.45 && midDecay < 0.7, `Expected mid decay, got ${midDecay}`);
    // 450ms after beat -> nearly faded before next beat
    const lateDecay = computeBeatPulseIntensity(1.45, beats, true, 120);
    assert.ok(lateDecay < 0.15, `Expected late decay < 0.15, got ${lateDecay}`);
    // BPM fallback when beatTimestamps is empty
    const bpmFallback = computeBeatPulseIntensity(1.0, [], true, 120);
    assert.ok(bpmFallback > 0.95);
  });

  it("builds track-tailored enhancer recommendations synced with custom song type", () => {
    const phonkPalette = detectSongTypeForTrack(DEFAULT_ANALYSIS, {
      title: "Drift Phonk",
    });
    const rec = buildEnhancerRecommendation(
      { ...DEFAULT_ANALYSIS, bpm: 145, subEnergyRatio: 0.18 },
      phonkPalette,
      true
    );
    assert.equal(rec.presetId, phonkPalette.recommendedPreset);
    assert.ok(rec.presetLabel.length > 0);
    assert.ok(rec.reason.includes("Drift Phonk"));
    assert.equal(rec.highlights.length, 3);
  });
});

describe("Zen Mode Real Shuffle Deck (Fisher-Yates without immediate repeats)", () => {
  it("builds a shuffled deck excluding currentTrackId from position 0 and cycles through all tracks before repeating", () => {
    const pool = ["t1", "t2", "t3", "t4", "t5"];
    const deck = buildZenShuffleDeck(pool, "t1", () => 0.42);

    assert.equal(deck.length, 5);
    assert.notEqual(deck[0], "t1", "First shuffled track must differ from currently playing track");
    assert.equal(deck[deck.length - 1], "t1", "Current track should be placed at the end of the cycle");
    assert.deepEqual([...deck].sort(), [...pool].sort());

    // Step through an entire cycle + 1 refill step verifying no back-to-back repeats
    let current = "t1";
    let remaining = deck;
    const playedCycle: string[] = [];
    for (let step = 0; step < 5; step++) {
      const res = popNextZenShuffleTrack(remaining, pool, current, () => 0.3);
      assert.ok(res.nextTrackId);
      assert.notEqual(res.nextTrackId, current, "Zen shuffle must never repeat the same song back-to-back");
      playedCycle.push(res.nextTrackId);
      current = res.nextTrackId;
      remaining = res.remainingDeck;
    }
    assert.deepEqual([...playedCycle].sort(), [...pool].sort());

    // Refill after cycle completes
    const refilled = popNextZenShuffleTrack(remaining, pool, current, () => 0.7);
    assert.ok(refilled.nextTrackId);
    assert.notEqual(refilled.nextTrackId, current);
  });

  it("handles stale/deleted track IDs and single-track pools gracefully", () => {
    const res = popNextZenShuffleTrack(["deleted-id", "t2"], ["t1", "t2"], "t1", () => 0.5);
    assert.equal(res.nextTrackId, "t2");

    const single = popNextZenShuffleTrack([], ["only-track"], "only-track");
    assert.equal(single.nextTrackId, "only-track");
  });
});

describe("Zen Theme Cycle & Beat-Reactive Aura Expand/Shrink Physics", () => {
  it("cycles smoothly through curated Zen palettes without repeating and wraps cleanly", () => {
    assert.ok(ZEN_THEME_CYCLE_IDS.length >= 12);
    const seen = new Set<string>();
    let current = ZEN_THEME_CYCLE_IDS[0];
    for (let i = 0; i < ZEN_THEME_CYCLE_IDS.length; i++) {
      const next = getNextCyclePaletteId(current);
      assert.notEqual(next, current, "Theme cycle must always advance to a distinct palette");
      seen.add(next);
      current = next;
    }
    assert.equal(seen.size, ZEN_THEME_CYCLE_IDS.length);
    assert.equal(current, ZEN_THEME_CYCLE_IDS[0], "Full cycle should wrap cleanly back to start");
    assert.equal(getNextCyclePaletteId("non-existent-id"), ZEN_THEME_CYCLE_IDS[0]);
  });

  it("shrinks ambient aura on quiet low energy and expands vividly on beat peaks", () => {
    const paused = computeVibeAuraMotion(0.9, 1.0, false);
    const quiet = computeVibeAuraMotion(0.04, 0.0, true);
    const beatPeak = computeVibeAuraMotion(0.85, 1.0, true);

    assert.ok(quiet.scale < 0.72, `Expected quiet audio to shrink aura (<0.72), got ${quiet.scale}`);
    assert.ok(quiet.opacity < 0.14, `Expected quiet opacity <0.14, got ${quiet.opacity}`);
    assert.ok(beatPeak.scale > 1.35, `Expected beat peak to expand aura (>1.35), got ${beatPeak.scale}`);
    assert.ok(beatPeak.opacity > 0.42, `Expected beat peak opacity >0.42, got ${beatPeak.opacity}`);
    assert.ok(beatPeak.borderAlpha > quiet.borderAlpha * 3, "Border alpha should pulse strongly on beats");
    assert.ok(paused.scale > quiet.scale && paused.scale < 1.0, "Paused state should sit in calm resting equilibrium");
  });

  it("omits BPM strings from enhancer recommendations", () => {
    const palette = detectSongTypeForTrack(DEFAULT_ANALYSIS, { title: "Ocean Chill" });
    const rec = buildEnhancerRecommendation({ ...DEFAULT_ANALYSIS, bpm: 138 }, palette, false);
    assert.equal(rec.sourceLabel.includes("BPM"), false);
    assert.equal(rec.reason.includes("BPM"), false);
  });
});

describe("Two-tier booster, permanent DSP flags, expanded audio formats & analysis songTypeId", () => {
  it("restricts BOOSTER_LEVELS to [100, 400] and normalizes legacy 200/250 to 400 while locking 4 DSP toggles on and A/B bypass off", () => {
    assert.deepEqual(BOOSTER_LEVELS, [100, 400]);

    const normalized = normalizeEnhancement({
      loudnessPercent: 250,
      abBypassOriginal: true,
      smartVibeAdapt: false,
      monoBassBelow120Hz: false,
      psychoacousticContour: false,
      upwardMicrolift: false,
    });
    assert.equal(normalized.loudnessPercent, 400);
    assert.equal(normalized.abBypassOriginal, false);
    assert.equal(normalized.smartVibeAdapt, true);
    assert.equal(normalized.monoBassBelow120Hz, true);
    assert.equal(normalized.psychoacousticContour, true);
    assert.equal(normalized.upwardMicrolift, true);

    assert.equal(normalizeEnhancement({ loudnessPercent: 200 }).loudnessPercent, 400);
    assert.equal(normalizeEnhancement({ loudnessPercent: 100 }).loudnessPercent, 100);
  });

  it("accepts expanded audio formats (opus, aiff, wma, alac, dsf, m4b)", () => {
    for (const ext of ["mp3", "wav", "flac", "ogg", "m4a", "opus", "aiff", "wma", "alac", "dsf", "m4b"]) {
      assert.ok(ALLOWED_AUDIO_EXTENSIONS.has(ext), `Missing extension: ${ext}`);
      const res = validateAudioFile({ name: `track.${ext}`, type: "", size: 1024 } as File);
      assert.equal(res.valid, true, `Expected ${ext} to validate`);
    }
    const bad = validateAudioFile({ name: "doc.pdf", type: "application/pdf", size: 1024 } as File);
    assert.equal(bad.valid, false);
  });

  it("preserves songTypeId on normalizeAnalysis when present and clears blank values", () => {
    const withType = normalizeAnalysis({ songTypeId: "light-blue-chill" });
    assert.equal(withType.songTypeId, "light-blue-chill");

    const blank = normalizeAnalysis({ songTypeId: "   " });
    assert.equal(blank.songTypeId, null);
  });
});

describe("Shuffle toggle behavior (does not skip immediately)", () => {
  it("toggles shuffle on without changing currentTrackId, then advances to a random track on Next", () => {
    const t1 = makeTestTrack("s1", "Track One", "bass-heavy");
    const t2 = makeTestTrack("s2", "Track Two", "warm-chill");
    const t3 = makeTestTrack("s3", "Track Three", "electric");

    useStore.setState({
      tracks: [t1, t2, t3],
      playlists: [],
      activePlaylistId: null,
      upNextQueue: [],
      currentTrackId: "s1",
      zenShuffleEnabled: false,
      zenShuffleDeck: [],
    });

    // Clicking Shuffle turns it ON without switching away from s1
    useStore.getState().toggleZenShuffle();
    let state = useStore.getState();
    assert.equal(state.zenShuffleEnabled, true);
    assert.equal(state.currentTrackId, "s1");
    assert.equal(state.zenShuffleDeck.length, 3);
    assert.notEqual(state.zenShuffleDeck[0], "s1");

    // Clicking Next advances to the shuffled deck track
    const next = useStore.getState().advanceToNextTrack();
    assert.ok(next);
    assert.notEqual(next.id, "s1");

    // Clicking Shuffle again turns it OFF without changing currentTrackId
    useStore.getState().toggleZenShuffle();
    state = useStore.getState();
    assert.equal(state.zenShuffleEnabled, false);
    assert.deepEqual(state.zenShuffleDeck, []);
    assert.equal(state.currentTrackId, "s1");
  });
});

describe("O(log n) helpers, named Vibe speed modes, locked 75% beatImpact & store guards", () => {
  it("finds active beat index and nearest vibeCurve point in O(log n)", () => {
    const beats = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
    assert.equal(findActiveBeatIndex(beats, 1.02), 1);
    assert.equal(findActiveBeatIndex(beats, 1.25), -1);
    assert.equal(findActiveBeatIndex(beats, Number.NaN), -1);
    assert.equal(findActiveBeatIndex([], 1.0), -1);

    const curve = [
      { t: 0, energy: 0.2, bassLiftDb: 0, clarityLiftDb: 0, widthBoost: 0 },
      { t: 4, energy: 0.6, bassLiftDb: 1, clarityLiftDb: 0.5, widthBoost: 0.05 },
      { t: 8, energy: 0.9, bassLiftDb: 2, clarityLiftDb: 1, widthBoost: 0.1 },
    ];
    assert.equal(findNearestVibePoint(curve, -2)?.t, 0);
    assert.equal(findNearestVibePoint(curve, 3.8)?.t, 4);
    assert.equal(findNearestVibePoint(curve, 6.5)?.t, 8);
    assert.equal(findNearestVibePoint(curve, 20)?.t, 8);
    assert.equal(findNearestVibePoint([], 2), null);
  });

  it("maps all 5 playback speeds to named Vibe speed modes and locks beatImpact to 0.75", () => {
    assert.equal(SPEED_VIBE_MODES.length, 5);
    assert.equal(getSpeedVibeMode(0.75).label, "Lofi");
    assert.equal(getSpeedVibeMode(0.75).preservesPitch, false);
    assert.equal(getSpeedVibeMode(1).label, "Original");
    assert.equal(getSpeedVibeMode(1.25).label, "Drive");
    assert.equal(getSpeedVibeMode(1.5).label, "Rush");
    assert.equal(getSpeedVibeMode(2).label, "Nightcore");
    assert.equal(getSpeedVibeMode(2).preservesPitch, false);
    assert.equal(getSpeedVibeMode(99).label, "Original");

    assert.equal(DEFAULT_ENHANCEMENT.beatImpact, 0.75);
    assert.equal(normalizeEnhancement({ beatImpact: 0.1 }).beatImpact, 0.75);
    assert.equal(normalizeEnhancement({ beatImpact: 1.0 }).beatImpact, 0.75);
  });

  it("guards non-finite time/duration and invalid playback speed values in store", () => {
    useStore.getState().setCurrentTime(Number.NaN);
    assert.equal(useStore.getState().currentTime, 0);
    useStore.getState().setDuration(-5);
    assert.equal(useStore.getState().duration, 0);
    useStore.getState().setPlaybackSpeed(0.75);
    assert.equal(useStore.getState().playbackSpeed, 0.75);
    useStore.getState().setPlaybackSpeed(3 as 1);
    assert.equal(useStore.getState().playbackSpeed, 1);
  });
});

describe("Song Part Selector (normalization, merging, O(log n) skip & seek snapping)", () => {
  it("normalizes invalid/NaN/zero-length/out-of-bounds segments and merges overlapping active ranges", () => {
    const raw = [
      { id: "bad1", label: "NaN", start: Number.NaN, end: 10, enabled: true },
      { id: "bad2", label: "Zero", start: 5, end: 5.1, enabled: true },
      { id: "bad3", label: "Rev", start: 20, end: 10, enabled: true },
      { id: "s2", label: "Hook", start: 40, end: 65, enabled: true },
      { id: "s1", label: "Intro", start: -5, end: 12, enabled: true },
      { id: "s1b", label: "Overlap", start: 10, end: 22, enabled: true },
      { id: "off", label: "Muted", start: 25, end: 35, enabled: false },
      { id: "s3", label: "Outro", start: 90, end: 250, enabled: true },
    ];

    const norm = normalizeSegments(raw, 100);
    assert.equal(norm.length, 5);
    assert.equal(norm[0].start, 0);
    assert.equal(norm[norm.length - 1].end, 100);

    const merged = mergeActiveSegments(raw, 100);
    assert.deepEqual(merged, [
      { start: 0, end: 22 },
      { start: 40, end: 65 },
      { start: 90, end: 100 },
    ]);
    assert.equal(computeTotalActiveDuration(merged, 100), 57);
    assert.deepEqual(mergeActiveSegments([], 100), []);
  });

  it("performs O(log n) active-segment lookup for play, skip, and end actions plus seek snapping", () => {
    const segs = [
      { start: 10, end: 25 },
      { start: 40, end: 55 },
      { start: 70, end: 85 },
    ];

    // Before first segment -> skip to 10
    assert.deepEqual(findSegmentAction(segs, 3, 100), {
      action: "skip",
      targetTime: 10,
      activeIndex: 0,
    });
    // Inside second segment -> play
    assert.deepEqual(findSegmentAction(segs, 47, 100), {
      action: "play",
      targetTime: 47,
      activeIndex: 1,
    });
    // In gap between 2nd and 3rd -> skip to 70
    assert.deepEqual(findSegmentAction(segs, 60, 100), {
      action: "skip",
      targetTime: 70,
      activeIndex: 2,
    });
    // At/past last segment end -> end
    assert.equal(findSegmentAction(segs, 84.95, 100).action, "end");
    assert.equal(findSegmentAction(segs, 95, 100).action, "end");
    // Empty active list -> always play full song
    assert.equal(findSegmentAction([], 12, 100).action, "play");

    // Seek snapping
    assert.equal(snapSeekToActiveSegment(segs, 2, 100), 10);
    assert.equal(snapSeekToActiveSegment(segs, 48, 100), 48);
    assert.equal(snapSeekToActiveSegment(segs, 60, 100), 70);
    const tailSnap = snapSeekToActiveSegment(segs, 99, 100);
    assert.ok(tailSnap >= 70 && tailSnap < 85);

    // Preset builder stays inside [0, duration]
    const track = makeTestTrack("p1", "Demo", "electric", { duration: 120 });
    const drop = buildPresetSegment(track, "drop", 120);
    assert.ok(drop && drop.start >= 0 && drop.end <= 120 && drop.end > drop.start);
  });
});

describe("Merge Songs (saved mix ordering, deleted-track pruning, memory guard & equal-power crossfade)", () => {
  it("normalizes mixes, prunes deleted tracks, guards export limits, and steps mix order cleanly", () => {
    const t1 = makeTestTrack("m1", "Alpha", "bass-heavy", { duration: 100 });
    t1.customParts = {
      enabled: true,
      segments: [{ id: "a1", label: "Hook", start: 20, end: 50, enabled: true }],
    };
    const t2 = makeTestTrack("m2", "Beta", "warm-chill", { duration: 90 });

    const normalized = normalizeSavedMixes([
      {
        id: "mix1",
        name: "Roadtrip",
        trackIds: ["m1", "deleted", "m2"],
        crossfadeSec: 2,
        respectParts: true,
      },
      {
        id: "mixBad",
        name: "Invalid Xfade",
        trackIds: ["m1"],
        crossfadeSec: 99,
      },
    ]);
    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].crossfadeSec, 2);
    assert.equal(normalized[1].crossfadeSec, 0);

    const validIds = new Set(["m1", "m2"]);
    assert.deepEqual(pruneMixTrackIds(normalized[0].trackIds, validIds), ["m1", "m2"]);

    assert.equal(resolveMixNextIndex(0, 2, false), 1);
    assert.equal(resolveMixNextIndex(1, 2, false), -1);
    assert.equal(resolveMixNextIndex(1, 2, true), 0);

    const map = new Map([
      ["m1", t1],
      ["m2", t2],
    ]);
    const planParts = buildMixExportPlan(["m1", "m2"], map, true, 2, false, 44100);
    // 30s (m1 cut) + 90s (m2 full) - 2s crossfade = 118s
    assert.equal(planParts.rawTotalSec, 120);
    assert.equal(planParts.outputTotalSec, 118);
    assert.equal(planParts.exceedsLimit, false);

    // Memory guard trips when exceeding 240s on mobile
    const longPlan = buildMixExportPlan(
      ["m2", "m2", "m2"],
      map,
      false,
      0,
      true,
      22050
    );
    assert.equal(longPlan.exceedsLimit, true);

    // Store playMix/advance/removeTrack prunes deleted tracks automatically
    useStore.setState({
      tracks: [t1, t2],
      savedMixes: [{ ...normalized[0], trackIds: ["m1", "m2"] }],
      activeMixSession: null,
      upNextQueue: [],
      currentTrackId: null,
    });
    useStore.getState().playMix("mix1");
    assert.equal(useStore.getState().currentTrackId, "m1");
    const nextInMix = useStore.getState().advanceToNextTrack();
    assert.equal(nextInMix?.id, "m2");
  });

  it("concatenates stereo PCM slices with equal-power crossfade and writes a valid WAV header", () => {
    const sr = 8000;
    const s1 = new Float32Array(sr * 2).fill(0.5);
    const s2 = new Float32Array(sr * 2).fill(0.5);
    const merged = mergePcmSlicesWithCrossfade(
      [
        { left: s1, right: s1 },
        { left: s2, right: s2 },
      ],
      sr,
      0.5
    );
    // 2s + 2s - 0.5s crossfade = 3.5s
    assert.ok(Math.abs(merged.durationSec - 3.5) < 0.01);
    const wav = encodeStereoWavBlob(merged.left, merged.right, sr);
    assert.equal(wav.type, "audio/wav");
    assert.equal(wav.size, 44 + merged.left.length * 4);
  });

  it("supports 1s/6s crossfades, invertActiveSegments, auto-section import, BPM sort/range, and openMixTab/updateMix", () => {
    assert.equal(normalizeCrossfadeSec(0), 0);
    assert.equal(normalizeCrossfadeSec(1), 1);
    assert.equal(normalizeCrossfadeSec(2), 2);
    assert.equal(normalizeCrossfadeSec(4), 4);
    assert.equal(normalizeCrossfadeSec(6), 6);
    assert.equal(normalizeCrossfadeSec(3), 0);

    // Invert kept segments [10..20] and [50..60] within [0..100]
    const inverted = invertActiveSegments(
      [
        { start: 10, end: 20 },
        { start: 50, end: 60 },
      ],
      100
    );
    assert.deepEqual(
      inverted.map((s) => [s.start, s.end]),
      [
        [0, 10],
        [20, 50],
        [60, 100],
      ]
    );
    // Empty input returns full song
    const invertedEmpty = invertActiveSegments([], 80);
    assert.equal(invertedEmpty.length, 1);
    assert.equal(invertedEmpty[0].start, 0);
    assert.equal(invertedEmpty[0].end, 80);

    // Auto-detect sections fallback splits Intro/Main/Outro when analysis has none
    const noSecTrack = makeTestTrack("ns1", "Plain", "warm-chill", { duration: 100 });
    noSecTrack.analysis = { ...noSecTrack.analysis!, sections: [], loudParts: [] };
    const fbSections = buildSegmentsFromSections(noSecTrack, 100);
    assert.equal(fbSections.length, 3);
    assert.equal(fbSections[0].label, "Intro");
    assert.equal(fbSections[2].label, "Outro");

    // Auto-detect uses analysis sections when >= 2 present
    const secTrack = makeTestTrack("sc1", "Structured", "electric", { duration: 90 });
    secTrack.analysis = {
      ...secTrack.analysis!,
      sections: [
        { label: "intro", start: 0, end: 15, energy: 0.3 },
        { label: "drop", start: 15, end: 45, energy: 0.9 },
        { label: "outro", start: 45, end: 90, energy: 0.4 },
      ],
    };
    const imported = buildSegmentsFromSections(secTrack, 90);
    assert.deepEqual(
      imported.map((s) => [s.label, s.start, s.end]),
      [
        ["Intro", 0, 15],
        ["Drop", 15, 45],
        ["Outro", 45, 90],
      ]
    );

    // BPM sort & range ignore missing/out-of-range BPMs
    const fast = makeTestTrack("f1", "Fast", "electric", { bpm: 150 });
    const slow = makeTestTrack("s1", "Slow", "warm-chill", { bpm: 88 });
    const mid = makeTestTrack("m1", "Mid", "euphoric", { bpm: 124 });
    const missing = makeTestTrack("u1", "Unknown", "euphoric", { bpm: 0 });
    const bpmMap = new Map([
      ["f1", fast],
      ["s1", slow],
      ["m1", mid],
      ["u1", missing],
    ]);
    assert.deepEqual(sortMixTracksByBpm(["f1", "u1", "s1", "m1"], bpmMap), [
      "s1",
      "m1",
      "f1",
      "u1",
    ]);
    assert.deepEqual(computeMixBpmRange(["f1", "u1", "s1"], bpmMap), {
      min: 88,
      max: 150,
    });
    assert.equal(computeMixBpmRange(["u1"], bpmMap), null);

    // Store openMixTab & updateMix
    useStore.setState({
      tracks: [slow, mid, fast],
      activeView: "player",
      mixSubTab: "parts",
      isFullscreenVibe: true,
      savedMixes: [
        {
          id: "mx1",
          name: "Old Name",
          trackIds: ["s1", "f1"],
          crossfadeSec: 2,
          respectParts: true,
          createdAt: 1000,
        },
      ],
    });
    useStore.getState().openMixTab("merge");
    assert.equal(useStore.getState().activeView, "mix");
    assert.equal(useStore.getState().mixSubTab, "merge");
    assert.equal(useStore.getState().isFullscreenVibe, false);

    useStore.getState().updateMix("mx1", {
      name: "Night Drive",
      crossfadeSec: 6,
      trackIds: ["s1", "m1", "f1"],
    });
    const updated = useStore.getState().savedMixes.find((m) => m.id === "mx1");
    assert.equal(updated?.name, "Night Drive");
    assert.equal(updated?.crossfadeSec, 6);
    assert.deepEqual(updated?.trackIds, ["s1", "m1", "f1"]);
  });
});

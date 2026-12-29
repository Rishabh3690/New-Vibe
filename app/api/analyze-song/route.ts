import { GoogleGenAI } from "@google/genai";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { PRESET_LIST } from "../../../lib/presets";
import { SONG_TYPE_PALETTES, getSongTypeById } from "../../../lib/songTypePalettes";

export const runtime = "nodejs";
export const maxDuration = 60;

interface AnalyzeSongRequestBody {
  fileName?: string;
  duration?: number;
  metadata?: {
    title?: string;
    artist?: string;
    album?: string;
    year?: string;
    genre?: string;
  };
  acousticSummary?: {
    bpm?: number;
    bpmConfidence?: number;
    beatTimestamps?: number[];
    peakDropTimeSec?: number;
    timeSignature?: string;
    key?: string;
    lufs?: number;
    lra?: number;
    truePeak?: number;
    energy?: number;
    crestFactorDb?: number;
    beatPunchScore?: number;
    subWeightScore?: number;
    vocalClarityScore?: number;
    spectralCentroidHz?: number;
    stereoCorrelation?: number;
    transientDensity?: number;
    mudRatio?: number;
    harshnessRatio?: number;
    dynamicHealthScore?: number;
    subEnergyRatio?: number;
    lowMidEnergyRatio?: number;
    highMidEnergyRatio?: number;
    highEnergyRatio?: number;
    hasVocals?: boolean;
    feelingMood?: string;
    recommendedPreset?: string;
    qualityFlags?: string[];
    loudParts?: Array<{ start: number; end: number; avgDb: number; peakDb: number; label: string }>;
    quietParts?: Array<{ start: number; end: number; avgDb: number; peakDb: number; label: string }>;
    sections?: Array<{ start: number; end: number; label: string; energy: number }>;
  };
  audioSnippetBase64?: string;
  audioMimeType?: string;
}

interface PythonAnalysisResult {
  engine?: string;
  crestFactorDb?: number;
  beatPunchScore?: number;
  peakDropTimeSec?: number;
  subWeightScore?: number;
  vocalClarityScore?: number;
  spectralCentroidHz?: number;
  stereoCorrelation?: number;
  transientDensity?: number;
  mudRatio?: number;
  harshnessRatio?: number;
  dynamicHealthScore?: number;
  grooveScore?: number;
  recommendedSpeed?: number;
  smartTechniquesApplied?: string[];
  feelingMood?: string;
  feelingColor?: string;
  recommendedMode?: string;
  optimalProfile?: {
    subDb: number;
    bassDb: number;
    warmthDb: number;
    clarityDb: number;
    airDb: number;
    compAmount: number;
    harmonicDrive: number;
    stereoWidth: number;
    beatImpact?: number;
  };
  vibeCurve?: Array<{
    t: number;
    energy: number;
    bassLiftDb: number;
    clarityLiftDb: number;
    widthBoost: number;
  }>;
  error?: string;
}

function runPythonAnalyzer(
  audioSnippetBase64?: string
): PythonAnalysisResult | null {
  if (!audioSnippetBase64) return null;
  try {
    const scriptPath = path.join(
      process.cwd(),
      "lib",
      "python",
      "analyze_audio.py"
    );
    const proc = spawnSync("python3", [scriptPath], {
      input: JSON.stringify({ audioSnippetBase64 }),
      encoding: "utf-8",
      timeout: 8000,
      maxBuffer: 2 * 1024 * 1024,
    });
    if (proc.status === 0 && proc.stdout) {
      const parsed = JSON.parse(proc.stdout) as PythonAnalysisResult;
      if (!parsed.error) return parsed;
    }
  } catch {
    // Environments without python3 fall back to local analysis
  }
  return null;
}

function buildPythonPayload(pythonResult: PythonAnalysisResult | null) {
  if (!pythonResult) return null;
  return {
    recommendedPreset: pythonResult.recommendedMode || "auto",
    feelingMood: pythonResult.feelingMood,
    feelingColor: pythonResult.feelingColor,
    optimalProfile: pythonResult.optimalProfile,
    vibeCurve: pythonResult.vibeCurve,
    beatPunchScore: pythonResult.beatPunchScore,
    peakDropTimeSec: pythonResult.peakDropTimeSec,
    subWeightScore: pythonResult.subWeightScore,
    vocalClarityScore: pythonResult.vocalClarityScore,
    crestFactorDb: pythonResult.crestFactorDb,
    spectralCentroidHz: pythonResult.spectralCentroidHz,
    stereoCorrelation: pythonResult.stereoCorrelation,
    transientDensity: pythonResult.transientDensity,
    mudRatio: pythonResult.mudRatio,
    harshnessRatio: pythonResult.harshnessRatio,
    dynamicHealthScore: pythonResult.dynamicHealthScore,
    grooveScore: pythonResult.grooveScore,
    recommendedSpeed: pythonResult.recommendedSpeed,
    smartTechniquesApplied: pythonResult.smartTechniquesApplied,
    analysisEngine: pythonResult.engine || "python-dsp-v4",
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

const VALID_SONG_TYPE_IDS = SONG_TYPE_PALETTES.map((p) => p.id);

export async function POST(req: NextRequest) {
  let body: AnalyzeSongRequestBody;
  try {
    body = (await req.json()) as AnalyzeSongRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const pythonResult = runPythonAnalyzer(body.audioSnippetBase64);
  const pyFields = buildPythonPayload(pythonResult);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      analysis: pyFields
        ? {
            ...pyFields,
            optimizationNotes:
              "Local acoustic profile active. Configure GEMINI_API_KEY to enable song recognition.",
          }
        : null,
      apiError: "GEMINI_API_KEY is not configured.",
      groundingSources: [],
    });
  }

  const ai = new GoogleGenAI({ apiKey });

  const fileName = String(body.fileName || "Uploaded song").slice(0, 200);
  const duration =
    typeof body.duration === "number" && body.duration > 0
      ? Number(body.duration.toFixed(1))
      : 180;
  const titleHint = body.metadata?.title || fileName;
  const artistHint = body.metadata?.artist || "";
  const albumHint = body.metadata?.album || "";

  // Compact catalog of song-type color shelf options so Gemini picks a valid shelf color ID
  const shelfCatalog = SONG_TYPE_PALETTES.map(
    (p) => `${p.id}: ${p.name} (${p.category}, ${p.primary})`
  ).join("\n");

  const combinedMetrics = {
    fileName,
    durationSec: duration,
    metadata: body.metadata || {},
    acousticAnalysis: {
      ...(body.acousticSummary || {}),
      // Keep beat timestamp array bounded for fast prompts
      beatTimestamps: Array.isArray(body.acousticSummary?.beatTimestamps)
        ? body.acousticSummary!.beatTimestamps.slice(0, 80)
        : [],
    },
    ...(pythonResult
      ? {
          pythonDsp: {
            crestFactorDb: pythonResult.crestFactorDb,
            beatPunchScore: pythonResult.beatPunchScore,
            subWeightScore: pythonResult.subWeightScore,
            vocalClarityScore: pythonResult.vocalClarityScore,
            spectralCentroidHz: pythonResult.spectralCentroidHz,
            stereoCorrelation: pythonResult.stereoCorrelation,
            transientDensity: pythonResult.transientDensity,
            mudRatio: pythonResult.mudRatio,
            harshnessRatio: pythonResult.harshnessRatio,
            dynamicHealthScore: pythonResult.dynamicHealthScore,
            feelingMood: pythonResult.feelingMood,
            recommendedMode: pythonResult.recommendedMode,
            optimalProfile: pythonResult.optimalProfile,
          },
        }
      : {}),
  };

  const systemInstruction = [
    "You are a musicologist and mastering engineer.",
    "Analyze the provided song info, beats, sections, loud/quiet parts, acoustic metrics, and optional audio snippet.",
    "Identify the song name, choose the best matching color palette ID from the Color Shelf below, and suggest the best enhancer preset with a short plain explanation.",
    "Do not write hype language or exclamation marks.",
    "",
    "Color Shelf IDs (choose exactly one `songTypeId`):",
    shelfCatalog,
  ].join("\n");

  const userPrompt = [
    `Hints: title="${titleHint}", artist="${artistHint}", album="${albumHint}"`,
    `Analyzed song data:\n${JSON.stringify(combinedMetrics)}`,
    `Valid recommendedPreset values: ${PRESET_LIST.join(", ")}`,
    "Return JSON matching the required schema with accurate song name, matching songTypeId from the Color Shelf, recommendedPreset, and concise enhancementReason.",
  ].join("\n");

  const inputParts: Array<
    | { type: "text"; text: string }
    | { type: "audio"; data: string; mime_type: string }
  > = [];

  if (
    typeof body.audioSnippetBase64 === "string" &&
    body.audioSnippetBase64.length > 0 &&
    body.audioSnippetBase64.length < 6_000_000
  ) {
    inputParts.push({
      type: "audio",
      data: body.audioSnippetBase64,
      mime_type: body.audioMimeType || "audio/wav",
    });
  }
  inputParts.push({ type: "text", text: userPrompt });

  const responseSchema = {
    type: "object",
    properties: {
      title: { type: "string" },
      artist: { type: ["string", "null"] },
      album: { type: ["string", "null"] },
      year: { type: ["string", "null"] },
      genre: { type: ["string", "null"] },
      youtubeUrl: { type: ["string", "null"] },
      youtubeTitle: { type: ["string", "null"] },
      key: { type: "string" },
      timeSignature: { type: "string" },
      bpm: { type: ["number", "null"] },
      hasVocals: { type: "boolean" },
      songTypeId: { type: "string", enum: VALID_SONG_TYPE_IDS },
      feelingMood: {
        type: "string",
        enum: [
          "euphoric",
          "bass-heavy",
          "warm-chill",
          "electric",
          "cinematic",
          "bright-pop",
        ],
      },
      feelingColor: { type: "string" },
      recommendedPreset: { type: "string", enum: PRESET_LIST },
      summary: { type: "string" },
      beatAndRhythmAnalysis: { type: "string" },
      optimizationNotes: { type: "string" },
      enhancementReason: { type: "string" },
    },
    required: [
      "title",
      "songTypeId",
      "recommendedPreset",
      "enhancementReason",
      "feelingMood",
      "feelingColor",
    ],
  };

  try {
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL || "gemini-helium",
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction: systemInstruction,
      input: inputParts,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
    });

    const rawText = (interaction.steps || [])
      .filter((s) => s.type === "model_output")
      .flatMap((s) => (Array.isArray(s.content) ? s.content : []))
      .filter(
        (c): c is { type: "text"; text: string } =>
          c?.type === "text" && typeof c.text === "string"
      )
      .map((c) => c.text)
      .join("\n");
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      return NextResponse.json({
        analysis: pyFields,
        apiError: "Could not parse Gemini response.",
        groundingSources: [],
      });
    }

    const rawSongTypeId =
      typeof parsed.songTypeId === "string" ? parsed.songTypeId.trim() : "";
    const matchedPalette = getSongTypeById(rawSongTypeId);
    const rawPreset =
      typeof parsed.recommendedPreset === "string"
        ? parsed.recommendedPreset.trim()
        : "";
    const validPreset = PRESET_LIST.includes(rawPreset as (typeof PRESET_LIST)[number])
      ? rawPreset
      : matchedPalette?.recommendedPreset || "vibe-max";

    const mergedAnalysis = {
      ...parsed,
      songTypeId: matchedPalette ? matchedPalette.id : null,
      feelingColor:
        matchedPalette?.primary ||
        (typeof parsed.feelingColor === "string" ? parsed.feelingColor : "#14B8A6"),
      recommendedPreset: validPreset,
      ...(pyFields
        ? {
            optimalProfile: pyFields.optimalProfile,
            vibeCurve: pyFields.vibeCurve,
            beatPunchScore: pyFields.beatPunchScore,
            peakDropTimeSec: pyFields.peakDropTimeSec,
            subWeightScore: pyFields.subWeightScore,
            vocalClarityScore: pyFields.vocalClarityScore,
            crestFactorDb: pyFields.crestFactorDb,
            spectralCentroidHz: pyFields.spectralCentroidHz,
            stereoCorrelation: pyFields.stereoCorrelation,
            transientDensity: pyFields.transientDensity,
            mudRatio: pyFields.mudRatio,
            harshnessRatio: pyFields.harshnessRatio,
            dynamicHealthScore: pyFields.dynamicHealthScore,
            grooveScore: pyFields.grooveScore,
            recommendedSpeed: pyFields.recommendedSpeed,
            smartTechniquesApplied: pyFields.smartTechniquesApplied,
            analysisEngine: `${pyFields.analysisEngine} + gemini-helium`,
          }
        : { analysisEngine: "local-dsp + gemini-helium" }),
    };

    return NextResponse.json({
      analysis: mergedAnalysis,
      groundingSources: [],
    });
  } catch (err) {
    const raw =
      err instanceof Error ? err.message : "Gemini song analysis failed.";
    let message = "Gemini analysis unavailable. Using local analysis.";

    if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
      message = "Gemini rate limit reached. Using local analysis.";
    } else if (
      raw.includes("API_KEY_INVALID") ||
      raw.includes("PERMISSION_DENIED") ||
      raw.includes("403")
    ) {
      message = "Gemini API key rejected. Using local analysis.";
    }

    return NextResponse.json({
      analysis: pyFields,
      apiError: message,
      groundingSources: [],
    });
  }
}

"use client";

import React, { memo, useMemo, useState } from "react";
import {
  PRESET_CATEGORIES,
  PRESET_CONFIGS,
  PRESET_LIST,
} from "../lib/presets";
import { OUTPUT_PROFILE_INFO, SPEED_VIBE_MODES } from "../lib/dsp";
import {
  buildEnhancerRecommendation,
  SongTypePalette,
} from "../lib/songTypePalettes";
import {
  BoosterLevel,
  EnhancementSettings,
  OutputDeviceProfile,
  PlaybackSpeed,
  PresetCategory,
  PresetName,
  SongAnalysis,
} from "../lib/types";
import { BoltIcon, CheckIcon } from "./Icons";

interface EnhancementPanelProps {
  enhancement: EnhancementSettings;
  playbackSpeed?: PlaybackSpeed;
  analysis?: SongAnalysis | null;
  songTypePalette?: SongTypePalette | null;
  isCustomSongType?: boolean;
  onChange: (patch: Partial<EnhancementSettings>) => void;
  onSelectPreset: (preset: PresetName) => void;
  onToggleEnabled: () => void;
  onSetBoosterLevel?: (level: BoosterLevel) => void;
  onPlaybackSpeedChange?: (speed: PlaybackSpeed) => void;
}

const OUTPUT_PROFILES: OutputDeviceProfile[] = [
  "headphones",
  "speakers",
  "car",
  "club",
  "studio",
];

function EnhancementPanelComponent({
  enhancement,
  playbackSpeed = 1,
  analysis,
  songTypePalette,
  isCustomSongType = false,
  onChange,
  onSelectPreset,
  onToggleEnabled,
  onSetBoosterLevel,
  onPlaybackSpeedChange,
}: EnhancementPanelProps) {
  const activePresetCfg =
    PRESET_CONFIGS[enhancement.preset] || PRESET_CONFIGS.auto;
  const [selectedCategory, setSelectedCategory] = useState<PresetCategory>(
    activePresetCfg.category || "smart"
  );

  const loudnessPct = Math.round(enhancement.loudnessPercent ?? 100);
  const isBoosted = loudnessPct > 100;
  const autoVibeOn = Boolean(enhancement.autoVibeEnabled);
  const outputProfile = enhancement.outputProfile || "headphones";

  const recommendation = useMemo(
    () =>
      buildEnhancerRecommendation(analysis, songTypePalette, isCustomSongType),
    [analysis, songTypePalette, isCustomSongType]
  );

  const isRecommendedApplied =
    enhancement.enabled && enhancement.preset === recommendation.presetId;

  const modesInCategory = useMemo(
    () =>
      PRESET_LIST.filter(
        (id) => PRESET_CONFIGS[id].category === selectedCategory
      ),
    [selectedCategory]
  );

  const handleToggleBooster = () => {
    const nextLevel: BoosterLevel = isBoosted ? 100 : 400;
    if (onSetBoosterLevel) {
      onSetBoosterLevel(nextLevel);
    } else {
      onChange({
        loudnessPercent: nextLevel,
        enabled: true,
        abBypassOriginal: false,
      });
    }
  };

  return (
    <section
      aria-label="Song enhancer"
      data-testid="enhancement-panel"
      className="vibe-enter rounded-2xl vibe-glass p-3.5 sm:p-5 space-y-4"
    >
      {/* Clean single-line header + Auto Vibe toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
          <h2 className="text-[13px] font-medium text-[#F4F7FA]">
            Enhancer
          </h2>
          <span
            className="text-[11px] text-[#728094] truncate"
            title={recommendation.reason}
          >
            Suggested:{" "}
            <span className="text-[#C8D3E0]">
              {recommendation.presetLabel}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="apply-recommended-enhancer-btn"
            onClick={() => {
              const targetCfg = PRESET_CONFIGS[recommendation.presetId];
              if (targetCfg) {
                setSelectedCategory(targetCfg.category);
              }
              onSelectPreset("auto");
            }}
            className={`inline-flex items-center justify-center gap-1 px-2.5 h-8 sm:h-7 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap active:scale-[0.98] ${
              isRecommendedApplied || autoVibeOn
                ? "bg-[rgba(255,107,74,0.14)] border-[rgba(255,107,74,0.42)] text-[#FFA892]"
                : "bg-white/[0.04] border-white/[0.08] text-[#8F9CAD] hover:text-[#F4F7FA]"
            }`}
          >
            {(isRecommendedApplied || autoVibeOn) && (
              <CheckIcon size={12} className="shrink-0" />
            )}
            <span>Auto vibe</span>
          </button>

          <button
            type="button"
            data-testid="enhance-master-toggle"
            onClick={onToggleEnabled}
            className={`px-3 sm:px-2.5 h-8 sm:h-7 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors active:scale-[0.98] ${
              enhancement.enabled
                ? "bg-[#FF6B4A] text-[#140805] hover:bg-[#FF8B6F]"
                : "bg-white/[0.05] text-[#8F9CAD] hover:text-[#F4F7FA]"
            }`}
          >
            {enhancement.enabled ? "On" : "Off"}
          </button>
        </div>
      </div>

      {/* Sound booster single smart toggle & Listening output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pb-3 border-b border-white/[0.08]">
        <div className="lg:col-span-4 space-y-1.5">
          <span className="text-[11px] font-medium text-[#8F9CAD] block">
            Sound boost
          </span>
          <button
            type="button"
            data-testid="booster-toggle-btn"
            aria-pressed={isBoosted}
            onClick={handleToggleBooster}
            title={
              isBoosted
                ? "Booster on — clean peak-limited loudness boost"
                : "Tap to boost loudness cleanly without distortion"
            }
            className={`w-full h-10 px-3 rounded-xl border flex items-center justify-between gap-2 transition-[background-color,border-color,color,transform] active:scale-[0.98] ${
              isBoosted
                ? "bg-[#FF6B4A] border-[#FF8B6F] text-[#140805]"
                : "bg-black/30 border-white/[0.1] text-[#E4ECF2] hover:border-[rgba(255,107,74,0.45)] hover:bg-white/[0.04]"
            }`}
          >
            <span className="inline-flex items-center gap-2 text-[11px] font-medium whitespace-nowrap">
              <BoltIcon size={14} className="shrink-0" />
              <span>{isBoosted ? "Booster on" : "Booster off"}</span>
            </span>
            <span
              className={`w-8 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                isBoosted
                  ? "bg-[#140805]/25 justify-end"
                  : "bg-white/[0.12] justify-start"
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full transition-colors ${
                  isBoosted ? "bg-[#140805]" : "bg-[#8F9CAD]"
                }`}
              />
            </span>
          </button>
        </div>

        <div className="lg:col-span-8 space-y-1.5">
          <span className="text-[11px] font-medium text-[#8F9CAD] block">
            Output
          </span>
          <div
            role="group"
            aria-label="Listening device output profile"
            className="flex overflow-x-auto sm:grid sm:grid-cols-5 items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.08]"
          >
            {OUTPUT_PROFILES.map((prof) => {
              const active = outputProfile === prof;
              return (
                <button
                  key={prof}
                  type="button"
                  data-testid={`output-profile-${prof}`}
                  onClick={() =>
                    onChange({ outputProfile: prof, enabled: true })
                  }
                  className={`px-3 sm:px-1.5 h-9 sm:h-8 rounded-lg text-[11px] font-medium transition-colors text-center whitespace-nowrap shrink-0 sm:shrink sm:truncate ${
                    active
                      ? "bg-white/[0.14] text-[#F4F7FA]"
                      : "text-[#8F9CAD] hover:text-[#F4F7FA]"
                  }`}
                >
                  {OUTPUT_PROFILE_INFO[prof].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Enhancer profiles */}
      <div className="space-y-2 pb-3 border-b border-white/[0.08]">
        <div
          role="tablist"
          aria-label="Enhancement mode categories"
          className="flex overflow-x-auto items-center gap-1 pb-0.5"
        >
          {PRESET_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const containsActivePreset = activePresetCfg.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`preset-cat-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-7 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-white/[0.11] text-[#F4F7FA]"
                    : "text-[#728094] hover:text-[#F4F7FA]"
                }`}
              >
                <span>{cat.label}</span>
                {containsActivePreset && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A] shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {modesInCategory.map((preset) => {
            const cfg = PRESET_CONFIGS[preset];
            const active =
              preset === "auto"
                ? autoVibeOn
                : enhancement.preset === preset;
            const isRecommended = recommendation.presetId === preset;
            return (
              <button
                key={preset}
                type="button"
                data-testid={`preset-mode-${preset}`}
                onClick={() => onSelectPreset(preset)}
                title={cfg.label}
                className={`px-2.5 h-9 sm:h-8 rounded-lg border flex items-center justify-between gap-1.5 text-left transition-colors overflow-hidden active:scale-[0.98] ${
                  active
                    ? "bg-[rgba(255,107,74,0.16)] border-[rgba(255,107,74,0.48)] text-[#F4F7FA]"
                    : "bg-white/[0.03] border-white/[0.07] text-[#8F9CAD] hover:text-[#F4F7FA] hover:bg-white/[0.06] hover:border-white/[0.14]"
                }`}
              >
                <span className="text-[11px] font-medium truncate">
                  {cfg.label}
                </span>
                {isRecommended && (
                  <span
                    aria-label="Recommended"
                    className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A] shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Named vibe speeds (replaces Beat slam; Beat slam locked to 75%) */}
      {onPlaybackSpeedChange && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#8F9CAD] font-medium">Vibe speed</span>
            <span className="text-[#728094] truncate">
              {
                (
                  SPEED_VIBE_MODES.find((m) => m.speed === playbackSpeed) ||
                  SPEED_VIBE_MODES[1]
                ).desc
              }
            </span>
          </div>
          <div
            role="group"
            aria-label="Vibe playback speed"
            className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.08]"
          >
            {SPEED_VIBE_MODES.map((mode) => {
              const active = playbackSpeed === mode.speed;
              return (
                <button
                  key={mode.speed}
                  type="button"
                  data-testid={`speed-mode-${mode.label.toLowerCase()}`}
                  aria-pressed={active}
                  title={mode.desc}
                  onClick={() => onPlaybackSpeedChange(mode.speed)}
                  className={`px-1 sm:px-2.5 h-9 sm:h-8 rounded-lg text-[10px] sm:text-[11px] font-medium transition-colors text-center whitespace-nowrap truncate active:scale-[0.98] ${
                    active
                      ? "bg-[#FF6B4A] text-[#140805]"
                      : "text-[#8F9CAD] hover:text-[#F4F7FA] hover:bg-white/[0.04]"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

const EnhancementPanel = memo(EnhancementPanelComponent);
export default EnhancementPanel;

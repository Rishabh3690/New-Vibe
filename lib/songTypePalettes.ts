import {
  FeelingMood,
  PresetName,
  SongAnalysis,
  TrackMetadata,
} from "./types";
import { PRESET_CONFIGS } from "./presets";

export type SongTypeCategory =
  | "phonk"
  | "chill"
  | "electronic"
  | "synthwave"
  | "hiphop"
  | "pop-rnb"
  | "rock-metal"
  | "jazz-acoustic"
  | "cinematic"
  | "global";

export interface SongTypePalette {
  id: string;
  name: string;
  category: SongTypeCategory;
  /** Bottom / foundation bar color */
  primary: string;
  /** Mid / energetic surge bar color */
  secondary: string;
  /** Top crest / cap highlight color */
  accent: string;
  /** Ambient body background beat-reactive glow color */
  glow: string;
  recommendedPreset: PresetName;
  description: string;
  keywords: string[];
}

export interface EnhancerRecommendation {
  presetId: PresetName;
  presetLabel: string;
  reason: string;
  highlights: string[];
  sourceLabel: string;
}

export const SONG_TYPE_CATEGORIES: Array<{
  id: SongTypeCategory | "all";
  label: string;
}> = [
  { id: "all", label: "All Types" },
  { id: "phonk", label: "Phonk & Dark Bass" },
  { id: "chill", label: "Chill & Lo-Fi" },
  { id: "electronic", label: "EDM & Club" },
  { id: "synthwave", label: "Synth & Retro" },
  { id: "hiphop", label: "Hip-Hop & Trap" },
  { id: "pop-rnb", label: "Pop & R&B" },
  { id: "rock-metal", label: "Rock & Metal" },
  { id: "jazz-acoustic", label: "Jazz & Acoustic" },
  { id: "cinematic", label: "Cinematic" },
  { id: "global", label: "Global & Regional" },
];

export const SONG_TYPE_PALETTES: SongTypePalette[] = [
  // ── 1. PHONK & DARK BASS (12) — Crimson, Scarlet, Blood Red & Ember ──
  {
    id: "drift-phonk",
    name: "Drift Phonk",
    category: "phonk",
    primary: "#B91C1C",
    secondary: "#EF4444",
    accent: "#FCA5A5",
    glow: "#EF4444",
    recommendedPreset: "808-slam",
    description: "Aggressive crimson cowbell & distorted 808 drive",
    keywords: ["phonk", "drift", "cowbell", "red", "crimson"],
  },
  {
    id: "brazilian-phonk",
    name: "Brazilian Phonk",
    category: "phonk",
    primary: "#BE123C",
    secondary: "#F43F5E",
    accent: "#FDA4AF",
    glow: "#F43F5E",
    recommendedPreset: "club-drop",
    description: "High-voltage scarlet sub slams & baile bounce",
    keywords: ["brazilian", "phonk", "montagem", "funk", "scarlet", "red"],
  },
  {
    id: "aggressive-phonk",
    name: "Aggressive Phonk",
    category: "phonk",
    primary: "#991B1B",
    secondary: "#FF1E38",
    accent: "#FF8FA3",
    glow: "#FF1E38",
    recommendedPreset: "808-slam",
    description: "Blood-red peak saturation & chest-rattling kicks",
    keywords: ["aggressive", "phonk", "gym", "workout", "hard", "red"],
  },
  {
    id: "memphis-phonk",
    name: "Memphis Phonk",
    category: "phonk",
    primary: "#7F1D1D",
    secondary: "#DC2626",
    accent: "#FB923C",
    glow: "#DC2626",
    recommendedPreset: "hiphop-bounce",
    description: "Dark ruby cassette grit with warm ember highs",
    keywords: ["memphis", "phonk", "tape", "underground", "red"],
  },
  {
    id: "house-phonk",
    name: "Phonk House",
    category: "phonk",
    primary: "#C2410C",
    secondary: "#EF4444",
    accent: "#FDBA74",
    glow: "#EA580C",
    recommendedPreset: "edm-pump",
    description: "Four-on-the-floor ember red club momentum",
    keywords: ["phonk house", "house phonk", "car", "night drive", "red"],
  },
  {
    id: "shadow-phonk",
    name: "Shadow Phonk",
    category: "phonk",
    primary: "#881337",
    secondary: "#E11D48",
    accent: "#FB7185",
    glow: "#E11D48",
    recommendedPreset: "deep-bass",
    description: "Deep wine-crimson nocturnal bass atmosphere",
    keywords: ["shadow", "dark phonk", "sigma", "slowed", "crimson"],
  },
  {
    id: "ambient-phonk",
    name: "Atmospheric Phonk",
    category: "phonk",
    primary: "#9F1239",
    secondary: "#FB7185",
    accent: "#FECDD3",
    glow: "#F43F5E",
    recommendedPreset: "midnight",
    description: "Dreamy rose-red haze over heavy low-end weight",
    keywords: ["ambient phonk", "chill phonk", "atmospheric", "reverb", "rose"],
  },
  {
    id: "cowbell-frenzy",
    name: "Cowbell Cult",
    category: "phonk",
    primary: "#DC2626",
    secondary: "#F97316",
    accent: "#FDE047",
    glow: "#EF4444",
    recommendedPreset: "smart-beat",
    description: "Blazing red-to-gold transient attack & snap",
    keywords: ["cowbell", "phonk", "fast", "flame", "red"],
  },
  {
    id: "rage-trap",
    name: "Rage Bass",
    category: "phonk",
    primary: "#A4161A",
    secondary: "#E5383B",
    accent: "#FF758F",
    glow: "#E5383B",
    recommendedPreset: "club-drop",
    description: "Searing hyper-saw synths & volcanic crimson sub",
    keywords: ["rage", "opium", "mosh", "distortion", "red"],
  },
  {
    id: "dark-trap-crimson",
    name: "Dark Trap",
    category: "phonk",
    primary: "#7F1D1D",
    secondary: "#E11D48",
    accent: "#F472B6",
    glow: "#DC2626",
    recommendedPreset: "808-slam",
    description: "Brooding crimson 808 slides & sharp hi-hat rolls",
    keywords: ["dark trap", "trap", "heavy", "bass", "red"],
  },
  {
    id: "hardstyle-crimson",
    name: "Hardstyle",
    category: "phonk",
    primary: "#DC2626",
    secondary: "#FF2E63",
    accent: "#FF99B8",
    glow: "#FF2E63",
    recommendedPreset: "festival",
    description: "Relentless neon-crimson reverse bass & euphoric lead",
    keywords: ["hardstyle", "rawstyle", "reverse bass", "rave", "red"],
  },
  {
    id: "industrial-bass",
    name: "Industrial Bass",
    category: "phonk",
    primary: "#991B1B",
    secondary: "#EA580C",
    accent: "#FED7AA",
    glow: "#DC2626",
    recommendedPreset: "deep-bass",
    description: "Molten iron red percussion & metallic sub punch",
    keywords: ["industrial", "midtempo", "cyberpunk", "dark", "red"],
  },

  // ── 2. CHILL & LO-FI (12) — Blue, Light Blue, Sky & Ice Cyan ──
  {
    id: "chill-vibes",
    name: "Chill Vibes",
    category: "chill",
    primary: "#0284C7",
    secondary: "#38BDF8",
    accent: "#BAE6FD",
    glow: "#38BDF8",
    recommendedPreset: "lofi-chill",
    description: "Breezy sky-blue waves & smooth effortless groove",
    keywords: ["chill", "relax", "calm", "blue", "light blue", "sky"],
  },
  {
    id: "light-blue-chill",
    name: "Light Blue Chill",
    category: "chill",
    primary: "#38BDF8",
    secondary: "#7DD3FC",
    accent: "#E0F2FE",
    glow: "#7DD3FC",
    recommendedPreset: "warm-analog",
    description: "Airy powder-blue tones & weightless calm",
    keywords: ["light blue", "chill", "soft", "cloud", "pastel", "sky"],
  },
  {
    id: "lofi-study",
    name: "Lo-Fi Study",
    category: "chill",
    primary: "#2563EB",
    secondary: "#60A5FA",
    accent: "#DBEAFE",
    glow: "#60A5FA",
    recommendedPreset: "lofi-chill",
    description: "Cozy cobalt-blue dusty beats & warm mellow keys",
    keywords: ["lofi", "lo-fi", "study", "beats", "chill", "blue"],
  },
  {
    id: "ocean-chill",
    name: "Ocean Breeze",
    category: "chill",
    primary: "#0369A1",
    secondary: "#0EA5E9",
    accent: "#7DD3FC",
    glow: "#0EA5E9",
    recommendedPreset: "midnight",
    description: "Deep coastal azure rolling into luminous seafoam",
    keywords: ["ocean", "sea", "wave", "chill", "azure", "blue"],
  },
  {
    id: "ice-ambient",
    name: "Glacial Ambient",
    category: "chill",
    primary: "#0891B2",
    secondary: "#22D3EE",
    accent: "#CFFAFE",
    glow: "#22D3EE",
    recommendedPreset: "cinematic",
    description: "Crystal ice-cyan shimmer & wide serene decay",
    keywords: ["ambient", "ice", "glacial", "cyan", "calm", "chill"],
  },
  {
    id: "rainy-night-lofi",
    name: "Rainy Night",
    category: "chill",
    primary: "#1D4ED8",
    secondary: "#3B82F6",
    accent: "#BFDBFE",
    glow: "#3B82F6",
    recommendedPreset: "midnight",
    description: "Moody sapphire raindrop reflections & pillowy low-end",
    keywords: ["rain", "rainy", "night", "sad", "chill", "blue"],
  },
  {
    id: "midnight-blue",
    name: "Midnight Blue",
    category: "chill",
    primary: "#1E3A8A",
    secondary: "#3B82F6",
    accent: "#93C5FD",
    glow: "#2563EB",
    recommendedPreset: "midnight",
    description: "Late-night indigo-blue drift with deep warm bass",
    keywords: ["midnight", "late night", "drive", "chill", "blue"],
  },
  {
    id: "sky-drift",
    name: "Sky Drift",
    category: "chill",
    primary: "#0EA5E9",
    secondary: "#67E8F9",
    accent: "#F0F9FF",
    glow: "#38BDF8",
    recommendedPreset: "crisp-air",
    description: "Weightless horizon blue with sparkling airy treble",
    keywords: ["sky", "horizon", "float", "chill", "light blue"],
  },
  {
    id: "downtempo-azure",
    name: "Downtempo Azure",
    category: "chill",
    primary: "#0E7490",
    secondary: "#38BDF8",
    accent: "#A5F3FC",
    glow: "#06B6D4",
    recommendedPreset: "warm-analog",
    description: "Slow hypnotic azure pulses & lush analog mids",
    keywords: ["downtempo", "trip hop", "slow", "chill", "blue"],
  },
  {
    id: "chillhop-teal",
    name: "Chillhop Groove",
    category: "chill",
    primary: "#0D9488",
    secondary: "#2DD4BF",
    accent: "#BAE6FD",
    glow: "#2DD4BF",
    recommendedPreset: "vinyl-soul",
    description: "Mint-teal head-nodding groove with crisp snare",
    keywords: ["chillhop", "jazzhop", "chill", "groove", "teal"],
  },
  {
    id: "sleep-dream",
    name: "Sleep & Dream",
    category: "chill",
    primary: "#4338CA",
    secondary: "#818CF8",
    accent: "#E0E7FF",
    glow: "#818CF8",
    recommendedPreset: "lofi-chill",
    description: "Soft periwinkle twilight & gentle rolled-off highs",
    keywords: ["sleep", "dream", "meditation", "peaceful", "chill", "blue"],
  },
  {
    id: "arctic-chillwave",
    name: "Arctic Chillwave",
    category: "chill",
    primary: "#0284C7",
    secondary: "#67E8F9",
    accent: "#ECFEFF",
    glow: "#38BDF8",
    recommendedPreset: "vibe-max",
    description: "Frosty aqua synth pads & glowing nostalgic warmth",
    keywords: ["chillwave", "arctic", "nostalgic", "light blue", "cyan"],
  },

  // ── 3. EDM & ELECTRONIC (12) ──
  {
    id: "progressive-house",
    name: "Progressive House",
    category: "electronic",
    primary: "#0F766E",
    secondary: "#14B8A6",
    accent: "#99F6E4",
    glow: "#14B8A6",
    recommendedPreset: "edm-pump",
    description: "Euphoric emerald-teal build-ups & pumping club groove",
    keywords: ["progressive house", "house", "edm", "club", "teal"],
  },
  {
    id: "deep-house",
    name: "Deep House",
    category: "electronic",
    primary: "#065F46",
    secondary: "#10B981",
    accent: "#6EE7B7",
    glow: "#10B981",
    recommendedPreset: "deep-bass",
    description: "Velvet emerald sub basslines & warm late-night chords",
    keywords: ["deep house", "lounge", "house", "emerald", "green"],
  },
  {
    id: "tech-house",
    name: "Tech House",
    category: "electronic",
    primary: "#047857",
    secondary: "#34D399",
    accent: "#A7F3D0",
    glow: "#34D399",
    recommendedPreset: "smart-beat",
    description: "Punchy neon-mint rolling bass & tight percussion",
    keywords: ["tech house", "club", "groove", "mint"],
  },
  {
    id: "melodic-techno",
    name: "Melodic Techno",
    category: "electronic",
    primary: "#4C1D95",
    secondary: "#8B5CF6",
    accent: "#DDD6FE",
    glow: "#8B5CF6",
    recommendedPreset: "vibe-max",
    description: "Hypnotic ultraviolet arps & deep warehouse pulse",
    keywords: ["melodic techno", "techno", "afterlife", "purple", "violet"],
  },
  {
    id: "acid-techno",
    name: "Acid Techno",
    category: "electronic",
    primary: "#4D7C0F",
    secondary: "#84CC16",
    accent: "#D9F99D",
    glow: "#84CC16",
    recommendedPreset: "club-drop",
    description: "Radioactive acid-lime 303 squelch & driving kicks",
    keywords: ["acid", "303", "techno", "rave", "lime", "green"],
  },
  {
    id: "future-bass",
    name: "Future Bass",
    category: "electronic",
    primary: "#7C3AED",
    secondary: "#EC4899",
    accent: "#67E8F9",
    glow: "#A855F7",
    recommendedPreset: "vibe-max",
    description: "Lush violet-to-pink supersaws & shimmering drops",
    keywords: ["future bass", "melodic dubstep", "supersaw", "edm"],
  },
  {
    id: "dubstep-voltage",
    name: "Dubstep Voltage",
    category: "electronic",
    primary: "#6D28D9",
    secondary: "#A855F7",
    accent: "#F0ABFC",
    glow: "#A855F7",
    recommendedPreset: "club-drop",
    description: "High-voltage purple wobbles & seismic half-time snare",
    keywords: ["dubstep", "riddim", "wobble", "bass", "purple"],
  },
  {
    id: "drum-and-bass",
    name: "Drum & Bass",
    category: "electronic",
    primary: "#0E7490",
    secondary: "#06B6D4",
    accent: "#FDE047",
    glow: "#06B6D4",
    recommendedPreset: "smart-beat",
    description: "174 BPM cyan breakbeats & razor-sharp sub bass",
    keywords: ["dnb", "drum and bass", "jungle", "neurofunk", "fast"],
  },
  {
    id: "liquid-dnb",
    name: "Liquid DnB",
    category: "electronic",
    primary: "#0284C7",
    secondary: "#2DD4BF",
    accent: "#E0F2FE",
    glow: "#2DD4BF",
    recommendedPreset: "dynamic-lift",
    description: "Fluid aqua breakbeats & emotional vocal atmosphere",
    keywords: ["liquid", "liquid dnb", "melodic dnb", "aqua"],
  },
  {
    id: "uplifting-trance",
    name: "Uplifting Trance",
    category: "electronic",
    primary: "#2563EB",
    secondary: "#06B6D4",
    accent: "#F0F9FF",
    glow: "#06B6D4",
    recommendedPreset: "festival",
    description: "Soaring electric-sapphire leads & stadium width",
    keywords: ["trance", "psytrance", "uplifting", "euphoric", "blue"],
  },
  {
    id: "big-room-festival",
    name: "Festival EDM",
    category: "electronic",
    primary: "#D97706",
    secondary: "#F59E0B",
    accent: "#FEF08A",
    glow: "#F59E0B",
    recommendedPreset: "festival",
    description: "Mainstage solar-gold drops & arena-scale impact",
    keywords: ["festival", "big room", "mainstage", "edm", "gold"],
  },
  {
    id: "uk-garage",
    name: "UK Garage / 2-Step",
    category: "electronic",
    primary: "#059669",
    secondary: "#22D3EE",
    accent: "#CCFBF1",
    glow: "#10B981",
    recommendedPreset: "smart-beat",
    description: "Skippy emerald-cyan shuffle & crisp sub bounce",
    keywords: ["ukg", "garage", "2-step", "speed garage"],
  },

  // ── 4. SYNTHWAVE & RETRO (10) ──
  {
    id: "outrun-synthwave",
    name: "Outrun Synthwave",
    category: "synthwave",
    primary: "#A21CAF",
    secondary: "#EC4899",
    accent: "#FDE047",
    glow: "#EC4899",
    recommendedPreset: "vibe-max",
    description: "Neon magenta gridlines & retro 80s analog drive",
    keywords: ["synthwave", "outrun", "80s", "retro", "magenta", "pink"],
  },
  {
    id: "cyberwave",
    name: "Cyberpunk Neon",
    category: "synthwave",
    primary: "#DB2777",
    secondary: "#22D3EE",
    accent: "#FEF08A",
    glow: "#22D3EE",
    recommendedPreset: "edm-pump",
    description: "Electric neon-pink & cyan night-city voltage",
    keywords: ["cyberpunk", "cyberwave", "futuristic", "neon"],
  },
  {
    id: "retrowave-sunset",
    name: "Retrowave Sunset",
    category: "synthwave",
    primary: "#EA580C",
    secondary: "#EC4899",
    accent: "#FDE68A",
    glow: "#F97316",
    recommendedPreset: "warm-analog",
    description: "Warm tangerine-to-magenta sunset horizon glow",
    keywords: ["retrowave", "sunset", "miami", "orange", "pink"],
  },
  {
    id: "vaporwave-dream",
    name: "Vaporwave",
    category: "synthwave",
    primary: "#C084FC",
    secondary: "#F472B6",
    accent: "#67E8F9",
    glow: "#F472B6",
    recommendedPreset: "lofi-chill",
    description: "Pastel lilac, flamingo pink & dreamy aqua haze",
    keywords: ["vaporwave", "aesthetic", "pastel", "pink", "purple"],
  },
  {
    id: "darkwave",
    name: "Darkwave",
    category: "synthwave",
    primary: "#581C87",
    secondary: "#9333EA",
    accent: "#E879F9",
    glow: "#9333EA",
    recommendedPreset: "midnight",
    description: "Obsidian-violet analog synths & moody reverb",
    keywords: ["darkwave", "coldwave", "goth", "synth", "purple"],
  },
  {
    id: "electro-funk",
    name: "Electro Funk",
    category: "synthwave",
    primary: "#7E22CE",
    secondary: "#F59E0B",
    accent: "#FDE047",
    glow: "#A855F7",
    recommendedPreset: "hiphop-bounce",
    description: "Royal purple talkbox groove & golden slap bass",
    keywords: ["electro funk", "funk", "boogie", "groove"],
  },
  {
    id: "nu-disco",
    name: "Nu-Disco",
    category: "synthwave",
    primary: "#BE185D",
    secondary: "#F472B6",
    accent: "#FDE68A",
    glow: "#EC4899",
    recommendedPreset: "bright-pop",
    description: "Mirrorball fuchsia sparkle & tight disco bassline",
    keywords: ["disco", "nu-disco", "dance", "groovy", "pink"],
  },
  {
    id: "chiptune-arcade",
    name: "Chiptune 8-Bit",
    category: "synthwave",
    primary: "#16A34A",
    secondary: "#22C55E",
    accent: "#86EFAC",
    glow: "#22C55E",
    recommendedPreset: "crisp-air",
    description: "Arcade phosphor-green pulse waves & crisp square leads",
    keywords: ["chiptune", "8-bit", "arcade", "retro game", "green"],
  },
  {
    id: "space-disco",
    name: "Space Synth",
    category: "synthwave",
    primary: "#3730A3",
    secondary: "#6366F1",
    accent: "#38BDF8",
    glow: "#6366F1",
    recommendedPreset: "cinematic",
    description: "Cosmic indigo starlight & shimmering arpeggios",
    keywords: ["space", "cosmic", "synth", "sci-fi", "indigo"],
  },
  {
    id: "french-touch",
    name: "French House",
    category: "synthwave",
    primary: "#CA8A04",
    secondary: "#FACC15",
    accent: "#FEF9C3",
    glow: "#EAB308",
    recommendedPreset: "edm-pump",
    description: "Filtered chrome-gold pump & crisp club punch",
    keywords: ["french house", "french touch", "filter", "gold"],
  },

  // ── 5. HIP-HOP & TRAP (10) ──
  {
    id: "modern-trap",
    name: "Modern Trap",
    category: "hiphop",
    primary: "#6B21A8",
    secondary: "#A855F7",
    accent: "#E9D5FF",
    glow: "#9333EA",
    recommendedPreset: "808-slam",
    description: "Royal violet 808 glides & crisp vocal pocket",
    keywords: ["trap", "hip hop", "rap", "808", "purple"],
  },
  {
    id: "boom-bap",
    name: "Boom Bap Classic",
    category: "hiphop",
    primary: "#B45309",
    secondary: "#F59E0B",
    accent: "#FDE68A",
    glow: "#D97706",
    recommendedPreset: "vinyl-soul",
    description: "Golden vinyl crunch, warm snare crack & MPC swing",
    keywords: ["boom bap", "old school", "90s", "hip hop", "gold"],
  },
  {
    id: "uk-drill",
    name: "UK Drill",
    category: "hiphop",
    primary: "#334155",
    secondary: "#38BDF8",
    accent: "#E2E8F0",
    glow: "#38BDF8",
    recommendedPreset: "808-slam",
    description: "Cold steel-blue sliding 808s & razor hi-hats",
    keywords: ["drill", "uk drill", "ny drill", "slide", "steel"],
  },
  {
    id: "melodic-rap",
    name: "Melodic Rap",
    category: "hiphop",
    primary: "#4F46E5",
    secondary: "#A78BFA",
    accent: "#F5D0FE",
    glow: "#818CF8",
    recommendedPreset: "hiphop-bounce",
    description: "Emotional violet-indigo melodies & punchy sub bounce",
    keywords: ["melodic rap", "emo rap", "rap", "vocal", "violet"],
  },
  {
    id: "west-coast-gfunk",
    name: "West Coast G-Funk",
    category: "hiphop",
    primary: "#CA8A04",
    secondary: "#F97316",
    accent: "#FEF08A",
    glow: "#F59E0B",
    recommendedPreset: "car-audio",
    description: "California sunset gold leads & trunk-rattling sub",
    keywords: ["west coast", "g-funk", "california", "cruising", "gold"],
  },
  {
    id: "cloud-rap",
    name: "Cloud Rap",
    category: "hiphop",
    primary: "#6366F1",
    secondary: "#C084FC",
    accent: "#E0E7FF",
    glow: "#A855F7",
    recommendedPreset: "midnight",
    description: "Ethereal lavender mist over spacious hazy bass",
    keywords: ["cloud rap", "hazy", "ethereal", "lavender"],
  },
  {
    id: "grime-emerald",
    name: "London Grime",
    category: "hiphop",
    primary: "#15803D",
    secondary: "#22C55E",
    accent: "#BBF7D0",
    glow: "#22C55E",
    recommendedPreset: "smart-beat",
    description: "140 BPM street-emerald grime bass & tight vocal cut",
    keywords: ["grime", "140", "uk", "street", "green"],
  },
  {
    id: "conscious-hiphop",
    name: "Lyrical Hip-Hop",
    category: "hiphop",
    primary: "#92400E",
    secondary: "#D97706",
    accent: "#FDE68A",
    glow: "#D97706",
    recommendedPreset: "vocal-focus",
    description: "Warm amber spotlight keeping bars front-and-center",
    keywords: ["lyrical", "conscious", "rap", "bars", "amber"],
  },
  {
    id: "experimental-hiphop",
    name: "Experimental Rap",
    category: "hiphop",
    primary: "#BE185D",
    secondary: "#F97316",
    accent: "#FDE047",
    glow: "#F43F5E",
    recommendedPreset: "hd-detail",
    description: "Bold magenta-flame textures & sharp transient clarity",
    keywords: ["experimental", "alt hip hop", "abstract"],
  },
  {
    id: "car-bass-hiphop",
    name: "Trunk Bass",
    category: "hiphop",
    primary: "#B91C1C",
    secondary: "#F59E0B",
    accent: "#FEF08A",
    glow: "#EA580C",
    recommendedPreset: "car-audio",
    description: "Cabin-shaking crimson-amber low-end pressure",
    keywords: ["car", "subwoofer", "trunk", "bass boost"],
  },

  // ── 6. POP & R&B (10) ──
  {
    id: "modern-pop",
    name: "Modern Pop",
    category: "pop-rnb",
    primary: "#DB2777",
    secondary: "#F472B6",
    accent: "#FCE7F3",
    glow: "#EC4899",
    recommendedPreset: "bright-pop",
    description: "Glossy rose-pink sparkle & radio-ready punch",
    keywords: ["pop", "top 40", "radio", "hit", "pink"],
  },
  {
    id: "hyperpop",
    name: "Hyperpop Glitch",
    category: "pop-rnb",
    primary: "#E11D48",
    secondary: "#06B6D4",
    accent: "#FDE047",
    glow: "#EC4899",
    recommendedPreset: "crisp-air",
    description: "Candy-neon maximalist highs & bright electric sheen",
    keywords: ["hyperpop", "glitchcore", "pc music", "neon"],
  },
  {
    id: "contemporary-rnb",
    name: "Smooth R&B",
    category: "pop-rnb",
    primary: "#7E22CE",
    secondary: "#C084FC",
    accent: "#F5D0FE",
    glow: "#A855F7",
    recommendedPreset: "warm-analog",
    description: "Silky plum-velvet vocals & lush warm sub groove",
    keywords: ["rnb", "r&b", "smooth", "velvet", "purple"],
  },
  {
    id: "neo-soul",
    name: "Neo-Soul",
    category: "pop-rnb",
    primary: "#A16207",
    secondary: "#EAB308",
    accent: "#FEF08A",
    glow: "#EAB308",
    recommendedPreset: "vinyl-soul",
    description: "Warm honey-gold Rhodes chords & pocketed drums",
    keywords: ["neo soul", "soul", "rhodes", "warm", "gold"],
  },
  {
    id: "dance-pop",
    name: "Dance Pop",
    category: "pop-rnb",
    primary: "#9333EA",
    secondary: "#EC4899",
    accent: "#BAE6FD",
    glow: "#EC4899",
    recommendedPreset: "bright-pop",
    description: "Vibrant magenta-violet dancefloor lift & crisp hooks",
    keywords: ["dance pop", "club pop", "party", "pink"],
  },
  {
    id: "electropop",
    name: "Electropop",
    category: "pop-rnb",
    primary: "#0891B2",
    secondary: "#EC4899",
    accent: "#FBCFE8",
    glow: "#22D3EE",
    recommendedPreset: "vibe-max",
    description: "Shimmering teal-to-rose synth hooks & clean punch",
    keywords: ["electropop", "synthpop", "pop", "shimmer"],
  },
  {
    id: "bedroom-pop",
    name: "Bedroom Pop",
    category: "pop-rnb",
    primary: "#FB7185",
    secondary: "#FDBA74",
    accent: "#FEF3C7",
    glow: "#FB7185",
    recommendedPreset: "warm-analog",
    description: "Warm peach-coral intimacy & gentle tape charm",
    keywords: ["bedroom pop", "indie pop", "cozy", "peach", "coral"],
  },
  {
    id: "dream-pop",
    name: "Dream Pop",
    category: "pop-rnb",
    primary: "#6366F1",
    secondary: "#F472B6",
    accent: "#FCE7F3",
    glow: "#A78BFA",
    recommendedPreset: "cinematic",
    description: "Floating periwinkle-blush reverb & wide vocal bloom",
    keywords: ["dream pop", "ethereal", "reverb", "dreamy"],
  },
  {
    id: "alt-rnb",
    name: "Dark Alt-R&B",
    category: "pop-rnb",
    primary: "#581C87",
    secondary: "#BE185D",
    accent: "#F9A8D4",
    glow: "#9D174D",
    recommendedPreset: "midnight",
    description: "Midnight-berry nocturnal bass & intimate vocal air",
    keywords: ["alt rnb", "dark rnb", "trapsoul", "moody", "berry"],
  },
  {
    id: "funk-pop",
    name: "Funk Pop",
    category: "pop-rnb",
    primary: "#EA580C",
    secondary: "#FBBF24",
    accent: "#FEF08A",
    glow: "#F59E0B",
    recommendedPreset: "smart-beat",
    description: "Sunlit tangerine basslines & snappy brass accents",
    keywords: ["funk pop", "upbeat", "groove", "tangerine", "orange"],
  },

  // ── 7. ROCK, INDIE & METAL (12) ──
  {
    id: "alternative-rock",
    name: "Alternative Rock",
    category: "rock-metal",
    primary: "#C2410C",
    secondary: "#F97316",
    accent: "#FED7AA",
    glow: "#F97316",
    recommendedPreset: "rock-drive",
    description: "Fiery burnt-orange guitar crunch & driving drum punch",
    keywords: ["alt rock", "alternative", "rock", "guitar", "orange"],
  },
  {
    id: "indie-rock",
    name: "Indie Rock",
    category: "rock-metal",
    primary: "#0F766E",
    secondary: "#F59E0B",
    accent: "#FEF3C7",
    glow: "#14B8A6",
    recommendedPreset: "rock-drive",
    description: "Warm teal-amber jangly guitars & organic live energy",
    keywords: ["indie", "indie rock", "band", "live"],
  },
  {
    id: "classic-rock",
    name: "Classic Rock",
    category: "rock-metal",
    primary: "#B45309",
    secondary: "#EA580C",
    accent: "#FDE047",
    glow: "#EA580C",
    recommendedPreset: "warm-analog",
    description: "Tube-amp amber glow & timeless arena punch",
    keywords: ["classic rock", "70s", "80s rock", "guitar", "amber"],
  },
  {
    id: "hard-rock",
    name: "Hard Rock",
    category: "rock-metal",
    primary: "#B91C1C",
    secondary: "#EA580C",
    accent: "#FDBA74",
    glow: "#DC2626",
    recommendedPreset: "rock-drive",
    description: "Roaring scarlet-flame riffs & heavy tom slam",
    keywords: ["hard rock", "arena rock", "riff", "red", "orange"],
  },
  {
    id: "heavy-metal",
    name: "Heavy Metal",
    category: "rock-metal",
    primary: "#7F1D1D",
    secondary: "#DC2626",
    accent: "#E5E7EB",
    glow: "#B91C1C",
    recommendedPreset: "rock-drive",
    description: "Forged crimson-steel double kicks & razor guitar bite",
    keywords: ["metal", "heavy metal", "thrash", "shred", "crimson"],
  },
  {
    id: "metalcore",
    name: "Metalcore",
    category: "rock-metal",
    primary: "#991B1B",
    secondary: "#F43F5E",
    accent: "#E2E8F0",
    glow: "#E11D48",
    recommendedPreset: "hd-detail",
    description: "Surgical ruby-chrome breakdowns & tight low-mid clarity",
    keywords: ["metalcore", "djent", "breakdown", "scream", "metal"],
  },
  {
    id: "punk-rock",
    name: "Punk Rock",
    category: "rock-metal",
    primary: "#BE123C",
    secondary: "#FB7185",
    accent: "#FDE047",
    glow: "#F43F5E",
    recommendedPreset: "rock-drive",
    description: "Raw electric-crimson speed & high-energy attitude",
    keywords: ["punk", "pop punk", "skate", "fast", "raw"],
  },
  {
    id: "shoegaze",
    name: "Shoegaze",
    category: "rock-metal",
    primary: "#6D28D9",
    secondary: "#F472B6",
    accent: "#DDD6FE",
    glow: "#8B5CF6",
    recommendedPreset: "vibe-max",
    description: "Wall-of-sound orchid haze & lush fuzz guitar bloom",
    keywords: ["shoegaze", "fuzz", "wall of sound", "purple", "pink"],
  },
  {
    id: "post-rock",
    name: "Post-Rock",
    category: "rock-metal",
    primary: "#1E40AF",
    secondary: "#60A5FA",
    accent: "#F8FAFC",
    glow: "#3B82F6",
    recommendedPreset: "cinematic",
    description: "Atmospheric storm-blue crescendos & vast dynamics",
    keywords: ["post rock", "instrumental", "crescendo", "blue"],
  },
  {
    id: "garage-rock",
    name: "Garage Rock",
    category: "rock-metal",
    primary: "#D97706",
    secondary: "#EF4444",
    accent: "#FEF08A",
    glow: "#F97316",
    recommendedPreset: "rock-drive",
    description: "Gritty ember-orange overdrive & punchy live room",
    keywords: ["garage", "fuzz rock", "raw", "orange"],
  },
  {
    id: "psychedelic-rock",
    name: "Psychedelic Rock",
    category: "rock-metal",
    primary: "#7C3AED",
    secondary: "#10B981",
    accent: "#FDE047",
    glow: "#8B5CF6",
    recommendedPreset: "warm-analog",
    description: "Kaleidoscopic violet-emerald swirl & analog tape warmth",
    keywords: ["psychedelic", "psych", "trippy", "acid rock"],
  },
  {
    id: "grunge-90s",
    name: "90s Grunge",
    category: "rock-metal",
    primary: "#3F6212",
    secondary: "#84CC16",
    accent: "#ECFCCB",
    glow: "#65A30D",
    recommendedPreset: "rock-drive",
    description: "Seattle moss-olive distortion & thick midrange growl",
    keywords: ["grunge", "seattle", "90s", "olive", "green"],
  },

  // ── 8. JAZZ, SOUL & ACOUSTIC (10) ──
  {
    id: "smooth-jazz",
    name: "Smooth Jazz",
    category: "jazz-acoustic",
    primary: "#92400E",
    secondary: "#F59E0B",
    accent: "#FEF3C7",
    glow: "#F59E0B",
    recommendedPreset: "warm-analog",
    description: "Candlelit brass-amber warmth & silky saxophone tone",
    keywords: ["jazz", "smooth jazz", "sax", "saxophone", "amber"],
  },
  {
    id: "bebop-brass",
    name: "Classic Jazz & Swing",
    category: "jazz-acoustic",
    primary: "#A16207",
    secondary: "#FACC15",
    accent: "#FEF9C3",
    glow: "#EAB308",
    recommendedPreset: "studio-ref",
    description: "Crisp golden ride cymbals & transparent acoustic staging",
    keywords: ["bebop", "swing", "big band", "trumpet", "gold"],
  },
  {
    id: "classic-soul",
    name: "Classic Soul",
    category: "jazz-acoustic",
    primary: "#9A3412",
    secondary: "#FB923C",
    accent: "#FFEDD5",
    glow: "#F97316",
    recommendedPreset: "vinyl-soul",
    description: "Rich terracotta vocal soul & vintage analog glue",
    keywords: ["soul", "motown", "vintage", "vocal", "warm"],
  },
  {
    id: "acoustic-folk",
    name: "Acoustic Folk",
    category: "jazz-acoustic",
    primary: "#166534",
    secondary: "#4ADE80",
    accent: "#DCFCE7",
    glow: "#22C55E",
    recommendedPreset: "acoustic-wood",
    description: "Forest-pine guitar resonance & natural wood presence",
    keywords: ["acoustic", "folk", "guitar", "unplugged", "green"],
  },
  {
    id: "indie-folk",
    name: "Indie Folk",
    category: "jazz-acoustic",
    primary: "#0F766E",
    secondary: "#5EEAD4",
    accent: "#FEF3C7",
    glow: "#2DD4BF",
    recommendedPreset: "acoustic-wood",
    description: "Sage-meadow intimacy & airy acoustic fingerpicking",
    keywords: ["indie folk", "campfire", "singer songwriter", "sage"],
  },
  {
    id: "solo-piano",
    name: "Solo Piano",
    category: "jazz-acoustic",
    primary: "#475569",
    secondary: "#94A3B8",
    accent: "#F8FAFC",
    glow: "#94A3B8",
    recommendedPreset: "studio-ref",
    description: "Ivory-silver hammer articulation & pure dynamic decay",
    keywords: ["piano", "keys", "ivory", "classical piano", "silver"],
  },
  {
    id: "bossa-nova",
    name: "Bossa Nova",
    category: "jazz-acoustic",
    primary: "#0D9488",
    secondary: "#FBBF24",
    accent: "#FEF3C7",
    glow: "#14B8A6",
    recommendedPreset: "acoustic-wood",
    description: "Breezy Rio turquoise & warm sunlit nylon strings",
    keywords: ["bossa", "bossa nova", "cafe", "brazil", "nylon"],
  },
  {
    id: "blues-guitar",
    name: "Midnight Blues",
    category: "jazz-acoustic",
    primary: "#1E3A8A",
    secondary: "#60A5FA",
    accent: "#FDE68A",
    glow: "#2563EB",
    recommendedPreset: "warm-analog",
    description: "Deep indigo-gold guitar bends & expressive tube grit",
    keywords: ["blues", "electric blues", "guitar", "soulful", "blue"],
  },
  {
    id: "gospel-choir",
    name: "Gospel & Choir",
    category: "jazz-acoustic",
    primary: "#7E22CE",
    secondary: "#FBBF24",
    accent: "#FEF9C3",
    glow: "#D97706",
    recommendedPreset: "vocal-focus",
    description: "Radiant royal-gold harmonies & soaring vocal lift",
    keywords: ["gospel", "choir", "worship", "harmony", "gold"],
  },
  {
    id: "podcast-vocal",
    name: "Spoken & Vocal",
    category: "jazz-acoustic",
    primary: "#0F766E",
    secondary: "#38BDF8",
    accent: "#E0F2FE",
    glow: "#14B8A6",
    recommendedPreset: "podcast-clear",
    description: "Crystal speech articulation with zero low-end rumble",
    keywords: ["podcast", "speech", "voice", "audiobook", "acapella"],
  },

  // ── 9. CINEMATIC & ORCHESTRAL (10) ──
  {
    id: "epic-trailer",
    name: "Epic Cinematic",
    category: "cinematic",
    primary: "#1E40AF",
    secondary: "#38BDF8",
    accent: "#FDE047",
    glow: "#2563EB",
    recommendedPreset: "cinematic",
    description: "IMAX royal-blue brass swells & seismic sub impact",
    keywords: ["epic", "trailer", "cinematic", "orchestra", "hans zimmer"],
  },
  {
    id: "film-score",
    name: "Film Score",
    category: "cinematic",
    primary: "#312E81",
    secondary: "#6366F1",
    accent: "#C7D2FE",
    glow: "#6366F1",
    recommendedPreset: "cinematic",
    description: "Expansive indigo soundstage & emotional string depth",
    keywords: ["score", "soundtrack", "movie", "film", "indigo"],
  },
  {
    id: "neo-classical",
    name: "Neo-Classical",
    category: "cinematic",
    primary: "#334155",
    secondary: "#CBD5E1",
    accent: "#FFFFFF",
    glow: "#94A3B8",
    recommendedPreset: "studio-ref",
    description: "Moonlit silver-slate delicacy & wide concert hall air",
    keywords: ["classical", "neoclassical", "violin", "cello", "strings"],
  },
  {
    id: "symphonic-strings",
    name: "Symphonic Gold",
    category: "cinematic",
    primary: "#854D0E",
    secondary: "#EAB308",
    accent: "#FEF9C3",
    glow: "#CA8A04",
    recommendedPreset: "dynamic-lift",
    description: "Concert-hall bronze warmth & shimmering string overtones",
    keywords: ["symphony", "orchestral", "strings", "concert"],
  },
  {
    id: "dark-thriller",
    name: "Dark Thriller",
    category: "cinematic",
    primary: "#450A0A",
    secondary: "#991B1B",
    accent: "#F87171",
    glow: "#991B1B",
    recommendedPreset: "deep-bass",
    description: "Tense dark-crimson drones & ominous sub pulses",
    keywords: ["thriller", "horror", "dark score", "suspense"],
  },
  {
    id: "scifi-soundscape",
    name: "Sci-Fi Odyssey",
    category: "cinematic",
    primary: "#0E7490",
    secondary: "#38BDF8",
    accent: "#A5F3FC",
    glow: "#06B6D4",
    recommendedPreset: "cinematic",
    description: "Interstellar cyan pulses & wide zero-gravity stereo",
    keywords: ["sci-fi", "space", "interstellar", "soundscape", "cyan"],
  },
  {
    id: "anime-ost",
    name: "Anime OST",
    category: "cinematic",
    primary: "#DB2777",
    secondary: "#8B5CF6",
    accent: "#38BDF8",
    glow: "#A855F7",
    recommendedPreset: "vibe-max",
    description: "Dramatic sakura-to-violet swells & vivid high-energy clarity",
    keywords: ["anime", "ost", "opening", "j-rock", "sakura"],
  },
  {
    id: "boss-battle",
    name: "Game Boss Battle",
    category: "cinematic",
    primary: "#B91C1C",
    secondary: "#F97316",
    accent: "#FDE047",
    glow: "#EF4444",
    recommendedPreset: "club-drop",
    description: "Adrenaline crimson-gold percussion & massive dramatic punch",
    keywords: ["boss", "gaming", "video game", "vgm", "battle"],
  },
  {
    id: "fantasy-aurora",
    name: "Fantasy Aurora",
    category: "cinematic",
    primary: "#065F46",
    secondary: "#2DD4BF",
    accent: "#A78BFA",
    glow: "#14B8A6",
    recommendedPreset: "cinematic",
    description: "Northern-lights emerald & ethereal choir shimmer",
    keywords: ["fantasy", "aurora", "rpg", "magical", "emerald"],
  },
  {
    id: "minimal-cinema",
    name: "Minimalist Cinema",
    category: "cinematic",
    primary: "#1E293B",
    secondary: "#64748B",
    accent: "#E2E8F0",
    glow: "#64748B",
    recommendedPreset: "studio-ref",
    description: "Clean monochrome obsidian balance & ultra-pure transients",
    keywords: ["minimal", "minimalist", "monochrome", "clean"],
  },

  // ── 10. GLOBAL & REGIONAL (10) ──
  {
    id: "bollywood-dance",
    name: "Bollywood Party",
    category: "global",
    primary: "#D97706",
    secondary: "#EC4899",
    accent: "#FDE047",
    glow: "#F59E0B",
    recommendedPreset: "festival",
    description: "Festive saffron-magenta dhol punch & vibrant hooks",
    keywords: ["bollywood", "hindi", "desi", "dhol", "party"],
  },
  {
    id: "hindi-melodic",
    name: "Bollywood Romantic",
    category: "global",
    primary: "#9D174D",
    secondary: "#FB7185",
    accent: "#FDE68A",
    glow: "#F43F5E",
    recommendedPreset: "vocal-focus",
    description: "Warm rose-gold vocal intimacy & lush string backing",
    keywords: ["arijit", "romantic", "hindi", "bollywood", "love", "sufi"],
  },
  {
    id: "punjabi-bass",
    name: "Punjabi Bass",
    category: "global",
    primary: "#B45309",
    secondary: "#EF4444",
    accent: "#FDE047",
    glow: "#EA580C",
    recommendedPreset: "car-audio",
    description: "Heavy fire-gold 808s, crisp dhol snap & bold vocals",
    keywords: ["punjabi", "bhangra", "sidhu", "diljit", "ap dhillon"],
  },
  {
    id: "kpop-neon",
    name: "K-Pop Neon",
    category: "global",
    primary: "#9333EA",
    secondary: "#EC4899",
    accent: "#67E8F9",
    glow: "#EC4899",
    recommendedPreset: "bright-pop",
    description: "Ultra-polished Seoul neon-pink punch & crisp vocal shine",
    keywords: ["kpop", "k-pop", "korean", "seoul", "idol"],
  },
  {
    id: "city-pop",
    name: "J-Pop / City Pop",
    category: "global",
    primary: "#0284C7",
    secondary: "#F472B6",
    accent: "#FEF08A",
    glow: "#38BDF8",
    recommendedPreset: "crisp-air",
    description: "Tokyo twilight sky-blue & sparkling neon coral groove",
    keywords: ["jpop", "j-pop", "city pop", "japanese", "tokyo"],
  },
  {
    id: "afrobeats-gold",
    name: "Afrobeats",
    category: "global",
    primary: "#15803D",
    secondary: "#F59E0B",
    accent: "#FEF08A",
    glow: "#F59E0B",
    recommendedPreset: "smart-beat",
    description: "Sun-soaked emerald-gold log drums & infectious bounce",
    keywords: ["afrobeats", "afro", "afropop", "lagos", "burna"],
  },
  {
    id: "amapiano-groove",
    name: "Amapiano",
    category: "global",
    primary: "#B45309",
    secondary: "#FBBF24",
    accent: "#6EE7B7",
    glow: "#F59E0B",
    recommendedPreset: "deep-bass",
    description: "Deep log-drum bass weight with warm golden keys",
    keywords: ["amapiano", "log drum", "south africa", "piano"],
  },
  {
    id: "reggaeton-fuego",
    name: "Reggaeton Fuego",
    category: "global",
    primary: "#DC2626",
    secondary: "#F97316",
    accent: "#FDE047",
    glow: "#F97316",
    recommendedPreset: "club-drop",
    description: "Fiery perreo dembow bass & blazing sunset energy",
    keywords: ["reggaeton", "latin", "dembow", "perreo", "spanish"],
  },
  {
    id: "latin-tropical",
    name: "Latin Salsa & Tropical",
    category: "global",
    primary: "#0D9488",
    secondary: "#FB923C",
    accent: "#FEF08A",
    glow: "#14B8A6",
    recommendedPreset: "bright-pop",
    description: "Vibrant Caribbean turquoise & brassy sunset rhythm",
    keywords: ["salsa", "bachata", "tropical", "cumbia", "latin"],
  },
  {
    id: "desert-oud",
    name: "Arabic / Desert Fusion",
    category: "global",
    primary: "#9A3412",
    secondary: "#D97706",
    accent: "#FDE68A",
    glow: "#D97706",
    recommendedPreset: "warm-analog",
    description: "Sands-of-gold oud warmth & resonant darbuka snap",
    keywords: ["arabic", "oud", "middle eastern", "desert", "oriental"],
  },
];

export const SONG_TYPE_MAP: Record<string, SongTypePalette> = Object.fromEntries(
  SONG_TYPE_PALETTES.map((p) => [p.id, p])
);

export function getSongTypeById(id?: string | null): SongTypePalette | null {
  if (!id) return null;
  return SONG_TYPE_MAP[id] || null;
}

/**
 * Automatically detects the best Song Type color palette for a track from
 * metadata keywords (e.g., "Phonk" -> Drift Phonk crimson red, "Chill"/"Lo-Fi" -> Chill Vibes light blue)
 * and falls back smoothly to acoustic features (BPM, energy, bass ratio, feelingMood).
 */
export function detectSongTypeForTrack(
  analysis?: SongAnalysis | null,
  metadata?: Partial<TrackMetadata> | null
): SongTypePalette {
  const haystack = [
    metadata?.genre,
    metadata?.title,
    metadata?.artist,
    metadata?.album,
    analysis?.aiSummary,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (haystack.length > 0) {
    // Explicit high-priority genre matches first
    if (haystack.includes("brazilian phonk") || haystack.includes("montagem")) {
      return SONG_TYPE_MAP["brazilian-phonk"];
    }
    if (haystack.includes("phonk")) {
      return SONG_TYPE_MAP["drift-phonk"];
    }
    if (haystack.includes("lo-fi") || haystack.includes("lofi")) {
      return SONG_TYPE_MAP["lofi-study"];
    }
    if (haystack.includes("chill")) {
      return SONG_TYPE_MAP["chill-vibes"];
    }

    // Score remaining palettes by keyword hits
    let bestMatch: SongTypePalette | null = null;
    let bestScore = 0;
    for (const p of SONG_TYPE_PALETTES) {
      let score = 0;
      const nameLower = p.name.toLowerCase();
      if (haystack.includes(nameLower)) {
        score += 6;
      }
      for (const kw of p.keywords) {
        if (kw.length >= 3 && haystack.includes(kw)) {
          score += kw.length >= 6 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestMatch = p;
      }
    }
    if (bestMatch && bestScore >= 2) {
      return bestMatch;
    }
  }

  // Acoustic fallback when metadata has no genre clue
  const mood: FeelingMood = analysis?.feelingMood || "euphoric";
  const bpm = analysis?.bpm ?? 120;
  const energy = analysis?.energy ?? 0.6;
  const sub = analysis?.subEnergyRatio ?? 0.25;

  if (mood === "bass-heavy") {
    if (bpm >= 128 && energy >= 0.72) return SONG_TYPE_MAP["drift-phonk"];
    if (sub >= 0.34) return SONG_TYPE_MAP["modern-trap"];
    return SONG_TYPE_MAP["dubstep-voltage"];
  }
  if (mood === "warm-chill") {
    if (bpm <= 98 || energy < 0.48) return SONG_TYPE_MAP["chill-vibes"];
    return SONG_TYPE_MAP["light-blue-chill"];
  }
  if (mood === "electric") {
    if (bpm >= 160) return SONG_TYPE_MAP["drum-and-bass"];
    if (bpm >= 122 && bpm <= 134) return SONG_TYPE_MAP["melodic-techno"];
    return SONG_TYPE_MAP["outrun-synthwave"];
  }
  if (mood === "cinematic") {
    return SONG_TYPE_MAP["epic-trailer"];
  }
  if (mood === "bright-pop") {
    return SONG_TYPE_MAP["modern-pop"];
  }
  return SONG_TYPE_MAP["progressive-house"];
}

export function resolveSongTypePalette(
  customSongTypeId?: string | null,
  analysis?: SongAnalysis | null,
  metadata?: Partial<TrackMetadata> | null
): { palette: SongTypePalette; isCustom: boolean } {
  const custom = getSongTypeById(customSongTypeId);
  if (custom) {
    return { palette: custom, isCustom: true };
  }
  return {
    palette: detectSongTypeForTrack(analysis, metadata),
    isCustom: false,
  };
}

export function filterSongTypePalettes(
  query: string,
  category: SongTypeCategory | "all"
): SongTypePalette[] {
  const clean = query.trim().toLowerCase();
  return SONG_TYPE_PALETTES.filter((palette) => {
    if (category !== "all" && palette.category !== category) return false;
    if (!clean) return true;
    const searchable = [
      palette.name,
      palette.description,
      palette.category,
      ...palette.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(clean);
  });
}

/**
 * Pure beat-reactive pulse intensity calculator [0..1].
 * Driven by analyzed `beatTimestamps` (with clean BPM fallback if empty).
 * Sharp 25ms rise on each beat followed by smooth exponential decay (~165ms tau).
 */
export function computeBeatPulseIntensity(
  currentTimeSec: number,
  beatTimestamps: number[] | undefined | null,
  isPlaying: boolean,
  bpm = 120
): number {
  if (!isPlaying || !Number.isFinite(currentTimeSec) || currentTimeSec < 0) {
    return 0;
  }

  const beats = beatTimestamps || [];
  let deltaSinceBeat = Number.POSITIVE_INFINITY;

  if (beats.length > 0) {
    // Binary search for the latest beat <= currentTimeSec + 0.025 (25ms pre-attack window)
    let lo = 0;
    let hi = beats.length - 1;
    let idx = -1;
    const lookahead = currentTimeSec + 0.025;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid] <= lookahead) {
        idx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    if (idx >= 0) {
      const diff = currentTimeSec - beats[idx];
      if (diff >= -0.025 && diff < 0) {
        // Pre-attack linear ramp up right into the beat transient
        return Number(((0.025 + diff) / 0.025).toFixed(4));
      }
      if (diff >= 0) {
        deltaSinceBeat = diff;
      }
    }
  } else if (bpm > 30 && bpm < 260) {
    const period = 60 / bpm;
    deltaSinceBeat = currentTimeSec % period;
  }

  if (!Number.isFinite(deltaSinceBeat) || deltaSinceBeat < 0 || deltaSinceBeat > 0.75) {
    return 0;
  }

  const pulse = Math.exp(-deltaSinceBeat / 0.165);
  return pulse < 0.01 ? 0 : Number(Math.min(1, pulse).toFixed(4));
}

/**
 * Builds a clear, track-specific Recommended Song Enhancer plan combining
 * the track's acoustic measurements and the active/detected Song Type.
 */
export function buildEnhancerRecommendation(
  analysis?: SongAnalysis | null,
  palette?: SongTypePalette | null,
  isCustomSongType = false
): EnhancerRecommendation {
  const recommendedId: PresetName =
    isCustomSongType && palette
      ? palette.recommendedPreset
      : analysis?.recommendedPreset && analysis.recommendedPreset in PRESET_CONFIGS
      ? analysis.recommendedPreset
      : palette?.recommendedPreset || "auto";

  const cfg = PRESET_CONFIGS[recommendedId] || PRESET_CONFIGS.auto;

  const highlights: string[] = [];
  if (cfg.subDb >= 2.5 || cfg.bassDb >= 2.5) {
    highlights.push(
      `Reinforces sub & punch (+${cfg.subDb} dB @ 52 Hz) with 120 Hz mono phase lock`
    );
  } else if (cfg.subDb < 0) {
    highlights.push(
      `Cleans excess low-end rumble (${cfg.subDb} dB sub) for crisp mix headroom`
    );
  } else {
    highlights.push(
      `Balanced low-end foundation (+${cfg.subDb} dB sub, +${cfg.bassDb} dB punch)`
    );
  }

  if (cfg.clarityDb >= 2.0) {
    highlights.push(
      `Lifts vocal & instrument articulation (+${cfg.clarityDb} dB @ 2.2 kHz)`
    );
  } else if (cfg.warmthDb >= 1.2) {
    highlights.push(
      `Adds warm analog body (+${cfg.warmthDb} dB @ 260 Hz) with zero harshness`
    );
  } else {
    highlights.push(
      `Sculpts midrange clarity while reducing low-mid boxiness automatically`
    );
  }

  if (cfg.stereoWidth >= 1.25) {
    highlights.push(
      `Expands M/S stereo soundstage (${cfg.stereoWidth.toFixed(2)}×) with -0.35 dBFS true-peak safety`
    );
  } else {
    highlights.push(
      `Focused stereo glue (${cfg.stereoWidth.toFixed(2)}× width) & distortion-free limiting`
    );
  }

  let reason: string;
  if (isCustomSongType && palette) {
    reason = `Matched to ${palette.name}: ${cfg.description}.`;
  } else if (analysis?.enhancementReason) {
    reason = analysis.enhancementReason.replace(/\s*\(?\d+\s*BPM\)?/gi, "").trim();
  } else if (analysis) {
    const bassNote =
      analysis.subEnergyRatio < 0.2
        ? "light sub-bass energy"
        : analysis.subEnergyRatio > 0.34
        ? "heavy sub-bass weight"
        : "balanced low-end weight";
    const airNote =
      analysis.highEnergyRatio < 0.14
        ? "rolled-off upper air"
        : "crisp treble extension";
    reason = `Detected ${bassNote} and ${airNote}. ${cfg.label} optimizes transient punch and tonal balance without clipping.`;
  } else {
    reason = `${cfg.label}: ${cfg.description}.`;
  }

  const sourceLabel = palette
    ? `${isCustomSongType ? "Custom Type" : "Detected"}: ${palette.name}`
    : "Smart Acoustic Match";

  return {
    presetId: recommendedId,
    presetLabel: cfg.label,
    reason,
    highlights,
    sourceLabel,
  };
}

/**
 * Curated high-contrast color palettes cycled automatically by the Zen Mode
 * 'Theme Cycle' button without needing to open SongTypePicker.
 */
export const ZEN_THEME_CYCLE_IDS: readonly string[] = [
  "progressive-house",
  "drift-phonk",
  "light-blue-chill",
  "outrun-synthwave",
  "chillhop-teal",
  "melodic-techno",
  "afrobeats-gold",
  "ice-ambient",
  "kpop-neon",
  "acid-techno",
  "fantasy-aurora",
  "brazilian-phonk",
  "ocean-chill",
  "future-bass",
  "drum-and-bass",
  "epic-trailer",
];

/**
 * Returns the next palette ID in the curated Zen Theme Cycle sequence.
 * Always advances to a different palette than `currentPaletteId`.
 */
export function getNextCyclePaletteId(currentPaletteId?: string | null): string {
  const validCycle = ZEN_THEME_CYCLE_IDS.filter((id) => id in SONG_TYPE_MAP);
  if (validCycle.length === 0) {
    return SONG_TYPE_PALETTES[0].id;
  }
  const idx = currentPaletteId ? validCycle.indexOf(currentPaletteId) : -1;
  if (idx === -1) {
    return validCycle[0] === currentPaletteId && validCycle.length > 1
      ? validCycle[1]
      : validCycle[0];
  }
  return validCycle[(idx + 1) % validCycle.length];
}

export interface VibeAuraMotion {
  scale: number;
  secondaryScale: number;
  opacity: number;
  secondaryOpacity: number;
  borderAlpha: number;
  glowPx: number;
}

/**
 * Computes beat-reactive ambient color expansion & low-energy contraction.
 * - Quiet / low-energy moments visibly SHRINK inward (scale ~0.64–0.74, tight dim aura)
 * - Beat transients & high-energy surges visibly EXPAND outward (scale ~1.06–1.44, rich border halo)
 * - Paused rests in a calm, compact equilibrium (scale ~0.78)
 */
export function computeVibeAuraMotion(
  audioEnergy: number,
  beatPulse: number,
  isPlaying: boolean
): VibeAuraMotion {
  const energy = Math.max(0, Math.min(1, Number.isFinite(audioEnergy) ? audioEnergy : 0));
  const beat = Math.max(0, Math.min(1, Number.isFinite(beatPulse) ? beatPulse : 0));

  if (!isPlaying) {
    return {
      scale: 0.78,
      secondaryScale: 0.76,
      opacity: 0.14,
      secondaryOpacity: 0.1,
      borderAlpha: 0.28,
      glowPx: 14,
    };
  }

  const kinetic = Math.max(0, Math.min(1, energy * 0.52 + beat * 0.68));
  const scale = 0.64 + kinetic * 0.8;
  const secondaryScale = 0.62 + kinetic * 0.74;
  const opacity = 0.08 + kinetic * 0.44;
  const secondaryOpacity = 0.06 + kinetic * 0.34;
  const borderAlpha = 0.18 + kinetic * 0.72;
  const glowPx = 8 + kinetic * 44;

  return {
    scale: Number(scale.toFixed(4)),
    secondaryScale: Number(secondaryScale.toFixed(4)),
    opacity: Number(opacity.toFixed(4)),
    secondaryOpacity: Number(secondaryOpacity.toFixed(4)),
    borderAlpha: Number(borderAlpha.toFixed(4)),
    glowPx: Number(glowPx.toFixed(2)),
  };
}


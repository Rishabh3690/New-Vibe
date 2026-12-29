import { FeelingMood, Track } from "./types";

export type LibrarySortOption = "newest" | "title" | "bpm" | "energy";

export interface FeelingMoodMeta {
  id: FeelingMood;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}

export const FEELING_MOOD_ORDER: FeelingMood[] = [
  "euphoric",
  "bass-heavy",
  "electric",
  "warm-chill",
  "cinematic",
  "bright-pop",
];

export const FEELING_MOOD_META: Record<FeelingMood, FeelingMoodMeta> = {
  euphoric: {
    id: "euphoric",
    label: "Euphoric",
    shortLabel: "Euphoric",
    color: "#14B8A6",
    description: "Uplifting energy with balanced harmonics and wide punch",
  },
  "bass-heavy": {
    id: "bass-heavy",
    label: "Bass-Heavy",
    shortLabel: "Bass-Heavy",
    color: "#F59E0B",
    description: "Deep sub-bass weight and hard-hitting low-end transients",
  },
  electric: {
    id: "electric",
    label: "Electric",
    shortLabel: "Electric",
    color: "#38BDF8",
    description: "Crisp synthetic drive, sharp transients, and high tempo",
  },
  "warm-chill": {
    id: "warm-chill",
    label: "Warm Chill",
    shortLabel: "Warm Chill",
    color: "#FB923C",
    description: "Relaxed groove with smooth analog mids and gentle dynamics",
  },
  cinematic: {
    id: "cinematic",
    label: "Cinematic",
    shortLabel: "Cinematic",
    color: "#A78BFA",
    description: "Wide dynamic range with expressive quiet-to-loud sweeps",
  },
  "bright-pop": {
    id: "bright-pop",
    label: "Bright Pop",
    shortLabel: "Bright Pop",
    color: "#34D399",
    description: "Forward vocal presence, sparkling air, and upbeat pulse",
  },
};

export function getMoodMeta(mood: FeelingMood | undefined): FeelingMoodMeta {
  if (mood && mood in FEELING_MOOD_META) {
    return FEELING_MOOD_META[mood];
  }
  return FEELING_MOOD_META.euphoric;
}

export function toggleMoodInSelection(
  current: FeelingMood[],
  mood: FeelingMood
): FeelingMood[] {
  if (current.includes(mood)) {
    return current.filter((m) => m !== mood);
  }
  return [...current, mood];
}

export function countTracksByMood(tracks: Track[]): Record<FeelingMood, number> {
  const counts: Record<FeelingMood, number> = {
    euphoric: 0,
    "bass-heavy": 0,
    electric: 0,
    "warm-chill": 0,
    cinematic: 0,
    "bright-pop": 0,
  };
  for (const track of tracks) {
    const mood = track.analysis?.feelingMood || "euphoric";
    if (mood in counts) {
      counts[mood] += 1;
    } else {
      counts.euphoric += 1;
    }
  }
  return counts;
}

export interface LibraryFilterOptions {
  searchQuery?: string;
  selectedMoods?: FeelingMood[];
  sortBy?: LibrarySortOption;
}

export function filterTracksByLibraryCriteria(
  tracks: Track[],
  options: LibraryFilterOptions
): Track[] {
  const query = (options.searchQuery || "").trim().toLowerCase();
  const moods = options.selectedMoods || [];
  const sortBy = options.sortBy || "newest";

  let result = tracks;

  if (moods.length > 0) {
    const moodSet = new Set(moods);
    result = result.filter((t) =>
      moodSet.has(t.analysis?.feelingMood || "euphoric")
    );
  }

  if (query) {
    result = result.filter((t) => {
      const title = (t.metadata?.title || t.name || "").toLowerCase();
      const artist = (t.metadata?.artist || "").toLowerCase();
      const album = (t.metadata?.album || "").toLowerCase();
      const key = (t.analysis?.key || "").toLowerCase();
      const moodMeta = getMoodMeta(t.analysis?.feelingMood);
      return (
        title.includes(query) ||
        artist.includes(query) ||
        album.includes(query) ||
        key.includes(query) ||
        moodMeta.label.toLowerCase().includes(query) ||
        moodMeta.id.includes(query)
      );
    });
  }

  const sorted = [...result];
  switch (sortBy) {
    case "title":
      sorted.sort((a, b) =>
        (a.metadata?.title || a.name || "").localeCompare(
          b.metadata?.title || b.name || ""
        )
      );
      break;
    case "bpm":
      sorted.sort((a, b) => (b.analysis?.bpm || 0) - (a.analysis?.bpm || 0));
      break;
    case "energy":
      sorted.sort(
        (a, b) => (b.analysis?.energy || 0) - (a.analysis?.energy || 0)
      );
      break;
    case "newest":
    default:
      // Keep insertion/playlist order for newest when inside a playlist, or createdAt desc
      break;
  }

  return sorted;
}

export function reorderArrayItems<T>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function shuffleArrayItems<T>(items: T[], rng = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function computeTotalDurationSec(tracks: Track[]): number {
  return tracks.reduce((sum, t) => sum + (Number.isFinite(t.duration) ? t.duration : 0), 0);
}

/**
 * Builds a true Fisher-Yates shuffled playback deck for Zen Mode.
 * Deduplicates IDs and guarantees the first element is not `currentTrackId`
 * whenever at least 2 distinct tracks exist.
 */
export function buildZenShuffleDeck(
  trackIds: string[],
  currentTrackId: string | null,
  rng: () => number = Math.random
): string[] {
  const unique = Array.from(new Set(trackIds.filter(Boolean)));
  if (unique.length <= 1) return unique;

  const others = currentTrackId
    ? unique.filter((id) => id !== currentTrackId)
    : unique;
  const shuffledOthers = shuffleArrayItems(others, rng);

  if (currentTrackId && unique.includes(currentTrackId)) {
    // Append currentTrackId at the end so a full cycle plays every other track first
    return [...shuffledOthers, currentTrackId];
  }
  return shuffledOthers;
}

/**
 * Draws the next valid shuffled track for Zen Mode.
 * Filters stale IDs, avoids immediate back-to-back repeat when 2+ tracks exist,
 * and seamlessly refills a fresh Fisher-Yates deck once exhausted.
 */
export function popNextZenShuffleTrack(
  deck: string[],
  poolIds: string[],
  currentTrackId: string | null,
  rng: () => number = Math.random
): { nextTrackId: string | null; remainingDeck: string[] } {
  const uniquePool = Array.from(new Set(poolIds.filter(Boolean)));
  if (uniquePool.length === 0) {
    return { nextTrackId: null, remainingDeck: [] };
  }
  if (uniquePool.length === 1) {
    return { nextTrackId: uniquePool[0], remainingDeck: [] };
  }

  const validSet = new Set(uniquePool);
  const cleanedDeck = deck.filter((id) => validSet.has(id));

  if (cleanedDeck.length > 0) {
    const [head, ...rest] = cleanedDeck;
    if (head !== currentTrackId) {
      return { nextTrackId: head, remainingDeck: rest };
    }
    if (rest.length > 0) {
      const [second, ...tail] = rest;
      return { nextTrackId: second, remainingDeck: [...tail, head] };
    }
  }

  const freshDeck = buildZenShuffleDeck(uniquePool, currentTrackId, rng);
  const [nextTrackId, ...remainingDeck] = freshDeck;
  return { nextTrackId: nextTrackId || null, remainingDeck };
}


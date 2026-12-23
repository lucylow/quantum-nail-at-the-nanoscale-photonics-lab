import {
  FINGER_IDS,
  NANO_INGREDIENTS,
  NAIL_FINISHES,
  NAIL_SHAPES,
  COATINGS,
  NAIL_COLORS,
  PHOTONICS_MISSIONS,
  type NailConfig,
  type SavedDesign,
  type SavedExperiment,
  type StudioState,
} from "@/data/nanoData";

const KEYS = {
  theme: "nano-nails-theme",
  designs: "nano-nails-lookbook",
  favorites: "nano-nails-favorites",
  missions: "nano-nails-missions",
  experiments: "nano-nails-experiments",
  activeEdit: "nano-nails-active-edit",
  studioGuideSeen: "nano-nails-studio-guide-seen",
  studioDraft: "nano-nails-studio-draft",
} as const;

const fingerIds = new Set(FINGER_IDS.map((finger) => finger.id));
const colorIds = new Set(NAIL_COLORS.map((color) => color.id));
const finishIds = new Set(NAIL_FINISHES.map((finish) => finish.id));
const coatingIds = new Set(COATINGS.map((coating) => coating.id));
const ingredientIds = new Set(NANO_INGREDIENTS.map((ingredient) => ingredient.id));
const missionIds = new Set(["optical-lock", ...PHOTONICS_MISSIONS.map((mission) => mission.id)]);

export const MISSIONS_UPDATED_EVENT = "nano-missions-updated";
export const MISSIONS_STORAGE_KEY = KEYS.missions;
export const THEME_STORAGE_KEY = KEYS.theme;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function isDateString(value: unknown): value is string {
  return isNonEmptyString(value) && Number.isFinite(Date.parse(value));
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const ids = new Set<string>();
  return items.filter((item) => {
    if (ids.has(item.id)) return false;
    ids.add(item.id);
    return true;
  });
}

function isNailConfig(value: unknown): value is NailConfig {
  if (!value || typeof value !== "object") return false;
  const config = value as Partial<NailConfig>;
  return (
    typeof config.colorId === "string" &&
    colorIds.has(config.colorId) &&
    typeof config.finish === "string" &&
    finishIds.has(config.finish) &&
    typeof config.coating === "string" &&
    coatingIds.has(config.coating) &&
    isFiniteInRange(config.coatingThickness, 10, 500) &&
    isFiniteInRange(config.particleSize, 5, 200)
  );
}

function isExperimentItem(value: unknown): value is { materialId: string; ratio: number } {
  if (!value || typeof value !== "object") return false;
  const item = value as { materialId?: unknown; ratio?: unknown };
  return (
    typeof item.materialId === "string" &&
    ingredientIds.has(item.materialId) &&
    isFiniteInRange(item.ratio, 0, Number.MAX_VALUE)
  );
}

function isStudioState(value: unknown): value is StudioState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<StudioState>;
  if (
    typeof state.shape !== "string" ||
    !NAIL_SHAPES.some((shape) => shape.id === state.shape) ||
    !isFiniteInRange(state.length, 10, 100) ||
    !state.nails ||
    typeof state.nails !== "object"
  ) {
    return false;
  }

  const nails = state.nails as Record<string, unknown>;
  return (
    FINGER_IDS.every(({ id }) => isNailConfig(nails[id])) &&
    Object.keys(nails).every((id) => fingerIds.has(id))
  );
}

function isSavedDesign(value: unknown): value is SavedDesign {
  if (!value || typeof value !== "object") return false;
  const design = value as Partial<SavedDesign>;
  return (
    isNonEmptyString(design.id) &&
    isNonEmptyString(design.name) &&
    isDateString(design.createdAt) &&
    isStudioState(design.state)
  );
}

function isSavedExperiment(value: unknown): value is SavedExperiment {
  if (!value || typeof value !== "object") return false;
  const experiment = value as Partial<SavedExperiment>;
  return (
    isNonEmptyString(experiment.id) &&
    isNonEmptyString(experiment.name) &&
    isDateString(experiment.createdAt) &&
    isNonEmptyString(experiment.summary) &&
    isNonEmptyString(experiment.swatchGradient) &&
    Array.isArray(experiment.items) &&
    experiment.items.length > 0 &&
    experiment.items.every(isExperimentItem) &&
    new Set(experiment.items.map((item) => item.materialId)).size === experiment.items.length &&
    experiment.items.some((item) => item.ratio > 0)
  );
}

export type ThemeMode = "cozy" | "lab";

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Ignore storage quota errors in mock mode
    return false;
  }
}

function safeRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors in private or restricted browsing modes
  }
}

export const readTheme = (): ThemeMode => {
  const stored = safeRead<unknown>(KEYS.theme, "cozy");
  return stored === "lab" || stored === "cozy" ? stored : "cozy";
};
export const writeTheme = (mode: ThemeMode): void => {
  if (mode === "lab" || mode === "cozy") safeWrite(KEYS.theme, mode);
};

export const readDesigns = (): SavedDesign[] => {
  const stored = safeRead<unknown>(KEYS.designs, []);
  return Array.isArray(stored) ? uniqueById(stored.filter(isSavedDesign)) : [];
};
export const writeDesigns = (designs: SavedDesign[]): void => {
  safeWrite(KEYS.designs, Array.isArray(designs) ? uniqueById(designs.filter(isSavedDesign)) : []);
};

export const readFavorites = (): string[] => {
  const stored = safeRead<unknown>(KEYS.favorites, ["nano-pearl", "opal-particles"]);
  return Array.isArray(stored)
    ? Array.from(
        new Set(
          stored.filter((id): id is string => typeof id === "string" && ingredientIds.has(id)),
        ),
      )
    : [];
};
export const writeFavorites = (ids: string[]): void => {
  safeWrite(
    KEYS.favorites,
    Array.isArray(ids) ? Array.from(new Set(ids.filter((id) => ingredientIds.has(id)))) : [],
  );
};

export const readCompletedMissions = (): string[] => {
  const stored = safeRead<unknown>(KEYS.missions, []);
  return Array.isArray(stored)
    ? Array.from(
        new Set(stored.filter((id): id is string => typeof id === "string" && missionIds.has(id))),
      )
    : [];
};
export const writeCompletedMissions = (ids: string[]): void => {
  const saved = safeWrite(
    KEYS.missions,
    Array.isArray(ids) ? Array.from(new Set(ids.filter((id) => missionIds.has(id)))) : [],
  );
  if (saved) window.dispatchEvent(new CustomEvent(MISSIONS_UPDATED_EVENT));
};

export const readExperiments = (): SavedExperiment[] => {
  const stored = safeRead<unknown>(KEYS.experiments, []);
  return Array.isArray(stored) ? uniqueById(stored.filter(isSavedExperiment)) : [];
};
export const writeExperiments = (exps: SavedExperiment[]): void => {
  safeWrite(
    KEYS.experiments,
    Array.isArray(exps) ? uniqueById(exps.filter(isSavedExperiment)) : [],
  );
};

export const readStudioGuideSeen = (): boolean => {
  const stored = safeRead<unknown>(KEYS.studioGuideSeen, false);
  return typeof stored === "boolean" ? stored : false;
};
export const writeStudioGuideSeen = (seen: boolean): void => {
  if (typeof seen === "boolean") safeWrite(KEYS.studioGuideSeen, seen);
};

export const readStudioDraft = (): StudioState | null => {
  const stored = safeRead<unknown>(KEYS.studioDraft, null);
  return isStudioState(stored) ? stored : null;
};
export const writeStudioDraft = (state: StudioState): void => {
  if (isStudioState(state)) {
    safeWrite(KEYS.studioDraft, state);
  } else {
    safeRemove(KEYS.studioDraft);
  }
};
export const clearStudioDraft = (): void => {
  safeRemove(KEYS.studioDraft);
};

export const setPendingStudioDesign = (design: SavedDesign | null): void => {
  if (!design) {
    safeRemove(KEYS.activeEdit);
    return;
  }
  if (isSavedDesign(design)) {
    safeWrite(KEYS.activeEdit, design);
  } else {
    safeRemove(KEYS.activeEdit);
  }
};

export const consumePendingStudioDesign = (): SavedDesign | null => {
  const found = safeRead<unknown>(KEYS.activeEdit, null);
  if (found) safeRemove(KEYS.activeEdit);
  return isSavedDesign(found) ? found : null;
};

import { NAIL_COLORS } from "@/data/nanoData";
import { normalizeFiniteNumber } from "@/lib/numberNormalization";

const MIN_NAIL_LENGTH_PCT = 10;
const MAX_NAIL_LENGTH_PCT = 100;
const DEFAULT_NAIL_LENGTH_PCT = 62;
const DEFAULT_MATERIAL_COLORS = ["#E9D5FF", "#FBCFE8", "#A5F3FC"] as const;
const MIN_COATING_THICKNESS_NM = 10;
const MAX_COATING_THICKNESS_NM = 500;
const DEFAULT_COATING_THICKNESS_NM = 10;
const MIN_PARTICLE_SIZE_NM = 5;
const MAX_PARTICLE_SIZE_NM = 200;
const DEFAULT_PARTICLE_SIZE_NM = 80;
const HEX_COLOR_PATTERN = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i;

export function sanitizeSvgIdPart(value: unknown, fallback: string): string {
  const sanitized = typeof value === "string" ? value.replace(/[^a-zA-Z0-9_-]/g, "") : "";
  if (sanitized) return sanitized;

  const sanitizedFallback =
    typeof fallback === "string" ? fallback.replace(/[^a-zA-Z0-9_-]/g, "") : "";
  return sanitizedFallback || "id";
}

export function getSafeSvgColor(value: unknown, fallback: string): string {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (HEX_COLOR_PATTERN.test(normalized)) return normalized;
  return HEX_COLOR_PATTERN.test(fallback) ? fallback : "#000000";
}

export function getSafeMaterialColors(value: unknown): [string, string, string] {
  const colors = Array.isArray(value) ? value : [];
  return [
    getSafeSvgColor(colors[0], DEFAULT_MATERIAL_COLORS[0]),
    getSafeSvgColor(colors[1], DEFAULT_MATERIAL_COLORS[1]),
    getSafeSvgColor(colors[2], DEFAULT_MATERIAL_COLORS[2]),
  ];
}

export function getColorById(id: unknown) {
  const normalizedId = typeof id === "string" ? id.trim() : id;
  return NAIL_COLORS.find((color) => color.id === normalizedId) ?? NAIL_COLORS[0]!;
}

export function normalizeNailLength(lengthPct: unknown): number {
  return normalizeFiniteNumber(
    lengthPct,
    MIN_NAIL_LENGTH_PCT,
    MAX_NAIL_LENGTH_PCT,
    DEFAULT_NAIL_LENGTH_PCT,
  );
}

export function normalizeCoatingThickness(value: unknown): number {
  return normalizeFiniteNumber(
    value,
    MIN_COATING_THICKNESS_NM,
    MAX_COATING_THICKNESS_NM,
    DEFAULT_COATING_THICKNESS_NM,
  );
}

export function normalizeParticleSize(value: unknown): number {
  return normalizeFiniteNumber(
    value,
    MIN_PARTICLE_SIZE_NM,
    MAX_PARTICLE_SIZE_NM,
    DEFAULT_PARTICLE_SIZE_NM,
  );
}

/** Returns an SVG path for a single nail in a 60x110 local box, tip at top. */
export function getNailPath(shape: unknown, lengthPct: unknown): string {
  const normalizedLength = normalizeNailLength(lengthPct);
  const normalizedShape = typeof shape === "string" ? shape.trim().toLowerCase() : shape;
  const ext = 24 + (normalizedLength / 100) * 34;
  const topY = 82 - ext;
  switch (normalizedShape) {
    case "round":
      return `M12,92 L12,${topY + 18} C12,${topY} 48,${topY} 48,${topY + 18} L48,92 C48,104 12,104 12,92 Z`;
    case "oval":
      return `M12,92 C11,${topY + 28} 15,${topY} 30,${topY} C45,${topY} 49,${topY + 28} 48,92 C48,104 12,104 12,92 Z`;
    case "square":
      return `M12,92 L12,${topY + 4} Q12,${topY} 16,${topY} L44,${topY} Q48,${topY} 48,${topY + 4} L48,92 C48,104 12,104 12,92 Z`;
    case "squoval":
      return `M12,92 L12,${topY + 10} Q12,${topY} 22,${topY} L38,${topY} Q48,${topY} 48,${topY + 10} L48,92 C48,104 12,104 12,92 Z`;
    case "almond":
      return `M12,92 C12,${topY + 34} 20,${topY + 8} 30,${topY} C40,${topY + 8} 48,${topY + 34} 48,92 C48,104 12,104 12,92 Z`;
    case "coffin":
      return `M12,92 L14,${topY + 24} L21,${topY} L39,${topY} L46,${topY + 24} L48,92 C48,104 12,104 12,92 Z`;
    case "stiletto":
      return `M12,92 C12,${topY + 38} 24,${topY + 12} 30,${topY - 4} C36,${topY + 12} 48,${topY + 38} 48,92 C48,104 12,104 12,92 Z`;
    default:
      return getNailPath("almond", normalizedLength);
  }
}

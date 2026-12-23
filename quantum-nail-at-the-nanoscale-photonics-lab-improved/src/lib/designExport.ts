import type { StudioState } from "@/data/nanoData";

const MAX_DESIGN_SLUG_LENGTH = 80;

export interface DesignExport {
  format: "nails-at-the-nanoscale-design";
  version: 1;
  exportedAt: string;
  name: string;
  state: StudioState;
}

export function slugifyDesignName(name: string): string {
  if (typeof name !== "string") return "nano-creation";

  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug.slice(0, MAX_DESIGN_SLUG_LENGTH).replace(/-+$/g, "") || "nano-creation";
}

export function createDesignExport(
  name: string,
  state: StudioState,
  exportedAt = new Date().toISOString(),
): DesignExport {
  const safeName = typeof name === "string" && name.trim() ? name.trim() : "Nano Creation";
  const safeExportedAt =
    typeof exportedAt === "string" && Number.isFinite(Date.parse(exportedAt))
      ? exportedAt
      : new Date().toISOString();

  return {
    format: "nails-at-the-nanoscale-design",
    version: 1,
    exportedAt: safeExportedAt,
    name: safeName,
    state,
  };
}

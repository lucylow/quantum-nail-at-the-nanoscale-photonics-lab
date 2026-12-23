import { describe, expect, it } from "vitest";
import { createDesignExport, slugifyDesignName } from "@/lib/designExport";
import type { StudioState } from "@/data/nanoData";

const state: StudioState = {
  shape: "almond",
  length: 62,
  nails: {},
};

describe("design export", () => {
  it("creates safe download slugs with a fallback", () => {
    expect(slugifyDesignName("  Aurora / Glass  ")).toBe("aurora-glass");
    expect(slugifyDesignName("Élan déjà vu")).toBe("elan-deja-vu");
    expect(slugifyDesignName("a".repeat(100))).toHaveLength(80);
    expect(slugifyDesignName("!!!")).toBe("nano-creation");
    expect(slugifyDesignName(undefined as unknown as string)).toBe("nano-creation");
  });

  it("creates a versioned portable recipe", () => {
    const result = createDesignExport(" My Look ", state, "2026-01-01T00:00:00.000Z");

    expect(result).toEqual({
      format: "nails-at-the-nanoscale-design",
      version: 1,
      exportedAt: "2026-01-01T00:00:00.000Z",
      name: "My Look",
      state,
    });
  });

  it("falls back to safe metadata for malformed runtime values", () => {
    const result = createDesignExport(undefined as unknown as string, state, "not-a-timestamp");

    expect(result.name).toBe("Nano Creation");
    expect(Number.isFinite(Date.parse(result.exportedAt))).toBe(true);
  });
});

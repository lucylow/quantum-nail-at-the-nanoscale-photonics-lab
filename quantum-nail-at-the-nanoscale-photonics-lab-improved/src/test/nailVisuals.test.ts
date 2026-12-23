import { describe, expect, it } from "vitest";
import {
  getColorById,
  getNailPath,
  getSafeMaterialColors,
  getSafeSvgColor,
  normalizeCoatingThickness,
  normalizeNailLength,
  normalizeParticleSize,
  sanitizeSvgIdPart,
} from "@/lib/nailVisuals";
import { normalizeFiniteNumber } from "@/lib/numberNormalization";

describe("nail visual helpers", () => {
  it("falls back to the first color for an unknown color ID", () => {
    expect(getColorById(" nude ").id).toBe("nude");
    expect(getColorById("unknown-color").id).toBe("nude");
    expect(getColorById(null).id).toBe("nude");
  });

  it("keeps malformed lengths out of generated SVG paths", () => {
    const path = getNailPath("almond", Number.NaN);

    expect(path).not.toContain("NaN");
    expect(path).toContain("M12,92");
  });

  it("normalizes nail lengths to the supported range", () => {
    expect(normalizeNailLength(-20)).toBe(10);
    expect(normalizeNailLength(140)).toBe(100);
    expect(normalizeNailLength("62")).toBe(62);
  });

  it("normalizes coating and particle sizes for SVG rendering", () => {
    expect(normalizeCoatingThickness(-1)).toBe(10);
    expect(normalizeCoatingThickness(Infinity)).toBe(10);
    expect(normalizeParticleSize(999)).toBe(200);
    expect(normalizeParticleSize(null)).toBe(80);
  });

  it("clamps finite numbers and falls back for invalid values", () => {
    expect(normalizeFiniteNumber(15, 0, 10, 5)).toBe(10);
    expect(normalizeFiniteNumber(Number.NaN, 0, 10, 5)).toBe(5);
    expect(normalizeFiniteNumber(Number.NaN, 0, 10, 99)).toBe(10);
    expect(normalizeFiniteNumber(Number.NaN, 10, 0, -Infinity)).toBe(0);
  });

  it("returns a deterministic fallback path for an unknown shape", () => {
    const path = getNailPath("unknown-shape", 62);

    expect(path).not.toBe("");
    expect(path).toContain("M12,92");
  });

  it("normalizes valid shape labels before generating paths", () => {
    expect(getNailPath("  ALMOND ", 62)).toBe(getNailPath("almond", 62));
  });

  it("sanitizes SVG ID fragments and falls back for invalid values", () => {
    expect(sanitizeSvgIdPart("nail: 1/2", "fallback")).toBe("nail12");
    expect(sanitizeSvgIdPart(null, "fallback")).toBe("fallback");
    expect(sanitizeSvgIdPart(null, "<fallback>!")).toBe("fallback");
    expect(sanitizeSvgIdPart(null, "!!!")).toBe("id");
  });

  it("keeps valid SVG colors and replaces malformed values", () => {
    expect(getSafeSvgColor(" #F5B8D0 ", "#000000")).toBe("#F5B8D0");
    expect(getSafeSvgColor("   ", "#000000")).toBe("#000000");
    expect(getSafeSvgColor(42, "#000000")).toBe("#000000");
    expect(getSafeSvgColor("url(javascript:alert(1))", "#000000")).toBe("#000000");
  });

  it("normalizes incomplete material palettes", () => {
    expect(getSafeMaterialColors([" #123456 ", null])).toEqual(["#123456", "#FBCFE8", "#A5F3FC"]);
    expect(getSafeMaterialColors(null)).toEqual(["#E9D5FF", "#FBCFE8", "#A5F3FC"]);
  });
});

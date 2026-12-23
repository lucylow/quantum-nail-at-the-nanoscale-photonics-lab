import { describe, expect, it } from "vitest";
import { simulateOptics } from "@/lib/optics";
import type { NailConfig } from "@/data/nanoData";

const baseConfig: NailConfig = {
  colorId: "opal",
  finish: "pearlescent",
  coating: "pearlescent-veil",
  coatingThickness: 180,
  particleSize: 65,
};

describe("simulateOptics", () => {
  it("returns a visible spectrum band and bounded reflectivity", () => {
    const result = simulateOptics(baseConfig);

    expect(result.peakWavelengthNm).toBeGreaterThanOrEqual(400);
    expect(result.peakWavelengthNm).toBeLessThanOrEqual(700);
    expect(result.reflectivity).toBeGreaterThanOrEqual(8);
    expect(result.reflectivity).toBeLessThanOrEqual(98);
    expect(result.interferenceOrder).toBeGreaterThanOrEqual(1);
  });

  it("responds to coating thickness changes", () => {
    const thin = simulateOptics({ ...baseConfig, coatingThickness: 40 });
    const thick = simulateOptics({ ...baseConfig, coatingThickness: 420 });

    expect(thick.peakWavelengthNm).toBeGreaterThan(thin.peakWavelengthNm);
    expect(thick.interferenceOrder).toBeGreaterThan(thin.interferenceOrder);
  });

  it("labels the output as illustrative rather than laboratory data", () => {
    expect(simulateOptics({ ...baseConfig, coating: "none" }).explanation).toContain(
      "illustrative",
    );
  });

  it("normalizes malformed runtime values to a finite, bounded readout", () => {
    const malformed = {
      ...baseConfig,
      coating: "unknown-coating",
      finish: "unknown-finish",
      coatingThickness: Number.NaN,
      particleSize: Number.POSITIVE_INFINITY,
    } as unknown as NailConfig;

    const result = simulateOptics(malformed);

    expect(result.peakWavelengthNm).toBeGreaterThanOrEqual(400);
    expect(result.peakWavelengthNm).toBeLessThanOrEqual(700);
    expect(result.reflectivity).toBeGreaterThanOrEqual(8);
    expect(result.reflectivity).toBeLessThanOrEqual(98);
    expect(result.interferenceOrder).toBe(1);
    expect(result.explanation).toContain("10 nm");
  });

  it("falls back safely when the runtime configuration is null", () => {
    const result = simulateOptics(null);

    expect(result.peakWavelengthNm).toBeGreaterThanOrEqual(400);
    expect(result.peakWavelengthNm).toBeLessThanOrEqual(700);
    expect(result.reflectivity).toBeGreaterThanOrEqual(8);
    expect(result.reflectivity).toBeLessThanOrEqual(98);
    expect(result.interferenceOrder).toBe(1);
    expect(result.explanation).toContain("pigment particles");
  });
});

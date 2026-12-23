import { describe, expect, it } from "vitest";
import {
  getSpectralBand,
  OPTICAL_LOCK_TARGET_NM,
  scorePhotonicMission,
} from "@/lib/photonicMission";

describe("photonic mission model", () => {
  it("classifies visible wavelengths into educational spectral bands", () => {
    expect(getSpectralBand(430)).toBe("violet");
    expect(getSpectralBand(470)).toBe("blue");
    expect(getSpectralBand(540)).toBe("green");
    expect(getSpectralBand(610)).toBe("orange");
    expect(getSpectralBand(680)).toBe("red");
    expect(getSpectralBand(Number.NaN)).toBe("green");
    expect(getSpectralBand(null)).toBe("green");
    expect(getSpectralBand(900)).toBe("red");
  });

  it("opens the optical lock only at the target wavelength", () => {
    const result = scorePhotonicMission(OPTICAL_LOCK_TARGET_NM);
    expect(result.complete).toBe(true);
    expect(result.score).toBe(100);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.distanceNm).toBe(0);
  });

  it("keeps off-target scores bounded at zero", () => {
    const result = scorePhotonicMission(700);
    expect(result.complete).toBe(false);
    expect(result.score).toBe(0);
    expect(result.distanceNm).toBe(160);
  });

  it("normalizes malformed wavelengths to a finite visible-spectrum result", () => {
    const result = scorePhotonicMission(Number.NaN);
    const clamped = scorePhotonicMission(900);

    expect(result).toEqual({
      distanceNm: 0,
      score: 100,
      band: "green",
      complete: true,
    });
    expect(clamped.distanceNm).toBe(160);
    expect(clamped.score).toBe(0);
    expect(clamped.band).toBe("red");
  });
});

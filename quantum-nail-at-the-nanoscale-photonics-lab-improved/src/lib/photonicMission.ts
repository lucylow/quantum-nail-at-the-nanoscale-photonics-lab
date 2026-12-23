import { normalizeFiniteNumber } from "@/lib/numberNormalization";

export type SpectralBand = "violet" | "blue" | "green" | "yellow" | "orange" | "red";

export interface PhotonicMissionResult {
  distanceNm: number;
  score: number;
  band: SpectralBand;
  complete: boolean;
}

export const OPTICAL_LOCK_TARGET_NM = 540;

const VISIBLE_SPECTRUM_MIN_NM = 400;
const VISIBLE_SPECTRUM_MAX_NM = 700;
const MISSION_SCORE_MIN = 0;
const MISSION_SCORE_MAX = 100;
const SCORE_PENALTY_PER_NM = 1.6;

function normalizeWavelength(wavelengthNm: unknown) {
  return normalizeFiniteNumber(
    wavelengthNm,
    VISIBLE_SPECTRUM_MIN_NM,
    VISIBLE_SPECTRUM_MAX_NM,
    OPTICAL_LOCK_TARGET_NM,
  );
}

export function getSpectralBand(wavelengthNm: unknown): SpectralBand {
  return getBandForNormalizedWavelength(normalizeWavelength(wavelengthNm));
}

function getBandForNormalizedWavelength(normalizedWavelength: number): SpectralBand {
  if (normalizedWavelength < 450) return "violet";
  if (normalizedWavelength < 495) return "blue";
  if (normalizedWavelength < 570) return "green";
  if (normalizedWavelength < 590) return "yellow";
  if (normalizedWavelength < 620) return "orange";
  return "red";
}

/** A bounded, intentionally simplified score for the educational optical-lock challenge. */
export function scorePhotonicMission(wavelengthNm: unknown): PhotonicMissionResult {
  const normalizedWavelength = normalizeWavelength(wavelengthNm);
  const distanceNm = Math.abs(normalizedWavelength - OPTICAL_LOCK_TARGET_NM);
  return {
    distanceNm,
    score: Math.min(
      MISSION_SCORE_MAX,
      Math.max(
        MISSION_SCORE_MIN,
        Math.round(MISSION_SCORE_MAX - distanceNm * SCORE_PENALTY_PER_NM),
      ),
    ),
    band: getBandForNormalizedWavelength(normalizedWavelength),
    complete: distanceNm === 0,
  };
}

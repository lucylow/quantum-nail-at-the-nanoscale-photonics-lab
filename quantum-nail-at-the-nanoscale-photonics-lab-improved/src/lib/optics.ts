import type { CoatingType, NailConfig, NailFinish } from "@/data/nanoData";
import { normalizeFiniteNumber } from "@/lib/numberNormalization";

export interface OpticalSimulation {
  peakWavelengthNm: number;
  spectralBand: "violet" | "blue" | "green" | "yellow" | "orange" | "red";
  reflectivity: number;
  interferenceOrder: number;
  explanation: string;
}

const COATING_OFFSETS: Record<CoatingType, number> = {
  none: 0,
  "pearlescent-veil": 18,
  "holographic-prism": 42,
  "hydrophobic-glass": 8,
  "liquid-chrome": -12,
  "aurora-film": 30,
};

const FINISH_OFFSETS: Record<NailFinish, number> = {
  glossy: 0,
  matte: 14,
  pearlescent: 20,
  chrome: -8,
  holographic: 36,
  glitter: 12,
  translucent: 6,
  aurora: 28,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function bandFor(wavelength: number): OpticalSimulation["spectralBand"] {
  if (wavelength < 450) return "violet";
  if (wavelength < 495) return "blue";
  if (wavelength < 570) return "green";
  if (wavelength < 590) return "yellow";
  if (wavelength < 620) return "orange";
  return "red";
}

/**
 * A deliberately simplified thin-film/structural-color model for gameplay.
 * It is not a material solver: real results also depend on refractive index,
 * incident angle, layer count, absorption, and geometry. Keeping this function
 * pure makes the educational feedback testable and prevents visual components
 * from inventing independent scientific calculations.
 */
export function simulateOptics(config: unknown): OpticalSimulation {
  const safeConfig: Partial<NailConfig> =
    config && typeof config === "object" ? (config as Partial<NailConfig>) : {};
  const coatingThickness = normalizeFiniteNumber(safeConfig.coatingThickness, 10, 500, 10);
  const particleSize = normalizeFiniteNumber(safeConfig.particleSize, 5, 200, 80);
  const coating = safeConfig.coating ?? "none";
  const coatingOffset = COATING_OFFSETS[coating] ?? 0;
  const finishOffset = FINISH_OFFSETS[safeConfig.finish ?? "glossy"] ?? 0;
  const thicknessContribution = coatingThickness * 0.34;
  const particleContribution = (particleSize - 80) * 0.22;
  const peakWavelengthNm = Math.round(
    clamp(
      430 + thicknessContribution + particleContribution + coatingOffset + finishOffset,
      400,
      700,
    ),
  );
  const interferenceOrder = Math.max(1, Math.round(coatingThickness / 110));
  const reflectivity = Math.round(
    clamp(
      42 + coatingThickness / 18 + particleSize / 14 + (safeConfig.finish === "matte" ? -18 : 8),
      8,
      98,
    ),
  );

  return {
    peakWavelengthNm,
    spectralBand: bandFor(peakWavelengthNm),
    reflectivity,
    interferenceOrder,
    explanation:
      coating === "none"
        ? "This illustrative readout is driven mostly by pigment particles and the selected surface finish."
        : `Changing the illustrative ${coatingThickness} nm film shifts the simulated reflected band through constructive interference.`,
  };
}

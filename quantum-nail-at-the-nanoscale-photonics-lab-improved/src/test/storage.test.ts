import { afterEach, describe, expect, it, vi } from "vitest";
import { DESIGN_PRESETS } from "@/data/nanoData";
import {
  MISSIONS_UPDATED_EVENT,
  consumePendingStudioDesign,
  readCompletedMissions,
  readDesigns,
  readExperiments,
  readFavorites,
  readStudioGuideSeen,
  readStudioDraft,
  readTheme,
  writeCompletedMissions,
  writeDesigns,
  writeFavorites,
  writeExperiments,
  writeStudioDraft,
  writeStudioGuideSeen,
  writeTheme,
  setPendingStudioDesign,
} from "@/lib/storage";

describe("mission persistence", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("round-trips completed mission ids", () => {
    writeCompletedMissions(["optical-lock", "not-a-mission"]);

    expect(readCompletedMissions()).toEqual(["optical-lock"]);
  });

  it("emits a same-tab update event when progress changes", () => {
    const listener = vi.fn();
    window.addEventListener(MISSIONS_UPDATED_EVENT, listener);

    writeCompletedMissions(["optical-lock"]);

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(MISSIONS_UPDATED_EVENT, listener);
  });

  it("does not emit a mission update when storage rejects the write", () => {
    const listener = vi.fn();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new Error("storage unavailable");
    });
    window.addEventListener(MISSIONS_UPDATED_EVENT, listener);

    writeCompletedMissions(["optical-lock"]);

    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener(MISSIONS_UPDATED_EVENT, listener);
    setItem.mockRestore();
  });

  it("falls back safely when stored mission data is malformed", () => {
    window.localStorage.setItem("nano-nails-missions", JSON.stringify({ completed: true }));

    expect(readCompletedMissions()).toEqual([]);
  });

  it("rejects malformed Studio drafts instead of returning unsafe data", () => {
    window.localStorage.setItem(
      "nano-nails-studio-draft",
      JSON.stringify({ shape: "not-a-shape", length: 50, nails: {} }),
    );

    expect(readStudioDraft()).toBeNull();
  });

  it("keeps valid saved designs and filters corrupted entries", () => {
    const valid = {
      id: "design-1",
      name: "Opal Bloom",
      createdAt: "2026-01-01T00:00:00.000Z",
      state: DESIGN_PRESETS[0]!.state,
    };
    window.localStorage.setItem(
      "nano-nails-lookbook",
      JSON.stringify([valid, { id: "broken", state: null }]),
    );

    expect(readDesigns()).toEqual([valid]);
  });

  it("rejects saved designs with empty identity fields or invalid timestamps", () => {
    const base = {
      id: "design-1",
      name: "Opal Bloom",
      createdAt: "2026-01-01T00:00:00.000Z",
      state: DESIGN_PRESETS[0]!.state,
    };
    window.localStorage.setItem(
      "nano-nails-lookbook",
      JSON.stringify([
        base,
        { ...base, id: "  " },
        { ...base, name: "" },
        { ...base, createdAt: "not-a-date" },
      ]),
    );

    expect(readDesigns()).toEqual([base]);
  });

  it("does not load malformed pending edits into Studio", () => {
    window.localStorage.setItem(
      "nano-nails-active-edit",
      JSON.stringify({ id: "broken", name: "Corrupted edit", state: null }),
    );

    expect(consumePendingStudioDesign()).toBeNull();
    expect(window.localStorage.getItem("nano-nails-active-edit")).toBeNull();
  });

  it("normalizes malformed favorites and experiments", () => {
    window.localStorage.setItem(
      "nano-nails-favorites",
      JSON.stringify(["nano-pearl", "nano-pearl", "not-a-material", 42, null]),
    );
    window.localStorage.setItem(
      "nano-nails-experiments",
      JSON.stringify([
        {
          id: "mix-1",
          name: "Test Mix",
          createdAt: "2026-01-01T00:00:00.000Z",
          items: [{ materialId: "nano-pearl", ratio: 0.5 }],
          summary: "A valid mix",
          swatchGradient: "linear-gradient(90deg, #fff, #000)",
        },
        { id: "broken", items: [{ materialId: "nano-pearl", ratio: "half" }] },
        { id: "infinite-ratio", items: [{ materialId: "nano-pearl", ratio: Infinity }] },
        { id: "unknown-material", items: [{ materialId: "not-a-material", ratio: 1 }] },
      ]),
    );

    expect(readFavorites()).toEqual(["nano-pearl"]);
    expect(readExperiments()).toHaveLength(1);
    expect(readExperiments()[0]?.id).toBe("mix-1");
  });

  it("rejects experiments with empty metadata or invalid timestamps", () => {
    const valid = {
      id: "mix-1",
      name: "Test Mix",
      createdAt: "2026-01-01T00:00:00.000Z",
      items: [{ materialId: "nano-pearl", ratio: 0.5 }],
      summary: "A valid mix",
      swatchGradient: "linear-gradient(90deg, #fff, #000)",
    };
    window.localStorage.setItem(
      "nano-nails-experiments",
      JSON.stringify([
        valid,
        { ...valid, id: "empty-items", items: [] },
        { ...valid, id: "zero-ratios", items: [{ materialId: "nano-pearl", ratio: 0 }] },
        {
          ...valid,
          id: "duplicate-materials",
          items: [
            { materialId: "nano-pearl", ratio: 0.25 },
            { materialId: "nano-pearl", ratio: 0.75 },
          ],
        },
        { ...valid, summary: "   " },
        { ...valid, swatchGradient: "" },
        { ...valid, createdAt: "invalid" },
      ]),
    );

    expect(readExperiments()).toEqual([valid]);
  });

  it("sanitizes invalid values before persisting them", () => {
    const validDesign = {
      id: "design-1",
      name: "Opal Bloom",
      createdAt: "2026-01-01T00:00:00.000Z",
      state: DESIGN_PRESETS[0]!.state,
    };
    const validExperiment = {
      id: "mix-1",
      name: "Test Mix",
      createdAt: "2026-01-01T00:00:00.000Z",
      items: [{ materialId: "nano-pearl", ratio: 0.5 }],
      summary: "A valid mix",
      swatchGradient: "linear-gradient(90deg, #fff, #000)",
    };

    writeDesigns([validDesign, { ...validDesign, name: "Updated" }, { ...validDesign, name: "" }]);
    writeFavorites(["nano-pearl", "nano-pearl", "not-a-material"]);
    writeExperiments([
      validExperiment,
      { ...validExperiment, summary: "Updated" },
      { ...validExperiment, createdAt: "invalid" },
    ]);
    writeStudioDraft(DESIGN_PRESETS[0]!.state);
    writeStudioDraft({ ...DESIGN_PRESETS[0]!.state, shape: "invalid" } as never);

    expect(readDesigns()).toEqual([validDesign]);
    expect(readFavorites()).toEqual(["nano-pearl"]);
    expect(readExperiments()).toEqual([validExperiment]);
    expect(readStudioDraft()).toBeNull();
  });

  it("clears stale pending edits when an invalid design is supplied", () => {
    const valid = {
      id: "design-1",
      name: "Opal Bloom",
      createdAt: "2026-01-01T00:00:00.000Z",
      state: DESIGN_PRESETS[0]!.state,
    };

    setPendingStudioDesign(valid);
    setPendingStudioDesign({ ...valid, state: null } as never);

    expect(consumePendingStudioDesign()).toBeNull();
  });

  it("falls back when primitive preferences have invalid types", () => {
    window.localStorage.setItem("nano-nails-theme", JSON.stringify("neon"));
    window.localStorage.setItem("nano-nails-studio-guide-seen", JSON.stringify("yes"));

    expect(readTheme()).toBe("cozy");
    expect(readStudioGuideSeen()).toBe(false);
  });

  it("does not overwrite valid primitive preferences with invalid runtime values", () => {
    writeTheme("lab");
    writeStudioGuideSeen(true);

    (writeTheme as (mode: unknown) => void)("neon");
    (writeStudioGuideSeen as (seen: unknown) => void)("yes");

    expect(readTheme()).toBe("lab");
    expect(readStudioGuideSeen()).toBe(true);
  });

  it("tolerates non-array runtime inputs for collection writers", () => {
    (writeDesigns as (value: unknown) => void)(null);
    (writeFavorites as (value: unknown) => void)("nano-pearl");
    (writeCompletedMissions as (value: unknown) => void)(null);
    (writeExperiments as (value: unknown) => void)({});

    expect(readDesigns()).toEqual([]);
    expect(readFavorites()).toEqual([]);
    expect(readCompletedMissions()).toEqual([]);
    expect(readExperiments()).toEqual([]);
  });
});

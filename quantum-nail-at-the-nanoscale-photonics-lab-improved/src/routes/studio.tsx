import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Eye, Layers, RotateCcw, Save, Sparkles } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { toast } from "sonner";
import { SingleNailSvg } from "@/components/NanoVisuals";
import {
  COATINGS,
  DESIGN_PRESETS,
  FINGER_IDS,
  NAIL_COLORS,
  NAIL_FINISHES,
  NAIL_SHAPES,
  type CoatingType,
  type NailFinish,
  type NailShape,
  type SavedDesign,
  type StudioState,
} from "@/data/nanoData";
import { simulateOptics } from "@/lib/optics";
import { getColorById } from "@/lib/nailVisuals";
import { createDesignExport, slugifyDesignName } from "@/lib/designExport";
import {
  consumePendingStudioDesign,
  readDesigns,
  readStudioDraft,
  readStudioGuideSeen,
  writeDesigns,
  writeStudioDraft,
  writeStudioGuideSeen,
} from "@/lib/storage";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Nano Nail Studio — Nails at the Nanoscale" },
      {
        name: "description",
        content:
          "Design all ten fingernails with shapes, optical finishes, presets, and simulated nanoscale coatings.",
      },
      { property: "og:title", content: "Nano Nail Studio — Nails at the Nanoscale" },
      {
        property: "og:description",
        content: "Interactive nail-design workspace with simulated nano-coatings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

function cloneState(s: StudioState): StudioState {
  const nails: StudioState["nails"] = {};
  for (const [k, v] of Object.entries(s.nails)) nails[k] = { ...v };
  return { shape: s.shape, length: s.length, nails };
}

const GUIDE_STEPS = [
  {
    title: "Select a finger",
    body: "Choose a nail in the preview to edit it independently. Hold Shift—or use the L1–R5 chips—to work with multiple nails.",
  },
  {
    title: "Change a nano-parameter",
    body: "Open Nano Coating and adjust film thickness or particle size. The optical readout is a simplified model of how structure can affect reflected color.",
  },
  {
    title: "Save the experiment",
    body: "Name your design and save it to the Lookbook. A saved design keeps the creative result and the illustrative parameters that produced it.",
  },
] as const;

const STUDIO_TABS = [
  { id: "design" as const, label: "Color & Shape" },
  { id: "coating" as const, label: "Nano Coating" },
  { id: "presets" as const, label: "Presets (8)" },
] as const;

function StudioPage() {
  const [studio, setStudio] = useState<StudioState>(() => {
    const draft = readStudioDraft();
    return draft ? cloneState(draft) : cloneState(DESIGN_PRESETS[0]!.state);
  });
  const [past, setPast] = useState<StudioState[]>([]);
  const [future, setFuture] = useState<StudioState[]>([]);
  const [activeHand, setActiveHand] = useState<"both" | "left" | "right">("both");
  const [selectedIds, setSelectedIds] = useState<string[]>(["L-ring"]);
  const [panelTab, setPanelTab] = useState<"design" | "coating" | "presets">("design");
  const [beforeAfter, setBeforeAfter] = useState<"after" | "before">("after");
  const [designName, setDesignName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [guideStep, setGuideStep] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const studioRef = useRef(studio);
  studioRef.current = studio;

  useEffect(() => {
    setShowGuide(!readStudioGuideSeen());
    const pending = consumePendingStudioDesign();
    if (pending) {
      setStudio(cloneState(pending.state));
      setDesignName(pending.name);
      setEditingId(pending.id);
      toast.info(`Loaded "${pending.name}" into Nano Studio`);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => writeStudioDraft(studio), 180);
    return () => window.clearTimeout(timeoutId);
  }, [studio]);

  useEffect(() => () => writeStudioDraft(studioRef.current), []);

  const commitStudio = (update: (current: StudioState) => StudioState) => {
    setStudio((current) => {
      setPast((history) => [...history.slice(-29), cloneState(current)]);
      setFuture([]);
      return update(current);
    });
  };

  const undo = useCallback(() => {
    setPast((history) => {
      const previous = history.at(-1);
      if (!previous) return history;
      setStudio((current) => {
        setFuture((redoStack) => [...redoStack, cloneState(current)]);
        return cloneState(previous);
      });
      return history.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((redoStack) => {
      const next = redoStack.at(-1);
      if (!next) return redoStack;
      setStudio((current) => {
        setPast((history) => [...history, cloneState(current)]);
        return cloneState(next);
      });
      return redoStack.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if (isEditable) return;

      const key = event.key.toLowerCase();
      if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        redo();
        return;
      }
      if (key !== "z") return;
      event.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  const closeGuide = () => {
    setShowGuide(false);
    writeStudioGuideSeen(true);
  };

  const restartGuide = () => {
    setGuideStep(0);
    setShowGuide(true);
    writeStudioGuideSeen(false);
  };

  const primaryId = selectedIds[0] ?? "L-ring";
  const primaryNail = studio.nails[primaryId] ?? studio.nails["L-ring"]!;
  const activeCoating = COATINGS.find((c) => c.id === primaryNail.coating) ?? COATINGS[0]!;
  const opticalReadout = simulateOptics(primaryNail);

  const handlePanelTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const targetIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? STUDIO_TABS.length - 1
          : direction
            ? (index + direction + STUDIO_TABS.length) % STUDIO_TABS.length
            : -1;

    if (targetIndex < 0) return;
    event.preventDefault();
    const targetTab = STUDIO_TABS[targetIndex]!;
    setPanelTab(targetTab.id);
    window.requestAnimationFrame(() =>
      document.getElementById(`studio-tab-${targetTab.id}`)?.focus(),
    );
  };

  const toggleFinger = (id: string, multi: boolean) => {
    if (multi) {
      setSelectedIds((prev) =>
        prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
      );
    } else {
      setSelectedIds([id]);
    }
  };

  const updateNails = (targetIds: string[], patch: Partial<typeof primaryNail>) => {
    commitStudio((prev) => {
      const nextNails = { ...prev.nails };
      for (const id of targetIds) {
        const current = nextNails[id];
        if (current) nextNails[id] = { ...current, ...patch };
      }
      return { ...prev, nails: nextNails };
    });
  };

  const applyToSelected = (patch: Partial<typeof primaryNail>) => updateNails(selectedIds, patch);
  const applyToAll = () => {
    updateNails(
      FINGER_IDS.map((f) => f.id),
      { ...primaryNail },
    );
    toast.success("Applied current nail style to all ten nails");
  };

  const resetDesign = () => {
    commitStudio(() => cloneState(DESIGN_PRESETS[0]!.state));
    setSelectedIds(["L-ring"]);
    setDesignName("");
    setEditingId(null);
    toast("Reset to Opal Bloom starter design");
  };

  const saveDesign = () => {
    const trimmed =
      designName.trim() ||
      `Nano Creation ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    const existing = readDesigns();
    const previous = editingId ? existing.find((design) => design.id === editingId) : undefined;
    const entry: SavedDesign = {
      id: editingId ?? `design-${Date.now()}`,
      name: trimmed,
      createdAt: previous?.createdAt ?? new Date().toISOString(),
      state: cloneState(studio),
    };
    const updated = editingId
      ? existing.map((d) => (d.id === editingId ? entry : d))
      : [entry, ...existing];
    if (editingId && !existing.some((d) => d.id === editingId)) updated.unshift(entry);
    writeDesigns(updated);
    setDesignName(trimmed);
    setEditingId(entry.id);
    toast.success(`Saved "${trimmed}" to your Lookbook`);
  };

  const exportDesign = () => {
    const filename = slugifyDesignName(designName);
    const payload = createDesignExport(designName, cloneState(studio));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filename}.json`;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      anchor.remove();
    }, 0);
    toast.success("Exported design recipe");
  };

  const visibleHands: ("left" | "right")[] =
    activeHand === "both" ? ["left", "right"] : [activeHand];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
            Interactive Workspace
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-foreground sm:text-5xl">
            Nano Nail Studio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Select any nail—or hold multi-select—to customize color, shape, optical finish, and
            simulated nanoscale coatings.
          </p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground/80">
            Draft autosaves in this browser
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            placeholder="Name your design..."
            aria-label="Design name"
            className="h-10 rounded-full border border-input bg-card px-4 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:outline-none"
          />
          <button
            type="button"
            onClick={saveDesign}
            className="btn-nano inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            <Save className="h-3.5 w-3.5" /> Save Design
          </button>
          <button
            type="button"
            onClick={exportDesign}
            className="inline-flex h-10 items-center rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={resetDesign}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={restartGuide}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary"
          >
            Guide
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl/Cmd+Z)"
            className="inline-flex h-10 items-center rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl/Cmd+Shift+Z)"
            className="inline-flex h-10 items-center rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
          >
            Redo
          </button>
        </div>
      </div>

      {showGuide && (
        <section
          className="mt-6 rounded-3xl border border-aqua/40 bg-aqua/10 p-5 sm:p-6"
          aria-labelledby="guide-title"
          aria-live="polite"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                First experiment · Step {guideStep + 1} of {GUIDE_STEPS.length}
              </p>
              <h2
                id="guide-title"
                className="mt-1 font-editorial text-2xl font-semibold text-foreground"
              >
                {GUIDE_STEPS[guideStep]!.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {GUIDE_STEPS[guideStep]!.body}
              </p>
            </div>
            <button
              type="button"
              onClick={closeGuide}
              className="shrink-0 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Skip guide
            </button>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex gap-1.5"
              aria-label={`Guide progress: step ${guideStep + 1} of ${GUIDE_STEPS.length}`}
            >
              {GUIDE_STEPS.map((step, index) => (
                <span
                  key={step.title}
                  aria-current={index === guideStep ? "step" : undefined}
                  className={`h-1.5 w-10 rounded-full ${index <= guideStep ? "bg-primary" : "bg-border"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                guideStep === GUIDE_STEPS.length - 1
                  ? closeGuide()
                  : setGuideStep((step) => step + 1)
              }
              className="btn-nano rounded-full px-4 py-2 text-xs font-semibold"
            >
              {guideStep === GUIDE_STEPS.length - 1 ? "Finish guide" : "Next step"}
            </button>
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Live Hand & Nail Preview Canvas */}
        <div className="lg:col-span-7">
          <div className="holo-border rounded-3xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex rounded-full border border-border bg-secondary/70 p-1 text-xs"
                aria-label="Hand preview"
                role="group"
              >
                {(["both", "left", "right"] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setActiveHand(h)}
                    aria-pressed={activeHand === h}
                    className={`rounded-full px-3 py-1 font-medium capitalize transition-colors ${
                      activeHand === h
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {h === "both" ? "Both Hands" : `${h} Hand`}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedIds(FINGER_IDS.map((f) => f.id))}
                  className="rounded-full border border-border px-3 py-1 font-medium text-foreground hover:bg-secondary"
                >
                  Select All 10
                </button>
                <button
                  type="button"
                  onClick={applyToAll}
                  className="rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground hover:opacity-90"
                >
                  Apply Style to All
                </button>
              </div>
            </div>

            {/* Interactive Hands Stage */}
            <div
              className={`mt-6 grid gap-6 rounded-2xl bg-gradient-to-b from-secondary/50 via-card to-pearl/60 p-5 ${
                visibleHands.length === 2 ? "sm:grid-cols-2" : "grid-cols-1"
              }`}
            >
              {visibleHands.map((hand) => {
                const fingers = FINGER_IDS.filter((f) => f.hand === hand);
                const ordered = hand === "left" ? [...fingers].reverse() : fingers;
                const offsets = hand === "left" ? [28, 12, 0, 10, 38] : [38, 10, 0, 12, 28];
                return (
                  <div key={hand} className="flex flex-col items-center">
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                      {hand === "left" ? "Left Hand" : "Right Hand"}
                    </span>
                    <div className="mt-4 flex items-end justify-center gap-1.5 sm:gap-2">
                      {ordered.map((finger, idx) => {
                        const cfg = studio.nails[finger.id]!;
                        const isSel = selectedIds.includes(finger.id);
                        return (
                          <button
                            key={finger.id}
                            type="button"
                            onClick={(e) =>
                              toggleFinger(finger.id, e.shiftKey || e.metaKey || e.ctrlKey)
                            }
                            style={{ marginBottom: `${offsets[idx] ?? 0}px` }}
                            aria-pressed={isSel}
                            aria-label={`Select ${finger.label}`}
                            className={`group flex flex-col items-center rounded-2xl p-1.5 transition-all ${
                              isSel ? "bg-primary/12 ring-2 ring-primary" : "hover:bg-secondary/80"
                            }`}
                          >
                            <SingleNailSvg
                              config={cfg}
                              shape={studio.shape}
                              length={studio.length}
                              uid={`stage-${finger.id}`}
                              selected={isSel}
                              showCoating={beforeAfter === "after"}
                              className="h-24 w-12 sm:h-28 sm:w-14"
                            />
                            <span className="mt-1.5 rounded-full bg-blush/35 px-2 py-0.5 font-mono text-[10px] text-foreground">
                              {finger.short}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Finger Readout + Before/After */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">
                  Selected ({selectedIds.length}):
                </span>
                <span className="text-muted-foreground">
                  {selectedIds.length === 10
                    ? "All 10 nails"
                    : selectedIds
                        .map((id) => FINGER_IDS.find((f) => f.id === id)?.short ?? id)
                        .join(", ")}
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-medium text-secondary-foreground">
                  {getColorById(primaryNail.colorId).name} · {primaryNail.finish}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBeforeAfter((v) => (v === "after" ? "before" : "after"))}
                aria-pressed={beforeAfter === "before"}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-medium text-foreground hover:bg-secondary"
              >
                <Eye className="h-3.5 w-3.5 text-primary" />
                {beforeAfter === "after" ? "Coating: After" : "Coating: Before"}
              </button>
            </div>

            {/* Multi-finger quick chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FINGER_IDS.map((f) => {
                const active = selectedIds.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFinger(f.id, true)}
                    aria-label={`${active ? "Deselect" : "Select"} ${f.label}`}
                    aria-pressed={active}
                    className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary/70 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div
              className="grid grid-cols-3 gap-1.5 rounded-2xl bg-secondary/70 p-1 text-xs font-semibold"
              role="tablist"
              aria-label="Studio controls"
              aria-orientation="horizontal"
            >
              {STUDIO_TABS.map((t, index) => (
                <button
                  key={t.id}
                  type="button"
                  id={`studio-tab-${t.id}`}
                  onClick={() => setPanelTab(t.id)}
                  onKeyDown={(event) => handlePanelTabKeyDown(event, index)}
                  role="tab"
                  aria-selected={panelTab === t.id}
                  aria-controls={panelTab === t.id ? `studio-panel-${t.id}` : undefined}
                  tabIndex={panelTab === t.id ? 0 : -1}
                  className={`rounded-xl py-2 transition-colors ${
                    panelTab === t.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {panelTab === "design" && (
              <div
                id="studio-panel-design"
                role="tabpanel"
                aria-labelledby="studio-tab-design"
                className="mt-6 space-y-6"
              >
                {/* Color Palette */}
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold">Color Palette</h2>
                    <span className="text-xs text-muted-foreground">
                      {getColorById(primaryNail.colorId).name}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-7 gap-2">
                    {NAIL_COLORS.map((c) => {
                      const active = primaryNail.colorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          title={c.name}
                          aria-label={c.name}
                          onClick={() => applyToSelected({ colorId: c.id })}
                          className={`relative h-9 w-9 rounded-full border transition-transform hover:scale-105 ${
                            active
                              ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                              : "border-border"
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${c.secondaryHex}, ${c.hex})`,
                          }}
                        >
                          {active && <Check className="mx-auto h-3.5 w-3.5 text-plum" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Finish Selection */}
                <div>
                  <h2 className="font-editorial text-xl font-semibold">Optical Finish</h2>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {NAIL_FINISHES.map((fin) => {
                      const active = primaryNail.finish === fin.id;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => applyToSelected({ finish: fin.id as NailFinish })}
                          className={`rounded-2xl border p-2.5 text-left transition-colors ${
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border bg-background/60 hover:bg-secondary/60"
                          }`}
                        >
                          <div className="text-xs font-semibold text-foreground">{fin.label}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {fin.opticalNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Shape & Length */}
                <div>
                  <h2 className="font-editorial text-xl font-semibold">Nail Shape & Length</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {NAIL_SHAPES.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => commitStudio((s) => ({ ...s, shape: sh.id as NailShape }))}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          studio.shape === sh.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-secondary"
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                  <label className="mt-4 block text-xs font-medium text-foreground">
                    Length: <span className="font-mono text-primary">{studio.length}%</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={studio.length}
                      onChange={(e) =>
                        commitStudio((s) => ({ ...s, length: Number(e.target.value) }))
                      }
                      className="mt-1.5 w-full accent-primary"
                    />
                  </label>
                </div>
              </div>
            )}

            {panelTab === "coating" && (
              <div
                id="studio-panel-coating"
                role="tabpanel"
                aria-labelledby="studio-tab-coating"
                className="mt-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-semibold">Nano Coating Simulator</h2>
                  <Layers className="h-4 w-4 text-primary" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {COATINGS.map((c) => {
                    const active = primaryNail.coating === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => applyToSelected({ coating: c.id as CoatingType })}
                        className={`rounded-2xl border p-2.5 text-left transition-colors ${
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-background/60 hover:bg-secondary/60"
                        }`}
                      >
                        <div className="text-xs font-semibold text-foreground">{c.name}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">{c.tagline}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 rounded-2xl border border-border/70 bg-secondary/40 p-4">
                  <label className="block text-xs font-medium text-foreground">
                    Simulated Coating Thickness:{" "}
                    <span className="font-mono text-primary">
                      {primaryNail.coatingThickness} nm
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={500}
                      value={primaryNail.coatingThickness}
                      onChange={(e) =>
                        applyToSelected({ coatingThickness: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full accent-primary"
                    />
                  </label>
                  <label className="block text-xs font-medium text-foreground">
                    Simulated Particle Size:{" "}
                    <span className="font-mono text-primary">{primaryNail.particleSize} nm</span>
                    <input
                      type="range"
                      min={5}
                      max={200}
                      value={primaryNail.particleSize}
                      onChange={(e) => applyToSelected({ particleSize: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-primary"
                    />
                  </label>
                </div>

                {/* Visual Cross-Section Layer Representation */}
                <div className="rounded-2xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Visual Layer Cross-Section (Illustrative)
                  </p>
                  <div className="mt-3 space-y-1.5">
                    <div
                      className="flex items-center justify-between rounded-lg border border-aqua/50 px-3 text-[11px] font-medium text-plum transition-all"
                      style={{
                        height: `${Math.max(24, Math.round(18 + (primaryNail.coatingThickness / 500) * 34))}px`,
                        background:
                          primaryNail.coating === "none"
                            ? "transparent"
                            : "linear-gradient(90deg, #F5B8D0, #C8B3EA, #7BE5EC)",
                      }}
                    >
                      <span>{activeCoating.name}</span>
                      <span className="font-mono">{primaryNail.coatingThickness} nm</span>
                    </div>
                    <div
                      className="flex h-7 items-center justify-between rounded-lg px-3 text-[11px] font-medium text-plum"
                      style={{ backgroundColor: getColorById(primaryNail.colorId).hex }}
                    >
                      <span>Pigment Layer ({primaryNail.finish})</span>
                      <span className="font-mono">{primaryNail.particleSize} nm dots</span>
                    </div>
                    <div className="flex h-6 items-center justify-between rounded-lg bg-blush/40 px-3 text-[11px] text-foreground">
                      <span>Keratin Nail Plate</span>
                      <span className="font-mono">Base</span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {activeCoating.description}
                  </p>
                  <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-[11px] text-muted-foreground">
                    Educational visual simulation only—sliders illustrate optical concepts and do
                    not represent validated laboratory measurements.
                  </p>
                </div>

                <div
                  className="rounded-2xl border border-aqua/40 bg-aqua/10 p-4"
                  aria-live="polite"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                      Live optical readout
                    </p>
                    <span className="rounded-full bg-card/80 px-2 py-1 font-mono text-[11px] text-foreground">
                      {opticalReadout.peakWavelengthNm} nm · {opticalReadout.spectralBand}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                    <div className="rounded-xl bg-card/70 p-2.5">
                      <span className="block text-muted-foreground">Reflectivity</span>
                      <strong className="mt-1 block font-mono text-foreground">
                        {opticalReadout.reflectivity}%
                      </strong>
                    </div>
                    <div className="rounded-xl bg-card/70 p-2.5">
                      <span className="block text-muted-foreground">Film order</span>
                      <strong className="mt-1 block font-mono text-foreground">
                        m = {opticalReadout.interferenceOrder}
                      </strong>
                    </div>
                    <div className="col-span-2 rounded-xl bg-card/70 p-2.5 sm:col-span-1">
                      <span className="block text-muted-foreground">Model status</span>
                      <strong className="mt-1 block text-foreground">Illustrative</strong>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                    {opticalReadout.explanation}
                  </p>
                </div>
              </div>
            )}

            {panelTab === "presets" && (
              <div
                id="studio-panel-presets"
                role="tabpanel"
                aria-labelledby="studio-tab-presets"
                className="mt-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-semibold">Signature Presets</h2>
                  <Link
                    to="/$room"
                    params={{ room: "lookbook" }}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open Lookbook
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {DESIGN_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        commitStudio(() => cloneState(preset.state));
                        setDesignName(preset.name);
                        toast.success(`Applied "${preset.name}" preset`);
                      }}
                      className="group rounded-2xl border border-border bg-background/70 p-3 text-left transition-all hover:border-primary hover:shadow-xs"
                    >
                      <div className="flex items-center gap-1.5">
                        {preset.accentColors.map((hex, i) => (
                          <span
                            key={i}
                            className="h-4 w-4 rounded-full border border-border/70"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        <Sparkles className="ml-auto h-3.5 w-3.5 text-primary opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <div className="mt-2 text-xs font-semibold text-foreground">
                        {preset.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {preset.subtitle}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

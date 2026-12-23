import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Atom,
  Beaker,
  BookOpen,
  CircleUserRound,
  Layers,
  Microscope,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { OPTICAL_LOCK_TARGET_NM, scorePhotonicMission } from "@/lib/photonicMission";
import { readCompletedMissions, writeCompletedMissions } from "@/lib/storage";

const ROOM_CONTENT = {
  ingredients: {
    eyebrow: "Material library",
    title: "Nano Ingredient Library",
    description:
      "Compare the tiny structures that make a surface shimmer, scatter, transmit, or reflect light.",
    icon: Layers,
    accent: "from-lavender/45 via-pearl to-blush/35",
    concept:
      "Nanomaterials are described by the features that matter optically: particle size, spacing, layering, and surface texture.",
    next: "/microscope",
    nextLabel: "Zoom into a structure",
  },
  microscope: {
    eyebrow: "100,000× simulated view",
    title: "Nano-Zoom Microscope",
    description:
      "Move from a polished surface to a visual cross-section of particles, thin films, and the nail plate.",
    icon: Microscope,
    accent: "from-aqua/40 via-lavender/30 to-card",
    concept:
      "The colors in this room are educational visualizations. Actual microscopy requires instruments, samples, and measured material properties.",
    next: "/mixing-lab",
    nextLabel: "Mix material concepts",
  },
  "mixing-lab": {
    eyebrow: "Material experiment",
    title: "Material Mixing Station",
    description:
      "Imagine combining platelet, sphere, and polymer concepts while tracking how a blend could affect optical behavior.",
    icon: Beaker,
    accent: "from-blush/40 via-aqua/30 to-lavender/40",
    concept:
      "A mixture’s visible behavior depends on more than color: concentration, structure, refractive index, and scattering all matter.",
    next: "/photonics",
    nextLabel: "Test it with light",
  },
  photonics: {
    eyebrow: "Mission room",
    title: "Photonics Missions",
    description:
      "Solve light puzzles built around reflection, diffraction, polarization, and thin-film interference.",
    icon: Sparkles,
    accent: "from-aqua/45 via-lilac/30 to-blush/30",
    concept:
      "Photonics is the science and technology of generating, controlling, and detecting light. Your nail design is a playful model—not a real optical device.",
    next: "/quantum-lab",
    nextLabel: "Explore quantum ideas",
  },
  "quantum-lab": {
    eyebrow: "Advanced physics mode",
    title: "Quantum Lab",
    description:
      "Explore wave-like probability visuals, quantum-dot color shifts, and the limits of the nail-art metaphor.",
    icon: Atom,
    accent: "from-violet-deep/85 via-plum to-violet-deep/90",
    concept:
      "Quantum dots really can emit size-dependent colors. A manicure cannot create entanglement or function as a quantum computer; this room separates the science from the fiction.",
    next: "/women-in-science",
    nextLabel: "Meet the scientists",
  },
  "women-in-science": {
    eyebrow: "Scientist lookbook",
    title: "Women in Science",
    description:
      "A future-ready gallery for researchers in optics, photonics, materials science, nanotechnology, and quantum science.",
    icon: CircleUserRound,
    accent: "from-blush/40 via-pearl to-lavender/35",
    concept:
      "The discoveries behind this experience are built by real people. Add a scientist card to your learning path whenever you want context beyond the simulation.",
    next: "/glossary",
    nextLabel: "Decode the vocabulary",
  },
  glossary: {
    eyebrow: "Reference desk",
    title: "Scientific Glossary",
    description:
      "Translate the lab’s vocabulary—thin films, diffraction, nanoparticles, dispersion, and crystal structure.",
    icon: BookOpen,
    accent: "from-lavender/40 via-aqua/25 to-pearl",
    concept:
      "Start with a plain-language explanation, then switch to Lab Mode in the header for a more technical framing of the same idea.",
    next: "/studio",
    nextLabel: "Apply it in the Studio",
  },
  lookbook: {
    eyebrow: "Your collection",
    title: "My Lookbook",
    description:
      "Return to saved creations and keep a visual record of the choices that shaped each simulated coating.",
    icon: Sparkles,
    accent: "from-blush/40 via-lavender/30 to-aqua/30",
    concept:
      "A good experiment records its inputs. Saved designs preserve the creative result and the illustrative nano-parameters that produced it.",
    next: "/studio",
    nextLabel: "Create another design",
  },
} as const;

type RoomSlug = keyof typeof ROOM_CONTENT;

function isRoomSlug(value: string): value is RoomSlug {
  return value in ROOM_CONTENT;
}

export const Route = createFileRoute("/$room")({
  head: () => ({ meta: [{ title: "Science Room — Nails at the Nanoscale" }] }),
  component: RoomPage,
});

function RoomPage() {
  const { room } = Route.useParams();
  if (!isRoomSlug(room)) return <UnknownRoom room={room} />;
  const content = ROOM_CONTENT[room];
  const Icon = content.icon;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div
        className={`overflow-hidden rounded-[2rem] border border-border/80 bg-gradient-to-br ${content.accent} p-6 sm:p-10`}
      >
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary backdrop-blur">
            <Icon className="h-3.5 w-3.5" /> {content.eyebrow}
          </div>
          <h1 className="mt-6 font-editorial text-5xl font-semibold leading-none text-foreground sm:text-7xl">
            {content.title}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {content.description}
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-border/70 bg-card/80 p-6 backdrop-blur-sm">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
              What to notice
            </p>
            <p className="mt-3 text-sm leading-relaxed text-foreground sm:text-base">
              {content.concept}
            </p>
          </div>
          <div className="rounded-3xl border border-border/70 bg-background/55 p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Learning path
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Explore the concept, then carry the question into another room or the interactive
              Studio.
            </p>
            {content.next === "/studio" ? (
              <Link
                to="/studio"
                className="btn-nano mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                {content.nextLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/$room"
                params={{ room: content.next.slice(1) }}
                className="btn-nano mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                {content.nextLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {room === "photonics" && <PhotonicsMission />}
      </div>
    </div>
  );
}

function UnknownRoom({ room }: { room: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Room unavailable</p>
      <h1 className="mt-3 font-editorial text-5xl font-semibold text-foreground">
        No lab room named “{room}”
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        This route is not part of the current learning path. Choose a room from the navigation or
        return to the Studio.
      </p>
      <Link
        to="/studio"
        className="btn-nano mt-7 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
      >
        Return to Nano Studio <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function PhotonicsMission() {
  const [completed, setCompleted] = useState(() =>
    readCompletedMissions().includes("optical-lock"),
  );
  const [wavelength, setWavelength] = useState(() =>
    readCompletedMissions().includes("optical-lock") ? OPTICAL_LOCK_TARGET_NM : 470,
  );
  const mission = scorePhotonicMission(wavelength);

  useEffect(() => {
    setCompleted(readCompletedMissions().includes("optical-lock"));
  }, []);

  useEffect(() => {
    if (!mission.complete || completed) return;
    const missions = readCompletedMissions();
    if (!missions.includes("optical-lock")) writeCompletedMissions([...missions, "optical-lock"]);
    setCompleted(true);
  }, [completed, mission.complete]);

  return (
    <section
      className="mt-6 rounded-3xl border border-aqua/40 bg-plum/80 p-5 text-primary-foreground sm:p-7"
      aria-labelledby="mission-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-aqua">
            Mini mission · Optical lock
          </p>
          <h2 id="mission-title" className="mt-2 font-editorial text-3xl font-semibold">
            Tune the reflected color
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-primary-foreground/75">
            Move the simulated illumination until the reflected wavelength reaches the green target
            band. This is a simplified learning model, not a laboratory instrument.
          </p>
        </div>
        <div className="rounded-2xl border border-aqua/30 bg-background/15 px-4 py-3 text-right">
          <span className="block font-mono text-[10px] uppercase tracking-wider text-aqua">
            Mission score
          </span>
          <strong className="mt-1 block font-mono text-2xl">
            {mission.complete ? "100%" : `${mission.score}%`}
          </strong>
          {completed && mission.complete && (
            <button
              type="button"
              onClick={() => setWavelength(470)}
              className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-aqua underline-offset-4 hover:underline"
            >
              Replay mission
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-aqua/25 bg-background/10 p-4">
        <div className="flex items-center justify-between gap-3 text-xs">
          <label htmlFor="wavelength-slider" className="font-medium">
            Illumination wavelength
          </label>
          <output htmlFor="wavelength-slider" className="font-mono text-aqua">
            {wavelength} nm · {mission.band}
          </output>
        </div>
        <input
          id="wavelength-slider"
          type="range"
          min="400"
          max="700"
          step="1"
          value={wavelength}
          onChange={(event) => setWavelength(Number(event.target.value))}
          className="mt-4 w-full accent-aqua"
          aria-describedby="wavelength-feedback"
        />
        <div className="mt-2 flex justify-between font-mono text-[10px] text-primary-foreground/55">
          <span>400 nm</span>
          <span>Target: {OPTICAL_LOCK_TARGET_NM} nm</span>
          <span>700 nm</span>
        </div>
        <p
          id="wavelength-feedback"
          aria-live="polite"
          className="mt-4 rounded-xl bg-background/15 px-3 py-2 text-xs text-primary-foreground/80"
        >
          {mission.complete
            ? "Mission complete. Optical Lock is recorded in your achievement history."
            : `${mission.distanceNm} nm from target. Adjust the light source and watch the simulated band move.${completed ? " Your achievement remains saved." : ""}`}
        </p>
      </div>
    </section>
  );
}

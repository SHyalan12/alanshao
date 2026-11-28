"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Ball from "@/components/games/Ball";
import { playSound } from "@/components/games/sound";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";
import { Backdrop, FrontLayer, KeeperLayer } from "./penalty/Pitch";
import {
  CHOICES,
  ROUNDS,
  endingOf,
  kickerAt,
  pickCpuDive,
  pickCpuShot,
  readRecord,
  tally,
  verdict,
  writeRecord,
  type Choice,
  type Kick,
  type MatchRecord,
  type Side,
} from "./penalty/rules";
import { BALL_SIZE, GOAL, SPOT, VIEW, buildScene, enterScene, playShot, resetScene, startParty, type Scene } from "./penalty/scene";

// Penalty shootout: three rounds against the computer, in the style of an old football video game.
// Each round the visitor takes a kick, then goes in goal. React keeps the score; GSAP moves the pitch.

// aim: waiting for a pick. flight: the kick is on its way. result: outcome on screen. done: full time.
type Phase = "aim" | "flight" | "result" | "done";
type Strings = (typeof content)["en" | "zh"]["life"]["games"]["penalty"];

const percent = (value: number, total: number) => `${(value / total) * 100}%`;
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

// ── Scoreboard ─────────────────────────────────────────────────────────────────────────

type MarkerState = "scored" | "missed" | "next" | "pending";
const MARKERS_SHOWN = 5; // In a long sudden death only the latest kicks fit on the board

// One light per kick. A goal is a solid disc, a save is a cross, so they differ by shape as well as colour.
function Marker({ state }: { state: MarkerState }) {
  return (
    <svg viewBox="0 0 14 14" className="block w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" focusable="false">
      {state === "scored" && <circle cx="7" cy="7" r="5.5" fill="#4ade80" />}
      {state === "missed" && <path d="M3 3l8 8M11 3l-8 8" stroke="#f87171" strokeWidth="2.6" strokeLinecap="square" />}
      {state === "next" && (
        <circle cx="7" cy="7" r="4.6" fill="none" stroke="#fbbf24" strokeWidth="1.8" className="animate-pulse motion-reduce:animate-none" />
      )}
      {state === "pending" && <circle cx="7" cy="7" r="4.6" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.4" />}
    </svg>
  );
}

// A small square in the colours of each kit, next to the name
function KitSwatch({ side }: { side: Side }) {
  return (
    <svg viewBox="0 0 10 10" className="block w-2.5 h-2.5 shrink-0" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      {side === "you" ? (
        <>
          <rect width="5" height="10" fill="#1d4f9e" />
          <rect x="5" width="5" height="10" fill="#a3123f" />
        </>
      ) : (
        <rect width="10" height="10" fill="#f59e0b" />
      )}
      <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="#ffffff" strokeOpacity="0.7" />
    </svg>
  );
}

function TeamColumn({
  side,
  name,
  kicks,
  slots,
  nextSlot,
  over,
  t,
}: {
  side: Side;
  name: string;
  kicks: Kick[];
  slots: number;
  nextSlot: number | null;
  over: boolean;
  t: Strings;
}) {
  const first = Math.max(0, slots - MARKERS_SHOWN);
  const kicking = nextSlot !== null;
  return (
    <div className={side === "you" ? "flex flex-col items-start gap-1.5 min-w-0" : "flex flex-col items-end gap-1.5 min-w-0"}>
      <p className={side === "you" ? "flex items-center gap-1.5" : "flex flex-row-reverse items-center gap-1.5"}>
        <KitSwatch side={side} />
        <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-white">{name}</span>
        {/* A small arrow marks whose kick it is */}
        <span aria-hidden="true" className={kicking ? "text-[10px] leading-none text-[#fbbf24]" : "text-[10px] leading-none text-transparent"}>
          {side === "you" ? "◀" : "▶"}
        </span>
      </p>
      <ol className="flex gap-1">
        {Array.from({ length: slots - first }, (_, i) => {
          const slot = first + i;
          const kick = kicks[slot];
          const state: MarkerState = kick ? (kick.scored ? "scored" : "missed") : slot === nextSlot ? "next" : "pending";
          return (
            <li key={slot}>
              <Marker state={state} />
              <span className="sr-only">
                {fill(t.kick, { n: slot + 1 })}: {kick ? (kick.scored ? t.scored : t.missed) : over ? t.notNeeded : t.notTaken}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ── The six buttons over the goal ──────────────────────────────────────────────────────

// The buttons cover the goal mouth plus a strip above the bar and a strip of grass in front of the line.
// That keeps each one at least 44px tall on the smallest phones, and leaves room for the two middle labels
// to sit above the keeper's head and at the keeper's feet instead of on top of the keeper.
const TAP = { top: GOAL.top - 10, bottom: GOAL.ground + 26 };

// Where the marker of each corner button sits inside its button, pulled toward the corner of the goal
const CORNER_SPOT: Record<"tl" | "tr" | "bl" | "br", { left: string; top: string }> = {
  tl: { left: "38%", top: "47%" },
  tr: { left: "62%", top: "47%" },
  bl: { left: "38%", top: "37%" },
  br: { left: "62%", top: "37%" },
};
// The chip label hangs just under the bar, the low label lies on the grass
const MIDDLE_SPOT = { chip: "top-[21%] sm:top-[27%]", low: "top-[75%]" };
// Which way the "dive here" arrow points
const CORNER_TURN: Record<"tl" | "tr" | "bl" | "br", string> = {
  tl: "rotate(-45deg)",
  tr: "rotate(45deg)",
  bl: "rotate(-135deg)",
  br: "rotate(135deg)",
};

const ICON = "block w-4 h-4 sm:w-5 sm:h-5 shrink-0";

// What is drawn inside a button. Shooting: a crosshair for the corners, an arc for the chip, a flat line for the low shot.
// In goal: an arrow for each dive, an up arrow for standing tall, a down arrow for getting down.
function ChoiceIcon({ choice, shooting }: { choice: Choice; shooting: boolean }) {
  const common = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 2.4, "aria-hidden": true, focusable: false } as const;
  if (choice === "chip") {
    return shooting ? (
      <svg {...common} className={ICON}>
        <path d="M3 16C5 4 13 2 17 12" />
        <path d="M17.6 6.5V12.4H11.8" />
      </svg>
    ) : (
      <svg {...common} className={ICON}>
        <path d="M10 17V4M4.5 9.5L10 4L15.5 9.5" />
      </svg>
    );
  }
  if (choice === "low") {
    return shooting ? (
      <svg {...common} className={ICON}>
        <path d="M2 13H17M12 8L17 13L12 18" />
        <path d="M2 18H8" strokeOpacity="0.5" />
      </svg>
    ) : (
      <svg {...common} className={ICON}>
        <path d="M10 3V16M4.5 10.5L10 16L15.5 10.5" />
      </svg>
    );
  }
  return shooting ? (
    <svg {...common} className={ICON}>
      <path d="M10 1V6M10 14V19M1 10H6M14 10H19" />
      <rect x="8.6" y="8.6" width="2.8" height="2.8" fill="currentColor" stroke="none" />
    </svg>
  ) : (
    <svg {...common} className={ICON} style={{ transform: CORNER_TURN[choice] }}>
      <path d="M10 17V4M4.5 9.5L10 4L15.5 9.5" />
    </svg>
  );
}

// The look of a button's marker: ready to be picked, picked (it flashes yellow and fades as the kick goes), or hidden
const CORNER_MARK = {
  ready:
    "absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full border-2 border-white/90 bg-black/45 text-white transition duration-150 group-hover:scale-110 group-hover:border-[#fde047] group-hover:bg-black/70 group-hover:text-[#fde047] group-active:scale-95 group-focus-visible:scale-110 group-focus-visible:border-[#fde047] group-focus-visible:text-[#fde047] group-focus-visible:ring-4 group-focus-visible:ring-[#fde047]/50",
  picked:
    "absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full border-2 border-[#fde047] bg-black/70 text-[#fde047] transition duration-500 ease-out opacity-0 scale-150 motion-reduce:scale-100",
  hidden:
    "absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-full border-2 border-white/90 bg-black/45 text-white transition duration-150 opacity-0 group-focus-visible:opacity-60 group-focus-visible:border-[#fde047]",
};
const MIDDLE_MARK = {
  ready:
    "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 rounded border-2 border-white/90 bg-black/55 text-white font-mono text-xs sm:text-sm font-bold tracking-wider uppercase whitespace-nowrap transition duration-150 group-hover:scale-110 group-hover:border-[#fde047] group-hover:bg-black/75 group-hover:text-[#fde047] group-active:scale-95 group-focus-visible:scale-110 group-focus-visible:border-[#fde047] group-focus-visible:text-[#fde047] group-focus-visible:ring-4 group-focus-visible:ring-[#fde047]/50",
  picked:
    "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 rounded border-2 border-[#fde047] bg-black/75 text-[#fde047] font-mono text-xs sm:text-sm font-bold tracking-wider uppercase whitespace-nowrap transition duration-500 ease-out opacity-0 scale-150 motion-reduce:scale-100",
  hidden:
    "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 rounded border-2 border-white/90 bg-black/55 text-white font-mono text-xs sm:text-sm font-bold tracking-wider uppercase whitespace-nowrap transition duration-150 opacity-0 group-focus-visible:opacity-60 group-focus-visible:border-[#fde047]",
};

// One line under the banner. The lines that are not showing stay in place, unseen, to hold the height.
const LINE = { shown: "col-start-1 row-start-1", hidden: "col-start-1 row-start-1 invisible" };

// ── The game ───────────────────────────────────────────────────────────────────────────

export default function PenaltyShootout() {
  const { lang } = useLanguage();
  const t = content[lang].life.games.penalty;

  const [kicks, setKicks] = useState<Kick[]>([]);
  const [phase, setPhase] = useState<Phase>("aim");
  const [picked, setPicked] = useState<Choice | null>(null);
  const [record, setRecord] = useState<MatchRecord>(readRecord);

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const firstButtonRef = useRef<HTMLButtonElement>(null);
  const scene = useRef<Scene | null>(null);
  const busy = useRef(false); // A kick is being played: ignore further input
  const refocus = useRef(false);

  // The kick being played. Once its outcome is on screen it is already counted in the list of kicks.
  const kickIndex = phase === "result" || phase === "done" ? Math.max(kicks.length - 1, 0) : kicks.length;
  const kicker = kickerAt(kickIndex);
  const shooting = kicker === "you";
  const round = Math.floor(kickIndex / 2) + 1;
  const score = tally(kicks);
  const aiming = phase === "aim";
  const over = phase === "done";
  const winner = verdict(kicks);

  // Collect the animated elements once, and leave nothing running when the visitor goes back
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const built = buildScene(root);
    scene.current = built;
    if (built) {
      resetScene(built);
      enterScene(built);
    }
    return () => {
      if (built) resetScene(built);
      scene.current = null;
      busy.current = false;
    };
  }, []);

  // Full time: fade the result in and hand the keyboard to "Play again"
  useEffect(() => {
    if (phase !== "done") return;
    againRef.current?.focus({ preventScroll: true });
    const panel = panelRef.current;
    if (!panel) return;
    // The panel starts out see-through (see its class), so it never shows for a frame before the fade begins
    const fade = gsap.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" });
    return () => {
      fade.kill();
    };
  }, [phase]);

  // After "Play again" that button is gone, so move focus back onto the goal
  useEffect(() => {
    if (phase === "aim" && refocus.current) {
      refocus.current = false;
      firstButtonRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const finish = (won: Side, current: Scene) => {
    const updated = won === "you" ? { ...record, wins: record.wins + 1 } : { ...record, losses: record.losses + 1 };
    setRecord(updated);
    writeRecord(updated);
    setPhase("done");
    playSound("whistle");
    // After the whistle: a happy jingle for a win, the sad little tune for a defeat
    current.jingle = gsap.delayedCall(0.5, () => playSound(won === "you" ? "best" : "gameOver"));
    if (won === "you") startParty(current);
  };

  // One press of a button is the visitor's shot or the visitor's dive, depending on whose kick it is
  const choose = (choice: Choice) => {
    const current = scene.current;
    if (!current || busy.current || phase !== "aim") return;
    busy.current = true;

    const side = kickerAt(kicks.length);
    // The computer only ever goes by the earlier kicks of this match, never by the choice just made
    const earlier = kicks.filter((kick) => kick.side === side).map((kick) => kick.shot);
    const shot = side === "you" ? choice : pickCpuShot(earlier);
    const keeper = side === "you" ? pickCpuDive(earlier) : choice;
    const scored = shot !== keeper;
    const next = [...kicks, { side, shot, keeper, scored }];
    const won = verdict(next);

    let word: string;
    if (side === "you") word = !scored ? t.words.saved : shot === "chip" ? t.words.panenka : t.words.goal;
    else word = !scored ? t.words.yourSave : shot === "chip" ? t.words.chipped : t.words.conceded;

    setPicked(choice);
    setPhase("flight");
    playShot(
      current,
      { kicker: side, shot, keeper, scored, word, cheer: (side === "you") === scored, final: won !== null },
      {
        kick: () => playSound("kick"),
        result: () => {
          setKicks(next);
          setPhase("result");
          // A goal for the visitor gets the fanfare; conceding one is just the thump of the ball in the net
          if (!scored) playSound("save");
          else playSound(side === "you" ? "goal" : "bounce");
        },
        end: () => {
          busy.current = false;
          setPicked(null);
          if (won) {
            finish(won, current);
          } else {
            setPhase("aim");
            enterScene(current);
          }
        },
      }
    );
  };

  const playAgain = () => {
    busy.current = false;
    refocus.current = true;
    setKicks([]);
    setPicked(null);
    setPhase("aim");
    const current = scene.current;
    if (current) {
      resetScene(current);
      enterScene(current);
    }
  };

  // The scoreboard shows three kicks a side, and grows by one for every round of sudden death
  const slots = Math.max(ROUNDS, round);
  const ownKicks = (side: Side) => kicks.filter((kick) => kick.side === side);
  const nextSlot = (side: Side) => (aiming || phase === "flight") && kicker === side ? Math.floor(kickIndex / 2) : null;

  // What a screen reader hears once a kick has landed: what happened, then either whose turn is next or the
  // final result. It is one message per kick, so nothing is cut off when the sides swap or the match ends.
  const scoreLine = fill(t.sayScore, { you: score.you.goals, cpu: score.cpu.goals });
  const scoreText = `${score.you.goals}–${score.cpu.goals}`;
  let announcement = "";
  const last = kicks[kicks.length - 1];
  if (last) {
    const what = fill(last.side === "you" ? t.sayYouShot : t.sayCpuShot, { spot: t.spots[last.shot], keeper: t.dives[last.keeper] });
    const outcome =
      last.side === "you" ? (last.scored ? t.results.goal : t.results.saved) : last.scored ? t.results.conceded : t.results.yourSave;
    const then = winner
      ? fill(t.sayFullTime, { result: winner === "you" ? t.youWin : t.youLose, score: scoreText, message: t.messages[endingOf(kicks, winner)] })
      : `${scoreLine} ${kickerAt(kicks.length) === "you" ? t.youShoot : t.youKeep}`;
    announcement = `${what} ${outcome} ${then}`;
  }

  return (
    // On a short laptop screen the game gets narrower, so the whole pitch still fits under the scoreboard
    <div ref={rootRef} className="mx-auto sm:max-w-[max(24rem,calc((100svh_-_18rem)_*_1.25))]">
      {/* Banner: whose turn it is and what to do. At full time it shows the all-time record. */}
      <div className="mb-3">
        <p className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100">
          {over ? (
            t.fullTime
          ) : (
            <>
              <span aria-hidden="true" className="mr-2">
                {shooting ? "⚽" : "🧤"}
              </span>
              <span className={shooting ? "text-barca-blue" : "text-barca-red"}>{shooting ? t.youShoot : t.youKeep}</span>
            </>
          )}
        </p>
        {/* The three lines share one grid cell, so the banner is always as tall as the longest and the pitch never jumps */}
        <div className="grid text-sm leading-5 text-gray-500 dark:text-gray-400">
          <p className={!over && shooting ? LINE.shown : LINE.hidden}>{t.hintShoot}</p>
          <p className={!over && !shooting ? LINE.shown : LINE.hidden}>{t.hintKeep}</p>
          <p className={over ? LINE.shown : LINE.hidden}>{fill(t.record, { w: record.wins, l: record.losses })}</p>
        </div>
      </div>

      {/* The screen: scoreboard on top, pitch below. It keeps its own colours in day and night mode. */}
      <div className="overflow-hidden select-none rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-[#12151c] font-mono border-b-2 border-black">
          <TeamColumn side="you" name={t.you} kicks={ownKicks("you")} slots={slots} nextSlot={nextSlot("you")} over={over} t={t} />
          <div className="flex flex-col items-center gap-1">
            <p className="flex items-center gap-2 px-3 rounded-sm bg-black text-[#fbbf24] text-2xl sm:text-3xl font-bold tabular-nums leading-snug">
              <span className="sr-only">{scoreLine}</span>
              <span aria-hidden="true" data-part="score-you" className="inline-block">
                {score.you.goals}
              </span>
              <span aria-hidden="true" className="text-[#fbbf24]/50">
                -
              </span>
              <span aria-hidden="true" data-part="score-cpu" className="inline-block">
                {score.cpu.goals}
              </span>
            </p>
            <p className="text-[10px] sm:text-xs tracking-widest uppercase text-white/60 whitespace-nowrap">
              {over ? t.fullTime : round > ROUNDS ? t.suddenDeath : fill(t.round, { n: round, total: ROUNDS })}
            </p>
          </div>
          <TeamColumn side="cpu" name={t.cpu} kicks={ownKicks("cpu")} slots={slots} nextSlot={nextSlot("cpu")} over={over} t={t} />
        </div>

        <div className="relative w-full aspect-[5/4] overflow-hidden bg-[#348c42]">
          <div data-part="world" className="absolute inset-0">
            <Backdrop ads={t.ads} />
            {/* The ball rests on the penalty spot. GSAP moves this wrapper. */}
            <div
              data-part="ball"
              className="absolute z-20 aspect-square pointer-events-none will-change-transform"
              style={{
                left: percent(SPOT.x - BALL_SIZE / 2, VIEW.w),
                top: percent(SPOT.y - BALL_SIZE / 2, VIEW.h),
                width: percent(BALL_SIZE, VIEW.w),
              }}
            >
              <Ball className="block w-full h-full" />
            </div>
            {/* The keeper wears the kit of whoever is in goal; the striker wears the other one */}
            <KeeperLayer side={shooting ? "cpu" : "you"} />
            <FrontLayer side={kicker} />
          </div>

          {/* The big word after each kick. GSAP writes the text and shows it. */}
          <div
            className="absolute inset-x-0 z-[35] flex items-center justify-center h-0 pointer-events-none"
            style={{ top: percent(46, VIEW.h) }}
            aria-hidden="true"
          >
            <p
              data-part="pop"
              className="font-mono text-3xl sm:text-6xl font-black italic tracking-tight whitespace-nowrap opacity-0"
              style={{ textShadow: "0.07em 0.07em 0 #0f172a, -0.04em -0.04em 0 #0f172a, 0.04em -0.04em 0 #0f172a, -0.04em 0.04em 0 #0f172a" }}
            />
          </div>

          {/* The six choices, laid over the goal mouth: three across, two down */}
          {!over && (
            <div
              role="group"
              aria-label={shooting ? t.youShoot : t.youKeep}
              className={aiming ? "absolute z-40 grid grid-cols-3 grid-rows-2" : "absolute z-40 grid grid-cols-3 grid-rows-2 pointer-events-none"}
              style={{
                left: percent(GOAL.left, VIEW.w),
                top: percent(TAP.top, VIEW.h),
                width: percent(GOAL.right - GOAL.left, VIEW.w),
                height: percent(TAP.bottom - TAP.top, VIEW.h),
              }}
            >
              {CHOICES.map((choice, i) => {
                const look = aiming ? "ready" : picked === choice && phase === "flight" ? "picked" : "hidden";
                return (
                  <button
                    key={choice}
                    type="button"
                    ref={i === 0 ? firstButtonRef : undefined}
                    onClick={() => choose(choice)}
                    aria-label={shooting ? t.shoot[choice] : t.keep[choice]}
                    aria-disabled={!aiming}
                    className="group relative cursor-pointer touch-manipulation outline-none"
                  >
                    {choice === "chip" || choice === "low" ? (
                      <span className={`${MIDDLE_MARK[look]} ${MIDDLE_SPOT[choice]}`}>
                        <ChoiceIcon choice={choice} shooting={shooting} />
                        {shooting ? t.labels[choice] : choice === "chip" ? t.labels.tall : t.labels.down}
                      </span>
                    ) : (
                      <span className={CORNER_MARK[look]} style={CORNER_SPOT[choice]}>
                        <ChoiceIcon choice={choice} shooting={shooting} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Full time: a small card low on the pitch, so the goal and the crowd stay in view behind it */}
          {over && winner && (
            <div ref={panelRef} className="absolute inset-0 z-50 flex items-end justify-center p-3 sm:p-4 bg-black/25 opacity-0">
              <div className="w-full max-w-sm max-h-full overflow-y-auto px-5 py-4 sm:px-8 sm:py-5 text-center rounded-lg border border-gray-100 dark:border-gray-700 bg-white/95 dark:bg-night/95 backdrop-blur-sm">
                <p className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 lining-nums tabular-nums">
                  {winner === "you" ? t.youWin : t.youLose}{" "}
                  <span className={winner === "you" ? "text-barca-blue" : "text-barca-red"}>{scoreText}</span>
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mt-2">{t.messages[endingOf(kicks, winner)]}</p>
                <button
                  type="button"
                  ref={againRef}
                  onClick={playAgain}
                  className="px-6 py-2.5 mt-4 bg-barca-blue text-white dark:text-gray-950 text-sm tracking-wide rounded hover:bg-barca-blue-hover transition-colors cursor-pointer"
                >
                  {t.playAgain}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

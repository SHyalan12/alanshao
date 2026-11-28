"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Ball from "@/components/games/Ball";
import { playSound } from "@/components/games/sound";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";

// Keepy Uppy: tap the ball to keep it off the ground.
// React only draws the frame around the game (score, hint, result). The ball itself is moved by a small
// engine that writes transforms straight to the page, so nothing re-renders while the ball is in the air.

type Phase = "ready" | "playing" | "over";

const BEST_KEY = "keepy-uppy-best";

// Layout, as shares of the stage
const GROUND = 0.86; // Where the ground line sits, from the top
// Where the ball waits before the first touch, as a share of the air above the ground. Low enough that the
// opening kick peaks just under the top edge instead of thudding into it.
const START_HEIGHT = 0.6;
const KEY_ZONE = 0.6; // Keyboard kicks only count once the ball has dropped below this share of the air

// Physics. Speeds are measured in "air heights" (the distance from the top of the stage to the ground),
// so the ball takes just as long to rise and fall on a phone as on a desktop.
const GRAVITY = 1.7; // Per second squared, on the first level
const KICK_PEAK = 0.48; // How far up a kick sends the ball
const MAX_STEP = 1 / 30; // Longest slice of time one frame may cover, so a slow frame cannot teleport the ball

// Difficulty comes in quiet steps, not a steady climb: every LEVEL_SIZE touches the game moves up one level,
// and nothing changes in between. Each level is only a slight notch quicker, so no single step stands out.
const LEVEL_SIZE = 5; // Touches per level
const FLIGHT_STEP = 0.94; // Each level, a kick keeps the ball in the air 94% as long as on the level before
const TOP_LEVEL = 9; // The game stops getting harder here (45 touches): about 43% less time in the air than at the start

// A kicked ball cannot be kicked again until it has spent this share of a full flight in the air, which is
// just before it would reach the top of its arc. Without it, hammering the ball pins it under the top edge
// and piles up points several times faster than playing properly.
const KICK_REST = 0.4;
const KEY_MISSES = 2; // Mistimed key presses forgiven per flight, so one early press is not fatal but hammering is
const RESTART_GUARD = 600; // Milliseconds after game over during which Restart ignores stray taps

const RING_COUNT = 3;
const POP_COUNT = 3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function readBest(): number {
  try {
    const saved = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
  } catch {
    return 0;
  }
}

function saveBest(best: number) {
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode or blocked storage: the best score just lasts for this visit
  }
}

// Which closing remark to show for a final score
function remarkIndex(score: number): number {
  if (score < 3) return 0;
  if (score < 10) return 1;
  if (score < 20) return 2;
  if (score < 35) return 3;
  return 4;
}

type Events = {
  onStart: () => void;
  onScore: (score: number, best: number, beatingBest: boolean) => void;
  onOver: (newBest: boolean) => void;
  onReady: () => void;
};

// The game engine. It owns the ball and everything that moves, and tells React only when the score or phase changes.
function createGame(stage: HTMLElement, scoreLabel: HTMLElement, events: Events) {
  const part = (name: string) => stage.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const parts = (name: string) => Array.from(stage.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));

  const ball = part("ball");
  const spin = part("spin");
  const squash = part("squash");
  const shadow = part("shadow");
  const milestone = part("milestone");
  const rings = parts("ring");
  const pops = parts("pop");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Stage size and the things worked out from it, all in pixels
  let width = 0;
  let height = 0;
  let ground = 0;
  let radius = 0;

  const b = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0 };

  let phase: Phase = "ready";
  let score = 0;
  let best = readBest();
  let bestAtStart = best;
  let resting = false;

  let frame = 0;
  let lastTime = 0;
  let lastKick = -Infinity;
  let lastBounce = -Infinity;
  let overAt = 0;
  let keyMisses = 0;
  let bestTimer: ReturnType<typeof setTimeout> | undefined;
  let ringIndex = 0;
  let popIndex = 0;
  let homeTween: gsap.core.Tween | null = null;
  let bobTween: gsap.core.Tween | null = null;

  const level = () => Math.min(TOP_LEVEL, Math.floor(score / LEVEL_SIZE));
  // A kick always reaches the same height, so stronger gravity is what shortens the time in the air.
  // Time in the air goes with one over the square root of gravity, hence the power of two.
  const gravity = () => (GRAVITY / FLIGHT_STEP ** (2 * level())) * ground;
  // How long a kick keeps the ball in the air on the current level, in milliseconds
  const flightTime = () => 2000 * Math.sqrt((2 * KICK_PEAK) / GRAVITY) * FLIGHT_STEP ** level();
  // Only a score that passes an earlier best is celebrated: a first ever game has nothing to beat
  const beatingBest = () => bestAtStart > 0 && score > bestAtStart;

  function draw() {
    if (!ball || !spin || !shadow) return;
    ball.style.transform = `translate3d(${b.x - radius}px, ${b.y - radius}px, 0)`;
    spin.style.transform = `rotate(${b.angle}deg)`;
    // The shadow shrinks and fades as the ball climbs, which makes its height easier to judge
    const lift = clamp((ground - radius - b.y) / (ground - radius), 0, 1);
    shadow.style.transform = `translate3d(${b.x - radius}px, ${ground - radius * 0.15}px, 0) scale(${1 - 0.5 * lift})`;
    shadow.style.opacity = String(1 - 0.75 * lift);
  }

  // A slow hover while the ball waits for the first touch
  function startBob() {
    bobTween?.kill();
    bobTween = null;
    if (reduced || !squash) return;
    bobTween = gsap.fromTo(
      squash,
      { y: 0 },
      { y: -radius * 0.16, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: -1 }
    );
  }

  function stopBob() {
    bobTween?.kill();
    bobTween = null;
    if (squash) gsap.set(squash, { y: 0 });
  }

  function placeAtStart() {
    b.x = width / 2;
    b.y = ground * START_HEIGHT;
    b.vx = 0;
    b.vy = 0;
    b.spin = 0;
  }

  // Read the stage size and resize everything to match. Runs once at the start and again whenever the stage changes size.
  function measure() {
    const nextWidth = stage.clientWidth;
    const nextHeight = stage.clientHeight;
    if (!nextWidth || !nextHeight || !ball || !shadow) return;
    if (nextWidth === width && nextHeight === height) return;

    // Keep a ball that is in flight in the same relative spot
    if (width && height) {
      const scaleX = nextWidth / width;
      const scaleY = nextHeight / height;
      b.x *= scaleX;
      b.y *= scaleY;
      b.vx *= scaleY;
      b.vy *= scaleY;
    }

    width = nextWidth;
    height = nextHeight;
    ground = height * GROUND;
    radius = clamp(Math.min(width, ground) * 0.085, 22, 40);

    ball.style.width = ball.style.height = `${radius * 2}px`;
    shadow.style.width = `${radius * 2}px`;
    shadow.style.height = `${radius * 0.3}px`;
    rings.forEach((ring) => {
      ring.style.width = ring.style.height = `${radius * 2.8}px`;
    });

    if (phase === "ready") {
      homeTween?.kill();
      homeTween = null;
      placeAtStart();
      startBob();
    } else {
      b.x = clamp(b.x, radius, width - radius);
      if (resting) b.y = ground - radius;
    }

    draw();
    ball.style.opacity = "1";
    shadow.style.visibility = "visible";
  }

  function bounceSound(now: number) {
    if (phase !== "playing" || now - lastBounce < 80) return;
    lastBounce = now;
    playSound("bounce");
  }

  function squashBall(amount: number, origin: string, duration: number, ease: string) {
    if (reduced || !squash) return;
    gsap.fromTo(
      squash,
      { scaleX: 1 + amount, scaleY: 1 - amount, transformOrigin: origin },
      { scaleX: 1, scaleY: 1, duration, ease, overwrite: "auto" }
    );
  }

  function land(now: number) {
    phase = "over";
    overAt = now;
    b.y = ground - radius;
    b.vy = -b.vy * 0.42;
    b.vx *= 0.7;
    squashBall(0.16, "50% 100%", 0.3, "power2.out");
    playSound("gameOver");
    const newBest = beatingBest();
    if (newBest) bestTimer = setTimeout(() => playSound("best"), 520);
    events.onOver(newBest);
  }

  function step(dt: number, now: number) {
    if (!resting) b.vy += gravity() * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= Math.exp(-0.3 * dt); // A little air resistance, so the ball does not ping between the walls forever
    b.angle += b.spin * dt;

    // Side walls
    if (b.x < radius) {
      b.x = radius;
      b.vx = Math.abs(b.vx) * 0.72;
      b.spin *= -0.6;
      bounceSound(now);
    } else if (b.x > width - radius) {
      b.x = width - radius;
      b.vx = -Math.abs(b.vx) * 0.72;
      b.spin *= -0.6;
      bounceSound(now);
    }

    // Top edge
    if (b.y < radius) {
      b.y = radius;
      b.vy = Math.abs(b.vy) * 0.5;
      bounceSound(now);
    }

    // Ground
    if (b.y + radius >= ground) {
      if (phase === "playing") {
        land(now);
      } else if (!resting) {
        // After the game is over the ball takes a few smaller bounces, then rolls to a stop
        b.y = ground - radius;
        if (b.vy > ground * 0.2) {
          b.vy = -b.vy * 0.42;
          squashBall(0.08, "50% 100%", 0.25, "power2.out");
        } else {
          b.vy = 0;
          resting = true;
        }
      }
    }

    if (resting) {
      b.y = ground - radius;
      b.vx *= Math.exp(-2.5 * dt);
      b.spin = (b.vx / radius) * (180 / Math.PI); // Rolling, not sliding
      if (Math.abs(b.vx) < 3) stopLoop();
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - lastTime) / 1000, MAX_STEP);
    lastTime = now;
    if (dt > 0) step(dt, now);
    draw();
  }

  function startLoop() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  // The little flourishes around a touch: a ring where it landed, a "+1", and a pop on the score
  function celebrate(px: number, py: number, offset: number) {
    if (reduced) return;

    const ring = rings[ringIndex++ % Math.max(1, rings.length)];
    if (ring) {
      gsap.fromTo(
        ring,
        { x: px, y: py, xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0.9 },
        { scale: 1, opacity: 0, duration: 0.5, ease: "power1.out", overwrite: true }
      );
    }

    // The "+1" floats up beside the ball, on the side that was touched, so the ball does not fly over it
    const pop = pops[popIndex++ % Math.max(1, pops.length)];
    if (pop) {
      const side = offset < 0 ? -1 : 1;
      const x = clamp(b.x + side * radius * 1.7, 20, width - 20);
      const y = Math.max(b.y, radius * 2.4);
      gsap.killTweensOf(pop);
      gsap.fromTo(
        pop,
        { x, y, xPercent: -50, yPercent: -50, scale: 0.6 },
        { y: y - radius * 1.2, scale: 1, duration: 0.7, ease: "power2.out" }
      );
      gsap.fromTo(pop, { opacity: 1 }, { opacity: 0, duration: 0.7, ease: "power2.in" });
    }

    gsap.fromTo(scoreLabel, { scale: 1.35 }, { scale: 1, duration: 0.35, ease: "back.out(3)", overwrite: true });

    // Every tenth touch gets a big, faint number in the middle of the stage
    if (milestone && score % 10 === 0) {
      milestone.textContent = String(score);
      gsap.fromTo(
        milestone,
        { opacity: 0, scale: 0.85 },
        {
          keyframes: [
            { opacity: 1, scale: 1, duration: 0.25, ease: "power2.out" },
            { opacity: 0, duration: 0.9, delay: 0.3, ease: "power1.in" },
          ],
          overwrite: true,
        }
      );
    }
  }

  // offset runs from -1 (touched the left edge of the ball) to 1 (the right edge)
  function kick(offset: number, px: number, py: number, now: number) {
    if (phase === "ready") {
      phase = "playing";
      bestAtStart = best;
      homeTween?.kill();
      homeTween = null;
      stopBob();
      events.onStart();
      startLoop();
    }

    score += 1;
    lastKick = now;
    keyMisses = 0;

    const hard = level() / TOP_LEVEL; // 0 on the first level, 1 on the last
    // A kick sets the upward speed outright, so every touch feels the same however fast the ball was falling
    b.vy = -Math.sqrt(2 * gravity() * KICK_PEAK * ground) * (1 - 0.12 * Math.abs(offset));
    // Touch the left side and the ball goes right, and the other way round. It also gets a little livelier with each level.
    // Sideways speed is measured against the stage width when the stage is narrow, so an off-centre touch
    // carries the ball the same share of the way across a phone as across a desktop.
    const across = Math.min(ground, width * 0.65);
    const side = (0.7 + 0.6 * hard) * across;
    const wobble = (Math.random() * 2 - 1) * (0.04 + 0.2 * hard) * across;
    b.vx = b.vx * 0.25 - Math.sign(offset) * Math.abs(offset) ** 1.25 * side + wobble;
    b.spin = (b.vx / radius) * (180 / Math.PI) * 0.9;

    if (score > best) {
      best = score;
      saveBest(best);
    }

    playSound("kick");
    squashBall(0.18, "50% 50%", 0.45, "elastic.out(1, 0.45)");
    celebrate(px, py, offset);
    events.onScore(score, best, beatingBest());
  }

  // A tap or click somewhere on the stage. It only counts if it lands on (or very near) the ball.
  function pointerKick(clientX: number, clientY: number, touch: boolean) {
    if (phase === "over" || !radius) return;
    const now = performance.now();
    if (phase === "playing" && now - lastKick < KICK_REST * flightTime()) return;
    const rect = stage.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    // Fingers are less precise than a mouse pointer, so touch gets a more forgiving target
    const reach = touch ? Math.max(radius * 1.75, 40) : radius * 1.4;
    const dx = px - b.x;
    const dy = py - b.y;
    if (dx * dx + dy * dy > reach * reach) return;
    kick(clamp(dx / reach, -1, 1), px, py, now);
  }

  // Space or Enter. There is no aiming with a key, so the skill is timing: it only counts once the ball is
  // falling and has dropped below the dashed line. A couple of mistimed presses are forgiven; after that the
  // key sits out the rest of the flight, so hammering it does not work.
  function keyKick() {
    if (phase === "over" || !radius) return;
    if (phase === "playing") {
      if (keyMisses > KEY_MISSES) return;
      const inZone = b.y > ground * KEY_ZONE && b.vy > 0;
      if (!inZone) {
        keyMisses += 1;
        return;
      }
    }
    const offset = Math.random() * 0.9 - 0.45;
    kick(offset, b.x + offset * radius, b.y + radius * 0.6, performance.now());
  }

  // Back to the start. Returns false when it is too soon after game over, so a stray tap cannot restart by accident.
  function restart(): boolean {
    if (phase !== "over") return false;
    if (performance.now() - overAt < RESTART_GUARD) return false;

    stopLoop();
    clearTimeout(bestTimer);
    phase = "ready";
    score = 0;
    resting = false;
    b.vx = 0;
    b.vy = 0;
    b.spin = 0;

    const home = { x: width / 2, y: ground * START_HEIGHT, angle: Math.round(b.angle / 360) * 360 };
    homeTween?.kill();
    if (reduced) {
      Object.assign(b, home);
      draw();
      startBob();
    } else {
      // The ball hops back up to the middle
      homeTween = gsap.to(b, { ...home, duration: 0.5, ease: "power3.out", onUpdate: draw, onComplete: startBob });
    }

    events.onReady();
    return true;
  }

  // Frantic tapping should not drag the page around while a game is in progress
  function blockScroll(event: TouchEvent) {
    if (phase === "playing" && event.cancelable) event.preventDefault();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(stage);
  stage.addEventListener("touchmove", blockScroll, { passive: false });
  measure();

  function destroy() {
    stopLoop();
    clearTimeout(bestTimer);
    observer.disconnect();
    stage.removeEventListener("touchmove", blockScroll);
    homeTween?.kill();
    bobTween?.kill();
    gsap.killTweensOf([squash, milestone, scoreLabel, ...rings, ...pops].filter(Boolean));
    // Leave the page as we found it, so setting up a second time starts from a clean slate
    gsap.set([squash, scoreLabel].filter(Boolean), { clearProps: "transform" });
    gsap.set([milestone, ...rings, ...pops].filter(Boolean), { opacity: 0 });
  }

  return { pointerKick, keyKick, restart, destroy };
}

type Game = ReturnType<typeof createGame>;

export default function KeepyUppy() {
  const { lang } = useLanguage();
  const t = content[lang].life.games.keepy;

  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [beatingBest, setBeatingBest] = useState(false);
  const [newBest, setNewBest] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const gameRef = useRef<Game | null>(null);

  // Start the engine once the stage is on the page, and shut it down cleanly when the game is closed
  useEffect(() => {
    const stage = stageRef.current;
    const scoreLabel = scoreRef.current;
    if (!stage || !scoreLabel) return;

    const game = createGame(stage, scoreLabel, {
      onStart: () => {
        setPhase("playing");
        setNewBest(false);
      },
      onScore: (nextScore, nextBest, beating) => {
        setScore(nextScore);
        setBest(nextBest);
        setBeatingBest(beating);
      },
      onOver: (isNewBest) => {
        setNewBest(isNewBest);
        setPhase("over");
      },
      onReady: () => {
        setPhase("ready");
        setScore(0);
        setBeatingBest(false);
      },
    });
    gameRef.current = game;

    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  // When the game ends, bring in the result and hand keyboard focus to Restart
  useEffect(() => {
    if (phase !== "over") return;
    restartRef.current?.focus({ preventScroll: true });
    const panel = panelRef.current;
    if (!panel) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = gsap.fromTo(
      panel,
      { opacity: 0, y: reduced ? 0 : 10 },
      { opacity: 1, y: 0, duration: 0.35, delay: 0.25, ease: "power2.out" }
    );
    return () => {
      tween.kill();
    };
  }, [phase]);

  const restart = () => {
    if (gameRef.current?.restart()) stageRef.current?.focus({ preventScroll: true });
  };

  const announcement =
    phase === "over"
      ? `${t.announce.replace("{score}", String(score)).replace("{best}", String(best))}${newBest ? ` ${t.newBest}` : ""}`
      : "";

  return (
    <div className="relative w-full aspect-[4/5] sm:aspect-[4/3] max-h-[75svh] overflow-hidden bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-gray-100 dark:border-gray-700 rounded-lg">
      {/* Score and personal best */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between px-5 pt-4 pointer-events-none select-none">
        <div>
          <p className="text-xs tracking-widest uppercase text-gray-400 dark:text-gray-500">{t.score}</p>
          <p
            ref={scoreRef}
            className="origin-left font-serif text-3xl font-semibold lining-nums tabular-nums text-gray-900 dark:text-gray-100"
          >
            {score}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs tracking-widest uppercase text-gray-400 dark:text-gray-500">{t.best}</p>
          <p
            className={
              beatingBest
                ? "font-serif text-3xl font-semibold lining-nums tabular-nums transition-colors text-barca-red"
                : "font-serif text-3xl font-semibold lining-nums tabular-nums transition-colors text-gray-400 dark:text-gray-500"
            }
          >
            {best}
          </p>
        </div>
      </div>

      {/* Hint before the first touch */}
      <p
        className={
          phase === "ready"
            ? "absolute inset-x-0 top-[66%] px-5 text-center text-sm text-gray-500 dark:text-gray-400 pointer-events-none select-none transition-opacity duration-300 opacity-100"
            : "absolute inset-x-0 top-[66%] px-5 text-center text-sm text-gray-500 dark:text-gray-400 pointer-events-none select-none transition-opacity duration-300 opacity-0"
        }
        aria-hidden={phase !== "ready"}
      >
        {t.hintStart}
      </p>

      {/* The playing area: everything that moves lives in here and is positioned by the engine */}
      <div
        ref={stageRef}
        role="button"
        tabIndex={0}
        aria-label={t.areaLabel}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          gameRef.current?.pointerKick(e.clientX, e.clientY, e.pointerType !== "mouse");
        }}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault(); // Space would otherwise scroll the page
          if (!e.repeat) gameRef.current?.keyKick();
        }}
        // Screen readers "press" the area with a click that no pointer made (detail 0): treat it like the key
        onClick={(e) => {
          if (e.detail === 0) gameRef.current?.keyKick();
        }}
        className="group absolute inset-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-barca-blue/60 select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
        // While a game is on, touches belong to the game. Otherwise the page scrolls as usual (but never double-tap zooms).
        style={{ touchAction: phase === "playing" ? "none" : "manipulation" }}
      >
        {/* Ground. For keyboard players it also carries the hint about the timing line, out of the ball's way */}
        <div
          className="absolute inset-x-0 bottom-0 flex items-center justify-center px-5 border-t border-gray-200 dark:border-gray-700 bg-barca-blue/5"
          style={{ top: `${GROUND * 100}%` }}
          aria-hidden="true"
        >
          {phase === "playing" && (
            <span className="text-center text-xs text-gray-500 dark:text-gray-400 opacity-0 group-focus-visible:opacity-100 transition-opacity">
              {t.keyHint}
            </span>
          )}
        </div>

        {/* Timing line for keyboard players: only visible while the stage has keyboard focus */}
        {phase === "playing" && (
          <div
            className="absolute inset-x-0 border-t border-dashed border-barca-blue/40 opacity-0 group-focus-visible:opacity-100 transition-opacity"
            style={{ top: `${GROUND * KEY_ZONE * 100}%` }}
          />
        )}

        {/* Big faint number that flashes up every tenth touch */}
        <div
          data-part="milestone"
          className="absolute inset-x-0 top-[22%] text-center font-serif text-8xl sm:text-9xl font-bold lining-nums text-barca-blue/10 opacity-0 pointer-events-none"
          aria-hidden="true"
        />

        <div
          data-part="shadow"
          className="invisible absolute left-0 top-0 rounded-[50%] bg-gray-900/15 dark:bg-black/50 blur-[1px] pointer-events-none will-change-transform"
          aria-hidden="true"
        />

        <div data-part="ball" className="absolute left-0 top-0 opacity-0 cursor-pointer will-change-transform">
          <div data-part="squash" className="w-full h-full">
            <div data-part="spin" className="w-full h-full">
              <Ball className="block w-full h-full" />
            </div>
          </div>
        </div>

        {/* Touch feedback: rings and "+1"s, reused in turn */}
        {Array.from({ length: RING_COUNT }, (_, i) => (
          <div
            key={`ring-${i}`}
            data-part="ring"
            className="absolute left-0 top-0 rounded-full border-2 border-barca-blue/50 opacity-0 pointer-events-none"
            aria-hidden="true"
          />
        ))}
        {Array.from({ length: POP_COUNT }, (_, i) => (
          <span
            key={`pop-${i}`}
            data-part="pop"
            className="absolute left-0 top-0 font-serif text-xl font-semibold lining-nums text-barca-blue opacity-0 pointer-events-none"
            aria-hidden="true"
          >
            +1
          </span>
        ))}
      </div>

      {/* Result */}
      {phase === "over" && (
        <div className="absolute inset-x-0 top-0 flex items-center justify-center px-5 pointer-events-none" style={{ height: `${GROUND * 100}%` }}>
          <div ref={panelRef} className="flex flex-col items-center text-center opacity-0">
            <p className="text-xs tracking-widest uppercase text-gray-400 dark:text-gray-500 mb-1">{t.gameOver}</p>
            <p className="font-serif text-6xl font-bold lining-nums text-gray-900 dark:text-gray-100 mb-2">{score}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t.remarks[remarkIndex(score)]}</p>
            {newBest && <p className="text-sm text-barca-red mt-1">{t.newBest}</p>}
            <button
              type="button"
              ref={restartRef}
              onClick={restart}
              className="mt-5 px-6 py-2.5 bg-barca-blue text-white dark:text-gray-950 text-sm tracking-wide rounded hover:bg-barca-blue-hover transition-colors cursor-pointer pointer-events-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-barca-blue"
            >
              {t.restart}
            </button>
          </div>
        </div>
      )}

      {/* Read out the result for screen readers */}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

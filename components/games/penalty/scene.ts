import gsap from "gsap";
import type { Choice, Side } from "./rules";

// Everything that moves on the pitch. React draws the scene once; GSAP then moves the ball, the keeper,
// the striker, the net and the crowd directly, so a kick never waits on a re-render.

type Point = { x: number; y: number };

// ── Geometry, in SVG units (the screen is 400 × 320) ───────────────────────────────────

export const VIEW = { w: 400, h: 320 };
export const STAND_BOTTOM = 98; // Where the crowd ends and the wall along the pitch begins
export const PITCH_TOP = 116; // Where the grass begins
export const GOAL = { left: 50, right: 350, top: 72, ground: 188 };
// The back of the net is a smaller rectangle, which gives the goal its depth
export const NET = { left: 76, right: 324, top: 92, bottom: 180 };
export const SPOT: Point = { x: 200, y: 282 }; // Center of the ball as it rests on the penalty spot
export const BALL_SIZE = 30;
const FAR_SCALE = 0.5; // How small the ball looks once it reaches the goal

// Where the ball ends up for each choice
const TARGETS: Record<Choice, Point> = {
  tl: { x: 90, y: 98 },
  tr: { x: 310, y: 98 },
  bl: { x: 88, y: 172 },
  br: { x: 312, y: 172 },
  chip: { x: 200, y: 86 },
  low: { x: 200, y: 176 },
};

// ── The net: a grid of lines we can bend when a goal goes in ───────────────────────────

const COLS = 17;
const ROWS = 9;
const colX = (i: number) => NET.left + (i * (NET.right - NET.left)) / (COLS - 1);
const rowY = (j: number) => NET.top + (j * (NET.bottom - NET.top)) / (ROWS - 1);
const frontX = (i: number) => GOAL.left + (i * (GOAL.right - GOAL.left)) / (COLS - 1);
const frontY = (j: number) => GOAL.top + (j * (GOAL.ground - GOAL.top)) / (ROWS - 1);

// Where one knot of the net sits. With a bulge, knots near the ball are pushed outward (the edges stay pinned).
function netKnot(i: number, j: number, center: Point, amount: number): string {
  const x = colX(i);
  const y = rowY(j);
  const pinned = i === 0 || i === COLS - 1 || j === 0 || j === ROWS - 1;
  if (amount === 0 || pinned) return `${x.toFixed(1)},${y.toFixed(1)}`;
  const dx = x - center.x;
  const dy = y - center.y;
  const push = 0.45 * amount * Math.exp(-(dx * dx + dy * dy) / (2 * 32 * 32));
  return `${(x + dx * push).toFixed(1)},${(y + dy * push).toFixed(1)}`;
}

type NetLine = { vertical: boolean; index: number };

export const NET_LINES: NetLine[] = [
  ...Array.from({ length: COLS }, (_, index) => ({ vertical: true, index })),
  ...Array.from({ length: ROWS }, (_, index) => ({ vertical: false, index })),
];

export function netLinePoints(line: NetLine, center: Point, amount: number): string {
  return line.vertical
    ? Array.from({ length: ROWS }, (_, j) => netKnot(line.index, j, center, amount)).join(" ")
    : Array.from({ length: COLS }, (_, i) => netKnot(i, line.index, center, amount)).join(" ");
}

// The roof and the two sides of the net never move, so they are one static path
export const NET_SIDES = [
  ...Array.from({ length: COLS }, (_, i) => `M${frontX(i).toFixed(1)} ${GOAL.top}L${colX(i).toFixed(1)} ${NET.top}`),
  ...Array.from({ length: ROWS }, (_, j) => `M${GOAL.left} ${frontY(j).toFixed(1)}L${NET.left} ${rowY(j).toFixed(1)}`),
  ...Array.from({ length: ROWS }, (_, j) => `M${GOAL.right} ${frontY(j).toFixed(1)}L${NET.right} ${rowY(j).toFixed(1)}`),
  // One extra line halfway back on each panel
  `M63 82H337`,
  `M63 82V184`,
  `M337 82V184`,
].join("");

// ── The keeper: a blocky figure drawn around the middle of the body ────────────────────

const KEEPER_SCALE = 0.92; // The figure is drawn a little big, then shrunk to fit under the bar
export const KEEPER: Point = { x: 200, y: GOAL.ground - 46 * KEEPER_SCALE }; // Body center when standing on the line
export const SHOULDER: Point = { x: 11, y: -26 };
export const HIP: Point = { x: 6, y: 12 };
export const ARM = 34; // From the shoulder to the middle of the glove
export const LEG = 34;
const REACH = 60 * KEEPER_SCALE; // From the body center to the gloves when both arms are stretched overhead

// Angles are in degrees. Arms and legs hang straight down at 0.
type KeeperPose = { x: number; y: number; rot: number; armL: number; armR: number; legL: number; legR: number };

export const KEEPER_READY: KeeperPose = { x: 0, y: 0, rot: 0, armL: 52, armR: -52, legL: 10, legR: -10 };

const sideOf = (choice: Choice) => (TARGETS[choice].x < KEEPER.x ? -1 : 1);
const isHigh = (choice: Choice) => choice === "tl" || choice === "tr";
const isMiddle = (choice: Choice) => choice === "chip" || choice === "low";

// The pose once the keeper has committed, with the gloves exactly on the spot they chose
function commitPose(choice: Choice): KeeperPose {
  // Standing tall: a small hop with both gloves above the head, where a chip comes down
  if (choice === "chip") return { x: 0, y: -4, rot: 0, armL: 190, armR: -190, legL: 4, legR: -4 };
  // Getting down: knees wide, both gloves on the grass, where a low shot arrives
  if (choice === "low") return { x: 0, y: 20 * KEEPER_SCALE, rot: 0, armL: -15, armR: 15, legL: 62, legR: -62 };
  const target = TARGETS[choice];
  const side = sideOf(choice);
  const rot = side * (isHigh(choice) ? 60 : 84);
  const angle = (rot * Math.PI) / 180;
  return {
    x: target.x - REACH * Math.sin(angle) - KEEPER.x,
    y: target.y + REACH * Math.cos(angle) - KEEPER.y,
    rot,
    armL: 188,
    armR: -188,
    legL: side < 0 ? 4 : 24,
    legR: side < 0 ? -24 : -4,
  };
}

// After a dive the keeper comes down flat on the grass
function landPose(choice: Choice, dive: KeeperPose): KeeperPose {
  const side = sideOf(choice);
  return { ...dive, x: dive.x + side * 8, y: GOAL.ground - 13 * KEEPER_SCALE - KEEPER.y, rot: side * 90 };
}

// How long the keeper takes to get there, in seconds
const COMMIT: Record<Choice, number> = { tl: 0.36, tr: 0.36, bl: 0.34, br: 0.34, chip: 0.3, low: 0.24 };

// ── The striker: seen from behind, standing a step to the left of the ball ─────────────

const STRIKER_SCALE = 1.12; // A little bigger than the keeper, being closer to us
type StrikerPose = { x: number; y: number; leg: number; armL: number; armR: number };

export const STRIKER_READY: StrikerPose = { x: 150, y: 252, leg: 0, armL: 10, armR: -10 };
const STRIKER_AT_BALL = { x: 170, y: 249 };

// ── Timings for one kick, in seconds ───────────────────────────────────────────────────

const RUN_UP = 0.14; // The step before the boot meets the ball
// The low shot is a rocket; the chip takes its time
const FLIGHT: Record<Choice, number> = { tl: 0.42, tr: 0.42, bl: 0.4, br: 0.4, low: 0.3, chip: 1 };
const SHOW = 0.95; // How long the outcome stays on screen
const RESET = 0.32; // Clearing the pitch for the next kick

// ── The scene ──────────────────────────────────────────────────────────────────────────
// Everything GSAP touches is collected once, so the functions below never need React.

export type Scene = {
  world: HTMLElement;
  ball: HTMLElement;
  pop: HTMLElement;
  shadow: SVGElement;
  keeper: SVGElement;
  keeperShadow: SVGElement;
  armL: SVGElement;
  armR: SVGElement;
  legL: SVGElement;
  legR: SVGElement;
  striker: SVGElement;
  strikerLeg: SVGElement;
  strikerArmL: SVGElement;
  strikerArmR: SVGElement;
  net: SVGElement[];
  crowd: SVGElement[];
  flashes: SVGElement[];
  confetti: SVGElement[];
  scores: Record<Side, HTMLElement | null>;
  pose: KeeperPose;
  strikerPose: StrikerPose;
  reduced: boolean;
  idle: gsap.core.Tween | null;
  party: gsap.core.Tween | null;
  shot: gsap.core.Timeline | null;
  entrance: gsap.core.Timeline | null;
  jingle: gsap.core.Tween | null;
};

export function buildScene(root: HTMLElement): Scene | null {
  const one = <T extends Element>(name: string) => root.querySelector<T>(`[data-part="${name}"]`);
  const all = (name: string) => Array.from(root.querySelectorAll<SVGElement>(`[data-part="${name}"]`));
  const world = one<HTMLElement>("world");
  const ball = one<HTMLElement>("ball");
  const pop = one<HTMLElement>("pop");
  const shadow = one<SVGElement>("shadow");
  const keeper = one<SVGElement>("keeper");
  const keeperShadow = one<SVGElement>("keeper-shadow");
  const armL = one<SVGElement>("arm-l");
  const armR = one<SVGElement>("arm-r");
  const legL = one<SVGElement>("leg-l");
  const legR = one<SVGElement>("leg-r");
  const striker = one<SVGElement>("striker");
  const strikerLeg = one<SVGElement>("striker-leg");
  const strikerArmL = one<SVGElement>("striker-arm-l");
  const strikerArmR = one<SVGElement>("striker-arm-r");
  if (!world || !ball || !pop || !shadow || !keeper || !keeperShadow || !armL || !armR || !legL || !legR) return null;
  if (!striker || !strikerLeg || !strikerArmL || !strikerArmR) return null;
  return {
    world,
    ball,
    pop,
    shadow,
    keeper,
    keeperShadow,
    armL,
    armR,
    legL,
    legR,
    striker,
    strikerLeg,
    strikerArmL,
    strikerArmR,
    net: all("net-line"),
    crowd: all("crowd"),
    flashes: all("flash"),
    confetti: all("confetti"),
    scores: { you: one<HTMLElement>("score-you"), cpu: one<HTMLElement>("score-cpu") },
    pose: { ...KEEPER_READY },
    strikerPose: { ...STRIKER_READY },
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    idle: null,
    party: null,
    shot: null,
    entrance: null,
    jingle: null,
  };
}

export const keeperTransform = (pose: KeeperPose) =>
  `translate(${(KEEPER.x + pose.x).toFixed(2)} ${(KEEPER.y + pose.y).toFixed(2)}) rotate(${pose.rot.toFixed(2)}) scale(${KEEPER_SCALE})`;
export const strikerTransform = (pose: StrikerPose) =>
  `translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) scale(${STRIKER_SCALE})`;
export const limbTransform = (angle: number, joint: Point) => `rotate(${angle.toFixed(2)} ${joint.x} ${joint.y})`;

// Write the current poses of both figures to the page
function drawFigures(scene: Scene) {
  const { pose, strikerPose } = scene;
  scene.keeper.setAttribute("transform", keeperTransform(pose));
  scene.armL.setAttribute("transform", limbTransform(pose.armL, { x: -SHOULDER.x, y: SHOULDER.y }));
  scene.armR.setAttribute("transform", limbTransform(pose.armR, SHOULDER));
  scene.legL.setAttribute("transform", limbTransform(pose.legL, { x: -HIP.x, y: HIP.y }));
  scene.legR.setAttribute("transform", limbTransform(pose.legR, HIP));
  scene.keeperShadow.setAttribute("cx", (KEEPER.x + pose.x).toFixed(2));
  scene.striker.setAttribute("transform", strikerTransform(strikerPose));
  scene.strikerLeg.setAttribute("transform", limbTransform(strikerPose.leg, HIP));
  scene.strikerArmL.setAttribute("transform", limbTransform(strikerPose.armL, { x: -SHOULDER.x, y: SHOULDER.y }));
  scene.strikerArmR.setAttribute("transform", limbTransform(strikerPose.armR, SHOULDER));
}

function drawNet(scene: Scene, center: Point, amount: number) {
  scene.net.forEach((line, i) => {
    const spec = NET_LINES[i];
    if (spec) line.setAttribute("points", netLinePoints(spec, center, amount));
  });
}

function stopIdle(scene: Scene) {
  scene.idle?.kill();
  scene.idle = null;
}

// While waiting for a kick the keeper shifts from foot to foot
function startIdle(scene: Scene) {
  stopIdle(scene);
  if (scene.reduced) return;
  const clock = { t: 0 };
  scene.idle = gsap.to(clock, {
    t: Math.PI * 2,
    duration: 1.9,
    ease: "none",
    repeat: -1,
    onUpdate: () => {
      const sway = Math.sin(clock.t);
      const bob = Math.abs(Math.sin(clock.t * 2));
      scene.pose.x = 7 * sway;
      scene.pose.y = -1.6 * bob;
      scene.pose.rot = 2.5 * sway;
      scene.pose.armL = KEEPER_READY.armL + 8 * bob;
      scene.pose.armR = KEEPER_READY.armR - 8 * bob;
      drawFigures(scene);
    },
  });
}

// Put every moving part back where a kick starts from. Whether the figures and the ball are visible is left alone.
function settle(scene: Scene) {
  gsap.set(scene.ball, { xPercent: 0, yPercent: 0, scale: 1, rotation: 0, zIndex: 20 });
  gsap.set(scene.shadow, { attr: { cx: SPOT.x, cy: SPOT.y + 15, rx: 14, ry: 3.4 } });
  gsap.set(scene.pop, { opacity: 0, scale: 1 });
  gsap.set(scene.world, { y: 0 });
  gsap.set(scene.crowd, { y: 0 });
  gsap.set([...scene.flashes, ...scene.confetti], { opacity: 0 });
  Object.assign(scene.pose, KEEPER_READY);
  Object.assign(scene.strikerPose, STRIKER_READY);
  drawFigures(scene);
  drawNet(scene, SPOT, 0);
}

const actors = (scene: Scene) => [scene.keeper, scene.keeperShadow, scene.striker, scene.ball, scene.shadow];

// A clean pitch with nothing left moving: used for a new match and when the visitor leaves
export function resetScene(scene: Scene) {
  stopIdle(scene);
  scene.shot?.kill();
  scene.shot = null;
  scene.entrance?.kill();
  scene.entrance = null;
  scene.jingle?.kill();
  scene.jingle = null;
  scene.party?.kill();
  scene.party = null;
  settle(scene);
  gsap.set(actors(scene), { opacity: 1 });
  (["you", "cpu"] as const).forEach((side) => {
    const score = scene.scores[side];
    if (score) gsap.set(score, { scale: 1 });
  });
}

// The two players blink onto the pitch, old video game style. Used whenever the sides swap.
export function enterScene(scene: Scene) {
  scene.entrance?.kill();
  scene.entrance = null;
  if (scene.reduced) {
    gsap.set(actors(scene), { opacity: 1 });
  } else {
    const tl = gsap.timeline();
    scene.entrance = tl;
    tl.set([scene.keeperShadow, scene.shadow], { opacity: 1 }, 0);
    const players = [scene.keeper, scene.striker];
    tl.set(players, { opacity: 0 }, 0).set(players, { opacity: 1 }, 0.07).set(players, { opacity: 0 }, 0.14).set(players, { opacity: 1 }, 0.21);
    tl.set(scene.ball, { opacity: 1 }, 0);
    tl.fromTo(scene.ball, { scale: 0.6 }, { scale: 1, duration: 0.22, ease: "back.out(2)" }, 0);
  }
  startIdle(scene);
}

// The visitor has won: the crowd keeps bouncing behind the result
export function startParty(scene: Scene) {
  scene.party?.kill();
  scene.party = null;
  if (scene.reduced) return;
  gsap.set(scene.crowd, { y: 0 });
  scene.party = gsap.to(scene.crowd, { y: -3, duration: 0.16, ease: "power1.out", yoyo: true, repeat: -1, stagger: 0.16 });
}

// Where a saved ball ends up. A corner save is parried away; in the middle the keeper holds on to it.
function deflection(choice: Choice): Point & { scale: number; opacity: number } {
  const target = TARGETS[choice];
  const side = sideOf(choice);
  const high = isHigh(choice);
  return {
    x: target.x + side * (high ? 40 : 58),
    y: target.y + (high ? -52 : 14),
    scale: 0.6,
    opacity: 0,
  };
}

// Where a scored ball comes to rest along the bottom of the net: always somewhere the keeper is not
function restX(shot: Choice, keeper: Choice): number {
  if (isMiddle(shot)) {
    // Down the middle it runs off to one side: well clear of a keeper who stayed there, or away from one who dived
    return isMiddle(keeper) ? KEEPER.x + (Math.random() < 0.5 ? -46 : 46) : KEEPER.x - sideOf(keeper) * 20;
  }
  // A keeper who went the right way at the wrong height ends up lying across that half of the goal,
  // so the ball rolls along the back of the net until it is past the boots
  if (!isMiddle(keeper) && sideOf(keeper) === sideOf(shot)) return KEEPER.x - sideOf(shot) * 8;
  return TARGETS[shot].x + (KEEPER.x - TARGETS[shot].x) * 0.06;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

type ShotPlan = {
  kicker: Side;
  shot: Choice;
  keeper: Choice;
  scored: boolean;
  // The big word that flashes up, and whether it is good news for the visitor
  word: string;
  cheer: boolean;
  // The last kick of the match: leave the scene as it ended instead of clearing it
  final: boolean;
};

export function playShot(scene: Scene, plan: ShotPlan, on: { kick: () => void; result: () => void; end: () => void }) {
  stopIdle(scene);
  scene.shot?.kill();
  scene.entrance?.kill();
  scene.entrance = null;
  gsap.set(actors(scene), { opacity: 1 });
  gsap.set(scene.ball, { scale: 1 });

  const { shot, keeper, scored } = plan;
  const target = TARGETS[shot];
  const arrive = RUN_UP + FLIGHT[shot];
  const hold = arrive + SHOW;
  const calm = scene.reduced;
  // The ball is moved in multiples of its own size, so the same numbers work at every screen width
  const toX = (x: number) => ((x - SPOT.x) / BALL_SIZE) * 100;
  const toY = (y: number) => ((y - SPOT.y) / BALL_SIZE) * 100;

  const tl = gsap.timeline({ onUpdate: () => drawFigures(scene) });
  scene.shot = tl;

  // The striker: one step, a backswing, and through the ball
  tl.to(scene.strikerPose, { ...STRIKER_AT_BALL, leg: 28, duration: RUN_UP, ease: "power1.in" }, 0);
  tl.to(scene.strikerPose, { leg: -44, duration: 0.09, ease: "power2.out" }, RUN_UP);
  tl.to(scene.strikerPose, { leg: -8, duration: 0.3, ease: "power1.inOut" }, RUN_UP + 0.14);
  tl.call(on.kick, undefined, RUN_UP);

  // The ball leaves the spot and shrinks as it travels away
  const flight = FLIGHT[shot];
  if (shot === "chip") {
    // A slow, floated chip: it climbs high above the bar, hangs, then drops in just under it
    tl.to(scene.ball, { yPercent: toY(30), duration: flight * 0.58, ease: "sine.out" }, RUN_UP);
    tl.to(scene.ball, { yPercent: toY(target.y), duration: flight * 0.42, ease: "sine.in" }, RUN_UP + flight * 0.58);
    tl.to(scene.ball, { scale: FAR_SCALE, rotation: -200, duration: flight, ease: "none" }, RUN_UP);
  } else if (shot === "low") {
    // A hard, flat shot along the grass
    tl.to(scene.ball, { yPercent: toY(target.y), scale: FAR_SCALE, rotation: 540, duration: flight, ease: "power1.out" }, RUN_UP);
  } else {
    tl.to(scene.ball, { xPercent: toX(target.x), duration: flight, ease: "power1.out" }, RUN_UP);
    tl.to(scene.ball, { yPercent: toY(target.y), duration: flight, ease: "power2.out" }, RUN_UP);
    tl.to(scene.ball, { scale: FAR_SCALE, rotation: 400, duration: flight, ease: "power1.out" }, RUN_UP);
  }
  // The shadow slides along the grass underneath, which is what makes the chip read as high
  tl.to(
    scene.shadow,
    { attr: { cx: target.x, cy: GOAL.ground - 1, rx: 7, ry: 1.7 }, duration: flight, ease: shot === "chip" ? "none" : "power1.out" },
    RUN_UP
  );

  // The keeper commits a split second after the kick, without waiting to see where the ball goes
  const committed = commitPose(keeper);
  const commitAt = RUN_UP + 0.03;
  tl.to(scene.pose, { ...committed, duration: COMMIT[keeper], ease: "power2.out" }, commitAt);
  if (!isMiddle(keeper) && !calm) {
    tl.to(scene.pose, { ...landPose(keeper, committed), duration: 0.28, ease: "power1.in" }, commitAt + COMMIT[keeper] + 0.03);
  }

  // The moment of truth
  tl.call(on.result, undefined, arrive);
  tl.set(scene.shadow, { opacity: 0 }, arrive);

  if (scored) {
    // From here the ball is inside the goal, so it passes behind the keeper
    tl.set(scene.ball, { zIndex: 5 }, arrive);
    // It hits the net, then rolls along the bottom of it to a spot where it can be seen
    tl.to(scene.ball, { xPercent: toX(restX(shot, keeper)), scale: 0.45, rotation: "+=90", duration: 0.55, ease: "power1.out" }, arrive);
    if (shot === "low") {
      tl.to(scene.ball, { yPercent: toY(NET.bottom - 8), duration: 0.3, ease: "power2.out" }, arrive);
    } else {
      // From higher up it drops down the back of the net first
      tl.to(scene.ball, { yPercent: toY(NET.bottom - 8), duration: 0.6, ease: "bounce.out" }, arrive + 0.05);
    }

    if (!calm) {
      // The net bulges where the ball hit, then springs back
      const center = { x: clamp(target.x, NET.left + 14, NET.right - 14), y: clamp(target.y, NET.top + 10, NET.bottom - 10) };
      const bulge = { amount: 0 };
      const redrawNet = () => drawNet(scene, center, bulge.amount);
      tl.to(bulge, { amount: 1, duration: 0.09, ease: "power2.out", onUpdate: redrawNet }, arrive);
      tl.to(bulge, { amount: 0, duration: 0.85, ease: "elastic.out(1.1, 0.28)", onUpdate: redrawNet }, arrive + 0.09);

      // The striker throws both arms up and bounces
      tl.to(scene.strikerPose, { armL: 158, armR: -158, duration: 0.2, ease: "back.out(2)" }, arrive + 0.05);
      tl.to(scene.strikerPose, { y: STRIKER_AT_BALL.y - 7, duration: 0.13, ease: "power1.out", yoyo: true, repeat: 3 }, arrive + 0.05);
    }
  } else if (isMiddle(shot)) {
    // Held: the ball stays in the gloves with a little squeeze
    tl.to(scene.ball, { scale: FAR_SCALE * 0.9, duration: 0.07, ease: "power1.out", yoyo: true, repeat: 1 }, arrive);
  } else {
    // Parried: the ball spins away from the gloves
    const away = deflection(shot);
    tl.to(
      scene.ball,
      { xPercent: toX(away.x), yPercent: toY(away.y), scale: away.scale, opacity: away.opacity, rotation: "+=140", duration: 0.5, ease: "power2.out" },
      arrive
    );
  }

  // The scoreboard number of whoever just scored jumps
  const score = scene.scores[plan.kicker];
  if (scored && score && !calm) {
    tl.fromTo(score, { scale: 1.7 }, { scale: 1, duration: 0.45, ease: "back.out(2)", immediateRender: false }, arrive + 0.02);
  }

  if (!calm) {
    if (plan.cheer) {
      // The home crowd is on its feet: two halves of the stand bounce out of step
      scene.crowd.forEach((group, i) => {
        tl.to(group, { y: -3, duration: 0.11, ease: "power1.out", yoyo: true, repeat: 5 }, arrive + i * 0.11);
      });
    } else {
      // A groan: everybody sinks into their seat
      tl.to(scene.crowd, { y: 1.6, duration: 0.25, ease: "power1.out" }, arrive);
    }

    if (scored) {
      // A goal shakes the screen a little. It only ever jumps upward: the grass below then slides over
      // grass, so no edge of the picture shows.
      [-3, 0, -2, 0].forEach((y, i) => {
        tl.to(scene.world, { y, duration: 0.05, ease: "none" }, arrive + i * 0.05);
      });
    }

    if (scored && plan.cheer) {
      // Camera flashes in the stand and paper falling from it
      scene.flashes.forEach((flash) => {
        tl.fromTo(
          flash,
          { opacity: 1 },
          { opacity: 0, duration: 0.14, ease: "steps(2)", repeat: 1, repeatDelay: between(0.1, 0.3), immediateRender: false },
          arrive + between(0, 0.4)
        );
      });
      scene.confetti.forEach((piece) => {
        const x = between(10, VIEW.w - 14);
        const fall = between(0.7, 0.9);
        const start = arrive + between(0, 0.12);
        tl.fromTo(
          piece,
          { attr: { x, y: between(-14, 30) }, opacity: 1 },
          { attr: { x: x + between(-26, 26), y: between(150, 280) }, duration: fall, ease: "power1.in", immediateRender: false },
          start
        );
        tl.to(piece, { opacity: 0, duration: 0.1 }, start + fall - 0.1);
      });
    }
  }

  // The big word across the pitch
  scene.pop.textContent = plan.word;
  tl.set(scene.pop, { color: plan.cheer ? "#fde047" : "#f8fafc" }, 0);
  tl.fromTo(
    scene.pop,
    { opacity: 0, scale: calm ? 1 : 0.4 },
    { opacity: 1, scale: 1, duration: calm ? 0.15 : 0.32, ease: "back.out(3)", immediateRender: false },
    arrive + 0.02
  );
  tl.to(scene.pop, { opacity: 0, duration: 0.12 }, hold - 0.1);

  if (plan.final) {
    // The striker blinks off the pitch, where the result card is about to appear
    tl.to(scene.striker, { opacity: 0, duration: 0.1, ease: "steps(2)" }, hold);
    tl.call(on.end, undefined, hold + 0.1);
    return;
  }

  // Clear the pitch: everyone blinks out, and is put back in place while out of sight
  tl.to(actors(scene), { opacity: 0, duration: 0.1, ease: "steps(2)" }, hold);
  tl.call(() => settle(scene), undefined, hold + 0.14);
  tl.call(on.end, undefined, hold + RESET);
}

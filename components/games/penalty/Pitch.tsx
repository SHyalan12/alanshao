import type { Side } from "./rules";
import {
  ARM,
  GOAL,
  HIP,
  KEEPER,
  KEEPER_READY,
  LEG,
  NET,
  NET_LINES,
  NET_SIDES,
  PITCH_TOP,
  SHOULDER,
  SPOT,
  STAND_BOTTOM,
  STRIKER_READY,
  VIEW,
  keeperTransform,
  limbTransform,
  netLinePoints,
  strikerTransform,
} from "./scene";

// The drawing of the stadium and the two players. All of it is flat-coloured SVG blocks, in the spirit of
// a 16-bit football game. The colours are fixed, so the screen looks the same in day and night mode.

const VIEW_BOX = `0 0 ${VIEW.w} ${VIEW.h}`;
// The three drawings are stacked, with the ball (a separate element) slotted in between them
const BACK_LAYER = "absolute inset-0 w-full h-full pointer-events-none";
const KEEPER_LAYER = "absolute inset-0 z-10 w-full h-full pointer-events-none";
const FRONT_LAYER = "absolute inset-0 z-30 w-full h-full pointer-events-none";

// ── Kits ───────────────────────────────────────────────────────────────────────────────

const BLUE = "#003278";
const RED = "#7a0028";
const AMBER = "#f59e0b";
const SKIN = "#f0c8a0";
const HAIR = "#3b2a1a";
const BOOT = "#111827";
const OUTLINE = "#0f172a";

type Kit = { shirt: string; stripe: string | null; shorts: string; sock: string; number: string };

// The visitor plays in blaugrana, the computer in amber
const KITS: Record<Side, Kit> = {
  you: { shirt: BLUE, stripe: RED, shorts: BLUE, sock: RED, number: "10" },
  cpu: { shirt: AMBER, stripe: null, shorts: "#1f2937", sock: AMBER, number: "9" },
};

// Shirt, shorts and (for the striped kit) two stripes down the shirt
function Body({ kit }: { kit: Kit }) {
  return (
    <>
      <rect x="-12" y="3" width="24" height="12" fill={kit.shorts} />
      <rect x="-12" y="-31" width="24" height="35" fill={kit.shirt} />
      {kit.stripe && (
        <g fill={kit.stripe} stroke="none">
          <rect x="-7.2" y="-30.5" width="4.8" height="34" />
          <rect x="2.4" y="-30.5" width="4.8" height="34" />
        </g>
      )}
    </>
  );
}

// One leg hanging straight down from the hip: bare thigh, sock, boot. side is -1 for the left leg.
function Leg({ side, kit }: { side: -1 | 1; kit: Kit }) {
  const x = side * HIP.x - 3.5;
  return (
    <>
      <rect x={x} y={HIP.y} width="7" height={LEG - 16} fill={SKIN} />
      <rect x={x} y={HIP.y + LEG - 17} width="7" height="13" fill={kit.sock} />
      <rect x={side < 0 ? x - 2 : x} y={HIP.y + LEG - 5} width="9" height="5" fill={BOOT} />
    </>
  );
}

// ── The stand ──────────────────────────────────────────────────────────────────────────

// A small repeatable random number generator, so the crowd is the same on every visit and every render
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHIRTS = ["#d9dde3", "#e9b949", "#c8553d", "#4f7cc4", "#8a5a9e", "#5aa469", "#e07a5f", "#f2cc8f", "#2f4f8f", "#9b2c4a"];
const FACES = ["#f1c9a5", "#d9a066", "#8d5a3b", "#f6d7b8"];
const STAND_ROWS = 7;
const ROW_HEIGHT = 12.6;
const SEAT_WIDTH = 10;
const rowTop = (row: number) => 8 + row * ROW_HEIGHT;
// One row of the stand is not seats but a strip of sponsor boards. It sits above the crossbar, so the goal never hides it.
const BOARD_ROW = 3;
const BOARD_TOP = rowTop(BOARD_ROW) - 0.6;
const BOARD_HEIGHT = ROW_HEIGHT - 0.8;

type Fan = { x: number; y: number; shirt: string; face: string };

// Two halves of the crowd (like a chessboard), so they can bounce out of step when a goal goes in
const CROWD: [Fan[], Fan[]] = [[], []];
// Where the camera flashes go off
const FLASHES: { x: number; y: number }[] = [];

{
  const random = seeded(11);
  for (let row = 0; row < STAND_ROWS; row++) {
    if (row === BOARD_ROW) continue;
    const y = rowTop(row);
    for (let seat = -1; seat * SEAT_WIDTH < VIEW.w; seat++) {
      const x = seat * SEAT_WIDTH + (row % 2 ? 5 : 0) + 1.5;
      const shirt = SHIRTS[Math.floor(random() * SHIRTS.length)];
      const face = FACES[Math.floor(random() * FACES.length)];
      // A few empty seats make it look like a real crowd
      if (random() < 0.06) continue;
      CROWD[(row + seat + 2) % 2].push({ x, y, shirt, face });
    }
  }
  for (let i = 0; i < 10; i++) {
    FLASHES.push({ x: 12 + random() * (VIEW.w - 24), y: 10 + random() * (STAND_BOTTOM - 26) });
  }
}

// Mowing stripes: bands that get taller toward the camera
const STRIPES = [PITCH_TOP, 130, 146, 164, GOAL.ground, 214, 246, 284, VIEW.h];
const GRASS_LIGHT = "#3b9a4a";
const GRASS_DARK = "#348c42";

const BOARD_STYLES = [
  { fill: "#f8fafc", text: "#1e3a8a" },
  { fill: "#1e3a8a", text: "#f8fafc" },
  { fill: "#fde68a", text: "#7c2d12" },
];

const GOAL_FRAME = `M${GOAL.left} ${GOAL.ground}V${GOAL.top}H${GOAL.right}V${GOAL.ground}`;

// Everything that sits behind the ball: stand, crowd, advertising boards, pitch and the goal with its net
export function Backdrop({ ads }: { ads: readonly string[] }) {
  const boardWidth = VIEW.w / BOARD_STYLES.length;
  return (
    <svg viewBox={VIEW_BOX} className={BACK_LAYER} aria-hidden="true" focusable="false">
      <g shapeRendering="crispEdges">
        {/* The stand, with a strip of concrete under each row */}
        <rect x="0" y="0" width={VIEW.w} height={STAND_BOTTOM} fill="#222a3d" />
        {Array.from({ length: STAND_ROWS }, (_, row) => (
          <rect key={row} x="0" y={rowTop(row) + 10.6} width={VIEW.w} height="2" fill="#2f3954" />
        ))}

        {CROWD.map((half, i) => (
          <g key={i} data-part="crowd">
            {half.map((fan) => (
              <g key={`${fan.x}-${fan.y}`}>
                <rect x={fan.x + 1.5} y={fan.y} width="4" height="4.6" fill={fan.face} />
                <rect x={fan.x} y={fan.y + 4.6} width="7" height="7" fill={fan.shirt} />
              </g>
            ))}
          </g>
        ))}
        {FLASHES.map((flash) => (
          <rect key={`${flash.x}-${flash.y}`} data-part="flash" x={flash.x} y={flash.y} width="4" height="4" fill="#ffffff" opacity="0" />
        ))}
        <rect x="0" y="0" width={VIEW.w} height="5" fill="#121726" />

        {/* Sponsor boards across the middle of the stand, and a plain wall along the edge of the pitch */}
        <rect x="0" y={BOARD_TOP} width={VIEW.w} height={BOARD_HEIGHT} fill="#0f172a" />
        {BOARD_STYLES.map((board, i) => (
          <rect key={i} x={i * boardWidth + 1} y={BOARD_TOP + 1} width={boardWidth - 2} height={BOARD_HEIGHT - 2} fill={board.fill} />
        ))}
        <rect x="0" y={STAND_BOTTOM} width={VIEW.w} height={PITCH_TOP - STAND_BOTTOM} fill="#0f172a" />
        <rect x="0" y={STAND_BOTTOM + 1.5} width={VIEW.w} height={PITCH_TOP - STAND_BOTTOM - 3} fill="#e2e8f0" />
        <rect x="0" y={STAND_BOTTOM + 7} width={VIEW.w} height="4" fill="#1e3a8a" />

        {/* The pitch */}
        {STRIPES.slice(0, -1).map((top, i) => (
          <rect key={top} x="0" y={top} width={VIEW.w} height={STRIPES[i + 1] - top} fill={i % 2 ? GRASS_DARK : GRASS_LIGHT} />
        ))}
      </g>

      {BOARD_STYLES.map((board, i) => (
        <text
          key={i}
          x={(i + 0.5) * boardWidth}
          y={BOARD_TOP + BOARD_HEIGHT - 3.2}
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.6"
          fill={board.text}
          className="font-mono"
        >
          {ads[i % ads.length]}
        </text>
      ))}

      {/* White lines: the goal line, the six-yard box and the penalty spot */}
      <g stroke="#f1f5f9" strokeWidth="2.4" strokeOpacity="0.85" fill="none">
        <path d={`M0 ${GOAL.ground}H${VIEW.w}`} />
        <path d="M14 188L-6 232M386 188L406 232M0 232H400" />
      </g>
      <ellipse cx={SPOT.x} cy={SPOT.y + 15} rx="6" ry="2" fill="#f1f5f9" fillOpacity="0.85" />

      {/* The goal mouth is a little darker, so the net and the keeper stand out from the crowd */}
      <path d={`${GOAL_FRAME}Z`} fill="#0b1220" fillOpacity="0.3" />
      <path d={`M${NET.left} ${NET.bottom}V${NET.top}H${NET.right}V${NET.bottom}Z`} fill="#0b1220" fillOpacity="0.18" />
      <g stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.7" fill="none">
        <path d={NET_SIDES} />
        {NET_LINES.map((line) => (
          <polyline
            key={`${line.vertical ? "v" : "h"}${line.index}`}
            data-part="net-line"
            points={netLinePoints(line, SPOT, 0)}
            strokeLinejoin="round"
          />
        ))}
      </g>

      {/* Shadows on the grass */}
      <ellipse data-part="keeper-shadow" cx={KEEPER.x} cy={GOAL.ground + 1} rx="20" ry="3.4" fill="#000000" fillOpacity="0.25" />
      <ellipse data-part="shadow" cx={SPOT.x} cy={SPOT.y + 15} rx="14" ry="3.4" fill="#000000" fillOpacity="0.28" />

      {/* Posts and crossbar: a gray outline with a white core */}
      <g fill="none" strokeLinecap="square" strokeLinejoin="miter">
        <path d={GOAL_FRAME} stroke="#64748b" strokeWidth="6.4" />
        <path d={GOAL_FRAME} stroke="#ffffff" strokeWidth="4" />
      </g>
    </svg>
  );
}

// ── The keeper ─────────────────────────────────────────────────────────────────────────

// Faces us from the goal line. Drawn around the middle of the body so a dive is a simple rotation.
export function KeeperLayer({ side }: { side: Side }) {
  const kit = KITS[side];
  const arm = (dir: -1 | 1) => (
    <>
      <rect x={dir * SHOULDER.x - 3.5} y={SHOULDER.y} width="7" height={ARM - 4} fill={kit.shirt} />
      <rect x={dir * SHOULDER.x - 5.5} y={SHOULDER.y + ARM - 5.5} width="11" height="11" fill="#ffffff" />
    </>
  );
  return (
    <svg viewBox={VIEW_BOX} className={KEEPER_LAYER} aria-hidden="true" focusable="false">
      <g data-part="keeper" transform={keeperTransform(KEEPER_READY)} stroke={OUTLINE} strokeWidth="1">
        <g data-part="leg-l" transform={limbTransform(KEEPER_READY.legL, { x: -HIP.x, y: HIP.y })}>
          <Leg side={-1} kit={kit} />
        </g>
        <g data-part="leg-r" transform={limbTransform(KEEPER_READY.legR, HIP)}>
          <Leg side={1} kit={kit} />
        </g>
        <Body kit={kit} />
        <g data-part="arm-l" transform={limbTransform(KEEPER_READY.armL, { x: -SHOULDER.x, y: SHOULDER.y })}>
          {arm(-1)}
        </g>
        <g data-part="arm-r" transform={limbTransform(KEEPER_READY.armR, SHOULDER)}>
          {arm(1)}
        </g>
        {/* Head, hair and two eyes */}
        <rect x="-7.5" y="-48" width="15" height="16" fill={SKIN} />
        <rect x="-7.5" y="-49" width="15" height="5" fill={HAIR} />
        <g fill={OUTLINE} stroke="none">
          <rect x="-4.5" y="-41" width="2.4" height="2.8" />
          <rect x="2.1" y="-41" width="2.4" height="2.8" />
        </g>
      </g>
    </svg>
  );
}

// ── The striker and the confetti ───────────────────────────────────────────────────────

const CONFETTI = [BLUE, RED, "#fde047", "#f8fafc"];

// The striker is seen from behind, in front of everything else. Only the right leg and the arms move.
export function FrontLayer({ side }: { side: Side }) {
  const kit = KITS[side];
  const arm = (dir: -1 | 1) => (
    <>
      <rect x={dir * SHOULDER.x - 3.5} y={SHOULDER.y + 10} width="7" height="19" fill={SKIN} />
      <rect x={dir * SHOULDER.x - 3.5} y={SHOULDER.y} width="7" height="11" fill={kit.shirt} />
    </>
  );
  return (
    <svg viewBox={VIEW_BOX} className={FRONT_LAYER} aria-hidden="true" focusable="false">
      <g data-part="striker" transform={strikerTransform(STRIKER_READY)} stroke={OUTLINE} strokeWidth="0.9">
        <ellipse cx="2" cy={HIP.y + LEG + 1} rx="20" ry="3" fill="#000000" fillOpacity="0.25" stroke="none" />
        <Leg side={-1} kit={kit} />
        <g data-part="striker-leg" transform={limbTransform(STRIKER_READY.leg, HIP)}>
          <Leg side={1} kit={kit} />
        </g>
        <Body kit={kit} />
        <text
          x="0"
          y="-9"
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#ffffff"
          stroke={OUTLINE}
          strokeWidth="2.2"
          paintOrder="stroke"
          className="font-mono"
        >
          {kit.number}
        </text>
        <g data-part="striker-arm-l" transform={limbTransform(STRIKER_READY.armL, { x: -SHOULDER.x, y: SHOULDER.y })}>
          {arm(-1)}
        </g>
        <g data-part="striker-arm-r" transform={limbTransform(STRIKER_READY.armR, SHOULDER)}>
          {arm(1)}
        </g>
        {/* The back of the head */}
        <rect x="-7.5" y="-48" width="15" height="16" fill={SKIN} />
        <rect x="-8" y="-49.5" width="16" height="11.5" fill={HAIR} />
      </g>

      {/* Paper that falls from the stand when the visitor scores */}
      <g shapeRendering="crispEdges">
        {Array.from({ length: 18 }, (_, i) => (
          <rect key={i} data-part="confetti" x="0" y="0" width={i % 3 ? 5 : 7} height={i % 3 ? 5 : 4} fill={CONFETTI[i % CONFETTI.length]} opacity="0" />
        ))}
      </g>
    </svg>
  );
}

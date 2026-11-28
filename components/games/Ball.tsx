// The football both mini games share: a classic panelled ball in blaugrana.
// Colors are fixed (not theme tokens) so the ball looks the same in day and night mode.

const BLUE = "#003278";
const RED = "#7a0028";
const SEAM = "#1f2937";

const rad = (deg: number) => (deg * Math.PI) / 180;
const point = (cx: number, cy: number, r: number, deg: number) =>
  `${(cx + r * Math.cos(rad(deg))).toFixed(2)},${(cy + r * Math.sin(rad(deg))).toFixed(2)}`;
const pentagon = (cx: number, cy: number, r: number, rotation: number) =>
  Array.from({ length: 5 }, (_, i) => point(cx, cy, r, rotation + i * 72)).join(" ");

const CENTER_R = 17;
const OUTER_DISTANCE = 42;
const OUTER_R = 15;
const ANGLES = Array.from({ length: 5 }, (_, i) => -90 + i * 72);

const centerPanel = pentagon(0, 0, CENTER_R, -90);

const outerPanels = ANGLES.map((angle) => {
  const cx = OUTER_DISTANCE * Math.cos(rad(angle));
  const cy = OUTER_DISTANCE * Math.sin(rad(angle));
  // One corner of each outer panel points back at the middle of the ball
  return pentagon(cx, cy, OUTER_R, angle + 180);
});

const seams = ANGLES.flatMap((angle) => {
  const next = angle + 72;
  const cx = OUTER_DISTANCE * Math.cos(rad(angle));
  const cy = OUTER_DISTANCE * Math.sin(rad(angle));
  const nx = OUTER_DISTANCE * Math.cos(rad(next));
  const ny = OUTER_DISTANCE * Math.sin(rad(next));
  return [
    // From the center panel out to this outer panel
    [point(0, 0, CENTER_R, angle), point(0, 0, OUTER_DISTANCE - OUTER_R, angle)],
    // Between this outer panel and the next one round
    [point(cx, cy, OUTER_R, angle + 108), point(nx, ny, OUTER_R, next - 108)],
  ];
});

export default function Ball({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="football-outline">
          <circle r="47" />
        </clipPath>
      </defs>
      <circle r="47" fill="#ffffff" />
      <g clipPath="url(#football-outline)">
        {outerPanels.map((points) => (
          <polygon key={points} points={points} fill={BLUE} />
        ))}
        <polygon points={centerPanel} fill={RED} />
        {seams.map(([from, to]) => {
          const [x1, y1] = from.split(",");
          const [x2, y2] = to.split(",");
          return (
            <line key={`${from}-${to}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={SEAM} strokeWidth="1.6" strokeLinecap="round" />
          );
        })}
      </g>
      <circle r="47" fill="none" stroke={SEAM} strokeWidth="2.5" />
    </svg>
  );
}

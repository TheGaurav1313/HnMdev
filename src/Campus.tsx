import type { MealKey } from "./lib/types";

/**
 * The MDI entrance: a brick portico with one great arch, between arched wings.
 * Everything is placed in metres (u along the front, h up, v back into the
 * building) and projected with `at`, so the perspective stays true.
 */
type Point = [number, number];
type Spot = [number, number, number];
const TURN = (35 * Math.PI) / 180, EYE = 1.6, ZOOM = 900;
const at = ([u, h, v]: Spot): Point => {
  const du = u + 7, dv = v + 15;
  const depth = du * Math.sin(TURN) + dv * Math.cos(TURN);
  const side = du * Math.cos(TURN) - dv * Math.sin(TURN);
  return [600 + (ZOOM * side) / depth, 510 - (ZOOM * (h - EYE)) / depth];
};
const fix = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const shape = (spots: Spot[]) => "M" + spots.map((s) => fix(at(s))).join("L") + "z";
const wall = (u1: number, u2: number, h1: number, h2: number, v: number) => shape([[u1, h1, v], [u1, h2, v], [u2, h2, v], [u2, h1, v]]);
const courses = (u1: number, u2: number, top: number, v: number) =>
  Array.from({ length: Math.floor(top / 0.24) }, (_, i) => `M${fix(at([u1, i * 0.24, v]))}L${fix(at([u2, i * 0.24, v]))}`).join("");
const arch = (mid: number, half: number, spring: number, v: number, base = 0) => {
  const curve = Array.from({ length: 33 }, (_, i): Spot => {
    const a = Math.PI * (1 - i / 32);
    return [mid + half * Math.cos(a), spring + half * Math.sin(a), v];
  });
  return shape([[mid - half, base, v], ...curve, [mid + half, base, v]]);
};

const DEEP = 6; // how far the portico stands in front of the wings
const FRONT = wall(0, 12.4, 0, 10, 0);
const HOLE = arch(7.3, 3.7, 4.5, 0);
const HOLE_BACK = arch(7.3, 3.7, 4.5, 1.1);
const RING = arch(7.3, 4.15, 4.5, 0, 4.5) + arch(7.3, 3.7, 4.5, 0, 4.5);

const BAYS = [-10.6, -5.2, 3.2, 8.6, 15.6, 20.6, 25.6, 30.6, 35.6, 40.6, 45.6].map((mid) => ({
  front: arch(mid, 1.7, 4.1, DEEP),
  back: arch(mid, 1.7, 4.1, DEEP + 1.3),
  glass: [0.5, 3.5].map((h) => wall(mid - 0.7, mid + 1.1, h, h + 2.3, DEEP + 1.3)).join(""),
  bars: [0.5, 3.5].map((h) => `M${fix(at([mid + 0.2, h, DEEP + 1.3]))}L${fix(at([mid + 0.2, h + 2.3, DEEP + 1.3]))}`).join(""),
}));

/* Lettering: each character gets its own small transform so it recedes with the wall. */
const WIDTH: Record<string, number> = { M: 0.92, I: 0.34, " ": 0.42, L: 0.6, E: 0.64, T: 0.62, V: 0.72, G: 0.78, O: 0.8 };
const LETTERS = (() => {
  const size = 0.62;
  let u = 0.75;
  return [..."MANAGEMENT DEVELOPMENT INSTITUTE"].map((char) => {
    const spot: Spot = [u, 8.98, 0];
    u += (WIDTH[char] ?? 0.72) * size * 0.86;
    const o = at(spot), r = at([spot[0] + 0.1, spot[1], 0]), d = at([spot[0], spot[1] - 0.1, 0]);
    const k = size / 0.1 / 100;
    const m = [(r[0] - o[0]) * k * 0.86, (r[1] - o[1]) * k * 0.86, (d[0] - o[0]) * k, (d[1] - o[1]) * k, ...o];
    return { char, matrix: `matrix(${m.map((n) => n.toFixed(3)).join(" ")})` };
  });
})();

/* Planting: many small leaves in three tones, scattered the same way every time. */
const PLANTS = (() => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = ["", "", ""];
  let pots = "", stems = "";
  const shrub = (u: number, v: number, foot: number, r: number, tall = 1) => {
    const [x, y] = at([u, foot + r * tall, v]);
    const m = at([u, 1, v])[1] - at([u, 2, v])[1];
    const count = Math.round(70 + r * 170);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * r * (0.88 + rand() * 0.2);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d * tall;
      const lit = -dx * 0.4 - dy + (rand() - 0.5) * r * 1.3;
      const tone = lit > r * 0.35 ? 2 : lit > -r * 0.35 ? 1 : 0;
      const s = m * (0.05 + rand() * 0.07), t = rand() * Math.PI;
      const cx = x + dx * m, cy = y + dy * m, lx = Math.cos(t) * s * 1.7, ly = Math.sin(t) * s * 1.7;
      tones[tone] += `M${fix([cx - lx, cy - ly])}Q${fix([cx - ly, cy + lx])} ${fix([cx + lx, cy + ly])}Q${fix([cx + ly, cy - lx])} ${fix([cx - lx, cy - ly])}z`;
    }
    if (foot > 0.5) stems += `M${fix(at([u, 0.3, v]))}L${fix(at([u, foot + r * 0.6, v]))}`;
  };
  const pot = (u: number, v: number, s: number) => {
    const [x, y] = at([u, 0, v]);
    const m = (at([u, 0, v])[1] - at([u, 1, v])[1]) * s;
    pots += `M${fix([x - m * 0.5, y - m])}H${(x + m * 0.5).toFixed(1)}L${fix([x + m * 0.34, y])}H${(x - m * 0.34).toFixed(1)}z`;
  };
  for (let u = 44; u > 13; u -= 2.1) shrub(u, 4.6, 0, 0.75, 0.8);
  for (const u of [31, 25.500, 20.5, 16.2]) shrub(u, 4.2, 1.1, 0.85);
  for (const u of [-9, -4.6]) { shrub(u, 4.4, 1.2, 0.85, 1.1); pot(u, 4.4, 0.5); }
  for (let u = -12; u < -1; u += 0.95) { shrub(u, 3.6, 0.35, 0.3); pot(u, 3.6, 0.36); }
  shrub(1.6, -1.1, 1.15, 0.85, 1.05); pot(1.6, -1.1, 0.62);
  for (const [u, r] of [[4.3, 0.6], [5.6, 0.5], [10.6, 0.62], [11.8, 0.5]]) { shrub(u, -0.9, 0.3, r); pot(u, -0.9, 0.42); }
  for (let u = 2.7; u < 14; u += 0.8) if (u < 6.2 || u > 9.9) { shrub(u, -1.5, 0.3, 0.24); pot(u, -1.5, 0.32); }
  return { tones, pots, stems };
})();

const CLOUDS: [number, number, number, number, number][] = [
  [120, 70, 190, 34, 0.55], [230, 44, 130, 30, 0.6], [60, 120, 150, 24, 0.35], [980, 190, 170, 34, 0.7], [1080, 160, 150, 38, 0.65],
  [1010, 262, 120, 20, 0.45], [1130, 50, 160, 34, 0.55], [1190, 300, 110, 22, 0.4], [860, 60, 110, 18, 0.3],
];

type Stop = [offset: number, colour: string, opacity?: number];
const Fade = ({ id, down, stops }: { id: string; down?: boolean; stops: Stop[] }) => (
  <linearGradient id={id} x2={down ? 0 : 1} y2={down ? 1 : 0}>
    {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} style={{ stopColor: `var(--${c})`, stopOpacity: a }} />)}
  </linearGradient>
);

export const Campus = ({ meal }: { meal: MealKey }) => (
  <svg className={`campus at-${meal}`} viewBox="0 0 1200 630" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <Fade id="front" stops={[[0, "front"], [1, "front-far"]]} />
      <Fade id="wing" stops={[[0, "wing"], [1, "wing-far"]]} />
      <Fade id="shade" down stops={[[0, "deep", 0], [1, "deep", 0.42]]} />
      <Fade id="soffit" stops={[[0, "soffit"], [1, "soffit-far"]]} />
      <Fade id="ground" down stops={[[0, "ground-far"], [1, "ground"]]} />
      <radialGradient id="cloud"><stop offset="0" style={{ stopColor: "var(--cloud)" }} /><stop offset="1" style={{ stopColor: "var(--cloud)", stopOpacity: 0 }} /></radialGradient>
      <radialGradient id="lamp"><stop offset="0" style={{ stopColor: "var(--glass)", stopOpacity: 0.75 }} /><stop offset="1" style={{ stopColor: "var(--glass)", stopOpacity: 0 }} /></radialGradient>
      <clipPath id="hole"><path d={HOLE} /></clipPath>
      <clipPath id="solid"><path d={FRONT + HOLE} clipRule="evenodd" /></clipPath>
      {BAYS.map((b, i) => <clipPath key={i} id={`bay${i}`}><path d={b.front} /></clipPath>)}
    </defs>

    <g className="clouds">{CLOUDS.map(([x, y, rx, ry, o], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} opacity={o} fill="url(#cloud)" />)}</g>
    <path d="M-900 508H2100V700H-900z" fill="url(#ground)" />

    {/* wings, and the wall behind the portico */}
    <path d={wall(-15, 70, 0, 7.4, DEEP)} fill="url(#wing)" />
    <path d={courses(-15, 60, 7.4, DEEP)} className="courses" />
    <path d={wall(-15, 70, 6.5, 6.95, DEEP)} className="band-white" />
    <path d={wall(0, 12.4, 0, 9, DEEP)} className="back" /><path d={courses(0, 12.4, 9, DEEP)} className="courses" />
    {BAYS.map((b, i) => (
      <g key={i} clipPath={`url(#bay${i})`}>
        <path d={b.front} className="reveal" /><path d={b.back} className="recess" />
        <path d={b.glass} className="glass" /><path d={b.bars} className="bars" />
      </g>
    ))}

    {/* portico: ceiling, open side, then the front with its arch */}
    <path d={wall(0, 12.4, 0, 9, DEEP - 0.02)} className="porch-shade" />
    <path d={shape([[0, 9, 0], [0, 9, DEEP], [12.4, 9, DEEP], [12.4, 9, 0]])} fill="url(#soffit)" />
    <path d={shape([[0, 0.02, 0], [0, 0.02, DEEP], [12.4, 0.02, DEEP], [12.4, 0.02, 0]])} className="porch-floor" />
    <path d={shape([[0, 9, 0], [0, 10, 0], [0, 10, DEEP], [0, 9, DEEP]])} className="side" />
    <path d={shape([[0, 0, 0], [0, 9, 0], [0, 9, 1.1], [0, 0, 1.1]])} className="side" />
    <path d={HOLE + HOLE_BACK} clipPath="url(#hole)" fillRule="evenodd" className="reveal" />
    <path d={FRONT + HOLE} fillRule="evenodd" fill="url(#front)" />
    <g clipPath="url(#solid)">
      <path d={courses(0, 12.4, 10, 0)} className="courses near" />
      <path d={RING} fillRule="evenodd" className="ring" />
      <path d={FRONT} fill="url(#shade)" />
    </g>
    <ellipse className="lamp" cx="640" cy="330" rx="330" ry="260" fill="url(#lamp)" />
    <g className="letters">{LETTERS.map((l, i) => <text key={i} transform={l.matrix}>{l.char}</text>)}</g>

    <path d={PLANTS.stems} className="stems" />
    {PLANTS.tones.map((d, i) => <path key={i} d={d} className={`leaf${i}`} />)}
    <path d={PLANTS.pots} className="pots" />
  </svg>
);

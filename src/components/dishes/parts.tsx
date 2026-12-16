/** Drawing helpers for plates seen from above, on a 100 x 100 canvas centred on (50, 50). */

/** Two decimals keep the server's and the browser's markup identical. */
const round = (n: number) => Math.round(n * 100) / 100;

export type Point = { x: number; y: number; turn: number };

/** Spreads points evenly over a disc (golden-angle spiral), so food looks scattered but never clumps. */
export function scatter(count: number, radius: number, cx = 50, cy = 50, start = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i + start) * 2.39996;
    const distance = radius * Math.sqrt((i + 0.5) / count);
    return {
      x: round(cx + distance * Math.cos(angle)),
      y: round(cy + distance * Math.sin(angle)),
      turn: round((i * 83 + start * 29) % 360),
    };
  });
}

export function ring(count: number, radius: number, cx = 50, cy = 50, start = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = start + (i / count) * Math.PI * 2;
    return {
      x: round(cx + radius * Math.cos(angle)),
      y: round(cy + radius * Math.sin(angle)),
      turn: round((angle * 180) / Math.PI),
    };
  });
}

export function Dots(props: { at: Point[]; r: number; fill: string; opacity?: number }) {
  return (
    <g fill={props.fill} opacity={props.opacity}>
      {props.at.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={props.r} />
      ))}
    </g>
  );
}

/** Short rounded strokes: rice, noodles, fried onions, sesame. */
export function Grains(props: {
  at: Point[];
  length: number;
  width: number;
  colour: string;
  bend?: number;
}) {
  const half = props.length / 2;
  return (
    <g stroke={props.colour} strokeWidth={props.width} strokeLinecap="round" fill="none">
      {props.at.map((p, i) => (
        <path
          key={i}
          d={`M${-half} 0Q0 ${props.bend ?? 0} ${half} 0`}
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
    </g>
  );
}

export function Leaf({
  x,
  y,
  turn = 0,
  size = 1,
  fill = "#4F7A2B",
}: {
  x: number;
  y: number;
  turn?: number;
  size?: number;
  fill?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 0C3-5 10-6 15 0C10 6 3 5 0 0Z" fill={fill} />
      <path d="M1 0H12" stroke="#fff" strokeOpacity=".45" strokeWidth=".8" />
    </g>
  );
}

export function Parsley({ at }: { at: Point[] }) {
  return (
    <g fill="#4F7A2B">
      {at.map((p, i) => (
        <path
          key={i}
          d="M0-2.4C1.6-2.4 1.4-.6 1-.2C2.6-.8 3 1 1.8 1.6C.8 2 .4 1 0 .6C-.4 1-.8 2-1.8 1.6C-3 1-2.6-.8-1-.2C-1.4-.6-1.6-2.4 0-2.4Z"
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
    </g>
  );
}

export function LemonWheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#F0C93A" />
      <circle r={r * 0.84} fill="#FFF6CC" />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${-r * 0.1}L${round(r * 0.24)} ${round(-r * 0.7)}Q0 ${round(-r * 0.86)} ${round(-r * 0.24)} ${round(-r * 0.7)}Z`}
          fill="#F7DC62"
          transform={`rotate(${i * 45})`}
        />
      ))}
    </g>
  );
}

/** White enamelware with the blue rim, shared by every dish. */
export function Plate({ children, well = 33 }: { children: React.ReactNode; well?: number }) {
  return (
    <>
      <circle cx="50" cy="50" r="48" fill="#FDFEFC" />
      <circle cx="50" cy="50" r="47" fill="none" stroke="#1D3C73" strokeWidth="2.4" />
      <circle cx="50" cy="50" r={well + 5} fill="#E9EEEC" />
      <circle cx="50" cy="51" r={well + 4.4} fill="#F7F9F7" />
      {children}
    </>
  );
}

/** A glass seen from above. */
export function Glass({ liquid, children }: { liquid: string; children?: React.ReactNode }) {
  return (
    <>
      <circle cx="50" cy="50" r="36" fill="#E3EBEC" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#B5C4C8" strokeWidth="1.6" />
      <circle cx="50" cy="50" r="30" fill={liquid} />
      {children}
      <path
        d="M25 40A28 28 0 0 1 41 24"
        stroke="#fff"
        strokeOpacity=".65"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

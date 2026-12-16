import { Dots, Grains, LemonWheel, Parsley, Plate, ring, scatter } from "./parts";

export function Taameya() {
  return (
    <Plate>
      {ring(5, 21, 50, 50, -1.57).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <circle r="10.6" fill="#5E3F16" />
          <circle r="9.6" cy="-.8" fill="#8A6224" />
          <circle r="6.4" cy="-1" fill="#9A7130" />
          <Grains at={scatter(9, 7.6, 0, -1, i)} length={1.5} width={1.3} colour="#F3DFAE" />
        </g>
      ))}
      <circle cx="50" cy="50" r="10" fill="#C9D0CE" />
      <circle cx="50" cy="50" r="8.4" fill="#EAD7AE" />
      <path
        d="M45 51C46 46 54 46 54 50C54 53 49 53 49 50.6"
        stroke="#F8EDD0"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </Plate>
  );
}

export function LentilSoup() {
  return (
    <Plate>
      <circle cx="50" cy="50" r="33" fill="#D8922A" />
      <circle cx="50" cy="50" r="30.5" fill="#E8AC3A" />
      <path
        d="M30 52C34 34 60 32 64 48C67 60 46 64 45 53C45 47 54 46 55 51"
        stroke="#F6CF74"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <Dots at={scatter(12, 25, 50, 50, 5)} r={0.9} fill="#8A4B17" />
      {[
        [37, 64, 20],
        [47, 69, -14],
        [58, 66, 32],
      ].map(([x, y, turn]) => (
        <rect
          key={x}
          x="-4.2"
          y="-4.2"
          width="8.4"
          height="8.4"
          rx="1.4"
          fill="#B5732B"
          stroke="#8C521A"
          transform={`translate(${x} ${y}) rotate(${turn})`}
        />
      ))}
      <LemonWheel x={66} y={36} r={9} />
    </Plate>
  );
}

export function BabaGhanoug() {
  return (
    <Plate>
      <circle cx="50" cy="50" r="32" fill="#CDB48A" />
      <path
        d="M50 50C50 44 60 45 60 53C60 63 42 64 39 53C36 38 54 32 65 41C76 52 69 72 50 73C32 73 24 58 28 44"
        stroke="#E3D0AB"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M50 50C50 45 59 46 59 53C59 61 43 62 40 53C38 41 54 35 63 43"
        stroke="#8C9A2C"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <Dots at={scatter(11, 24, 50, 50, 3)} r={1.9} fill="#A11E2C" />
      <Parsley at={scatter(6, 18, 50, 51, 8)} />
    </Plate>
  );
}

export function Salad() {
  const pieces = scatter(54, 30);
  return (
    <Plate>
      <circle cx="50" cy="50" r="31" fill="#DCE5C0" />
      {pieces.map((p, i) => (
        <rect
          key={i}
          x="-3.4"
          y="-3.4"
          width="6.8"
          height="6.8"
          rx={i % 3 === 1 ? 3.2 : 1.3}
          fill={["#C8321F", "#8DB255", "#DD4A2F"][i % 3]}
          stroke={i % 3 === 1 ? "#5D8431" : "none"}
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
      <Grains at={scatter(11, 26, 50, 50, 4)} length={8} width={1.6} colour="#F4E4EE" bend={-5} />
      <Parsley at={scatter(13, 28, 50, 50, 9)} />
    </Plate>
  );
}

export function Koshari() {
  return (
    <Plate>
      <circle cx="50" cy="50" r="32" fill="#B98B52" />
      <Grains at={scatter(95, 31)} length={3.6} width={1.7} colour="#F0DFB8" />
      <Dots at={scatter(40, 31, 50, 50, 20)} r={1.5} fill="#6B4426" />
      <g fill="none" stroke="#E9B95C" strokeWidth="2.4">
        {scatter(15, 28, 50, 50, 7).map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5" />
        ))}
      </g>
      <path
        d="M34 47C33 36 46 32 53 35C63 33 69 42 66 51C68 61 57 67 49 64C39 67 32 57 34 47Z"
        fill="#BE3018"
      />
      <path
        d="M39 47C39 40 47 37 53 40"
        stroke="#E36A45"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <Grains at={scatter(24, 13, 50, 50)} length={9} width={1.9} colour="#5A2C0E" bend={-5} />
      <Grains at={scatter(12, 11, 50, 50, 6)} length={7} width={1.5} colour="#A4622A" bend={4} />
      <Dots at={ring(8, 22.5, 50, 50, 0.3)} r={3} fill="#E6BE7A" />
    </Plate>
  );
}

function RiceMound({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#EFE2C0" />
      <Grains
        at={scatter(Math.round(r * 2.6), r - 1.5, x, y)}
        length={3.4}
        width={1.5}
        colour="#FFFBEC"
      />
      <Grains
        at={scatter(Math.round(r * 0.7), r - 2, x, y, 5)}
        length={4}
        width={1.2}
        colour="#A66A2C"
      />
    </>
  );
}

export function Molokhia() {
  return (
    <Plate well={35}>
      <RiceMound x={37} y={64} r={15} />
      <path
        d="M58 60C66 53 79 58 78 68C77 77 66 80 59 76C55 74 52 80 48 81C45 82 44 78 47 77C51 75 52 66 58 60Z"
        fill="#B2651F"
      />
      <path
        d="M62 62C68 58 75 62 74 68"
        stroke="#E0A04C"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="51" cy="36" r="19.5" fill="#C9D0CE" />
      <circle cx="51" cy="36" r="17.6" fill="#36521A" />
      <path
        d="M40 36C42 27 56 25 60 32C63 40 51 44 48 38"
        stroke="#587A2B"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <Dots at={scatter(9, 11, 51, 36, 2)} r={1.3} fill="#E5C98A" />
    </Plate>
  );
}

export function Fattah() {
  return (
    <Plate>
      <RiceMound x={50} y={50} r={32} />
      {ring(7, 28, 50, 50, 0.2).map((p, i) => (
        <path
          key={i}
          d="M-5 4L0-6L5 4Z"
          fill="#C98F43"
          stroke="#9A6324"
          strokeLinejoin="round"
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
      <path
        d="M31 49C30 37 43 31 52 34C64 31 71 42 67 52C69 63 57 69 48 65C37 67 30 59 31 49Z"
        fill="#C13A1E"
      />
      {scatter(8, 13, 50, 50, 1).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}>
          <rect x="-5" y="-4.4" width="10" height="8.8" rx="2.2" fill="#5B2F17" />
          <path d="M-3-1.6H3M-3 1.4H2" stroke="#8E5530" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      ))}
      <Parsley at={scatter(7, 18, 50, 50, 11)} />
    </Plate>
  );
}

export function Bechamel() {
  return (
    <Plate>
      <g transform="rotate(-9 50 50)">
        <rect x="26" y="31" width="48" height="41" rx="3" fill="#A65F24" />
        <rect x="26" y="28" width="48" height="39" rx="3.5" fill="#EBBB5E" />
        <rect x="28.5" y="30.5" width="43" height="34" rx="2.5" fill="#F1CB7B" />
        {scatter(13, 18, 50, 47, 2).map((p, i) => (
          <ellipse
            key={i}
            cx={p.x}
            cy={p.y}
            rx={4.6 - (i % 3)}
            ry={3 - (i % 2)}
            fill={i % 2 ? "#B8681F" : "#D08A33"}
            transform={`rotate(${p.turn} ${p.x} ${p.y})`}
          />
        ))}
        {[33, 42, 51, 60, 69].map((x) => (
          <circle key={x} cx={x} cy="69.6" r="2" fill="none" stroke="#F4DDA5" strokeWidth="1.4" />
        ))}
      </g>
    </Plate>
  );
}

export function Mahshi() {
  const roll = (x: number, y: number, fill: string, vein: string) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      <rect x="-5" y="-12" width="10" height="24" rx="4.6" fill={fill} />
      <path d="M-2.6-9V8M1.8-8V9" stroke={vein} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
  return (
    <Plate>
      {[31, 42.5, 54].map((x) => roll(x, 41, "#4E6120", "#73883A"))}
      {[37, 48.5].map((x) => roll(x, 65, "#586C26", "#7F9444"))}
      <g transform="translate(69 46)">
        <circle r="9.5" fill="#BC2D1B" />
        <circle r="6.6" fill="#F3E6C2" />
        <Parsley at={scatter(3, 4, 0, 0)} />
      </g>
      <g transform="translate(65 66)">
        <circle r="8.6" fill="#86A845" />
        <circle r="6" fill="#F0DFB8" />
        <Dots at={scatter(5, 4, 0, 0)} r={0.9} fill="#B34A22" />
      </g>
    </Plate>
  );
}

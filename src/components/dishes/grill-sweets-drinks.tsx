import { Dots, Glass, Grains, Leaf, LemonWheel, Parsley, Plate, ring, scatter } from "./parts";

function TomatoHalf({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="7.4" fill="#B3261B" />
      <circle r="5.6" fill="#DE5136" />
      <Grains at={ring(5, 3.4, 0, 0)} length={2.4} width={1.6} colour="#F6C9A0" />
    </g>
  );
}

export function Kofta() {
  return (
    <Plate well={35}>
      <g transform="rotate(-24 50 50)">
        {[33, 47, 61].map((y) => (
          <g key={y}>
            <path
              d={`M17 ${y + 4.5}H83`}
              stroke="#A8B1B2"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d={`M25 ${y + 4}C25 ${y - 2} 29 ${y - 1} 33 ${y - 1.4}S42 ${y - 0.4} 47 ${y - 1.4}S62 ${y - 0.6} 66 ${y - 1}S75 ${y - 1} 75 ${y + 4.5}S70 ${y + 10} 66 ${y + 9.6}S52 ${y + 9} 47 ${y + 10}S25 ${y + 11} 25 ${y + 4}Z`}
              fill="#75401D"
            />
            <path
              d={`M33 ${y}L36 ${y + 8}M43 ${y}L46 ${y + 8}M53 ${y}L56 ${y + 8}M63 ${y}L66 ${y + 8}`}
              stroke="#3A1D0B"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      <TomatoHalf x={71} y={66} />
      <Parsley at={scatter(7, 8, 31, 33, 2)} />
    </Plate>
  );
}

export function Shish() {
  const colours = ["#D9962F", "#4F7A2B", "#E0A23C", "#C8321F", "#D9962F", "#F0E3E6"];
  return (
    <Plate well={35}>
      <g transform="rotate(-24 50 50)">
        {[36, 54].map((y, row) => (
          <g key={y}>
            <path d={`M16 ${y + 5}H84`} stroke="#A8B1B2" strokeWidth="1.8" strokeLinecap="round" />
            {colours.map((_, i) => {
              const fill = colours[(i + row * 2) % colours.length];
              const meat = fill === "#D9962F" || fill === "#E0A23C";
              return (
                <g key={i} transform={`translate(${28 + i * 8.8} ${y + 5})`}>
                  <rect
                    x={meat ? -4.6 : -2.6}
                    y={meat ? -6.6 : -5.6}
                    width={meat ? 9.2 : 5.2}
                    height={meat ? 13.2 : 11.2}
                    rx="2.2"
                    fill={fill}
                  />
                  {meat && (
                    <path d="M-2-4L1 4" stroke="#8C4F14" strokeWidth="1.6" strokeLinecap="round" />
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </g>
      <circle cx="70" cy="68" r="8.6" fill="#C9D0CE" />
      <circle cx="70" cy="68" r="7" fill="#FFFDF2" />
      <Parsley at={scatter(2, 3, 70, 68)} />
    </Plate>
  );
}

export function Hawawshi() {
  const half = (x: number, y: number, turn: number) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-25 4A25 25 0 0 1 25 4Z" fill="#C98A3C" />
      <path
        d="M-20 1A21 21 0 0 1 14-16"
        stroke="#E4B56C"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M-25 4H25V7.4C25 9 24 10 22.4 10H-22.4C-24 10-25 9-25 7.4Z" fill="#5E2E14" />
      <Dots
        at={[-18, -10, -3, 5, 12, 19].map((dx, i) => ({ x: dx, y: 6.6 + (i % 2), turn: 0 }))}
        r={1.5}
        fill="#C8321F"
      />
      <Dots
        at={[
          [-12, -8],
          [-2, -13],
          [9, -8],
          [1, -5],
          [17, -3],
        ].map(([px = 0, py = 0]) => ({ x: px, y: py, turn: 0 }))}
        r={2.2}
        fill="#A0621F"
      />
    </g>
  );
  return (
    <Plate well={35}>
      {half(47, 42, -12)}
      {half(54, 66, -12)}
    </Plate>
  );
}

export function OmAli() {
  return (
    <Plate>
      <circle cx="50" cy="50" r="31" fill="#A4602A" />
      <circle cx="50" cy="50" r="28" fill="#F2DDAE" />
      {scatter(15, 25, 50, 50, 2).map((p, i) => (
        <path
          key={i}
          d="M-8 2C-5-6 5-7 8-1C5 5-4 6-8 2Z"
          fill={["#D9983F", "#C57C2B", "#E6B765"][i % 3]}
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
      <Dots at={scatter(7, 20, 50, 50, 6)} r={2} fill="#4A2417" />
      {scatter(7, 22, 50, 50, 13).map((p, i) => (
        <path
          key={i}
          d="M-3.6 0C-2-2.6 2-2.6 4 0C2 2.6-2 2.6-3.6 0Z"
          fill="#FBF0D2"
          stroke="#C69A57"
          strokeWidth=".7"
          transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}
        />
      ))}
      <Dots at={scatter(9, 24, 50, 50, 21)} r={1.2} fill="#7C9A3A" />
    </Plate>
  );
}

export function RicePudding() {
  return (
    <Plate>
      <circle cx="50" cy="50" r="32" fill="#D9D3C2" />
      <circle cx="50" cy="50" r="30.4" fill="#FBF6E6" />
      <Grains at={scatter(46, 28)} length={3.4} width={1.5} colour="#EFE5C8" />
      <Dots at={scatter(60, 14, 50, 50)} r={0.95} fill="#8C4A1C" />
      <Dots at={scatter(20, 20, 50, 50, 9)} r={0.7} fill="#A9682F" />
    </Plate>
  );
}

function Mint({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <>
      {[-150, -80, -20, 60].map((turn, i) => (
        <Leaf
          key={turn}
          x={x}
          y={y}
          turn={turn}
          size={size * (i % 2 ? 0.95 : 1.1)}
          fill={i % 2 ? "#3F7A34" : "#5A9A45"}
        />
      ))}
    </>
  );
}

export function LemonMint() {
  return (
    <Glass liquid="#C9D66B">
      <circle cx="50" cy="50" r="26" fill="#DCE58C" />
      <Dots at={scatter(34, 27)} r={1.5} fill="#F3F7C9" />
      <Dots at={scatter(18, 25, 50, 50, 7)} r={0.9} fill="#4F8A37" />
      <LemonWheel x={58} y={58} r={13} />
      <Mint x={42} y={40} />
    </Glass>
  );
}

export function Karkadeh() {
  return (
    <Glass liquid="#7C0F26">
      <circle cx="50" cy="50" r="25" fill="#98142F" />
      {[
        [42, 42, 12],
        [60, 47, -20],
        [47, 62, 34],
      ].map(([x, y, turn]) => (
        <rect
          key={x}
          x="-7.5"
          y="-7.5"
          width="15"
          height="15"
          rx="3"
          fill="#E88A9A"
          fillOpacity=".55"
          stroke="#F6C3CB"
          strokeWidth="1.2"
          transform={`translate(${x} ${y}) rotate(${turn})`}
        />
      ))}
    </Glass>
  );
}

export function Mango() {
  return (
    <Glass liquid="#EE9A1B">
      <circle cx="50" cy="50" r="26" fill="#F7B02F" />
      <path
        d="M32 52C36 38 58 36 64 48C67 58 50 64 45 55"
        stroke="#FFD173"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="62" cy="40" r="4" fill="#B3261B" />
      <circle cx="62" cy="40" r="2.2" fill="#6E120B" />
      <path d="M62 40L88 18" stroke="#B3261B" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M66 36.6L86 19.7"
        stroke="#fff"
        strokeOpacity=".7"
        strokeWidth="1.4"
        strokeDasharray="3 4"
      />
    </Glass>
  );
}

export function Tea() {
  return (
    <>
      <circle cx="50" cy="50" r="46" fill="#FDFEFC" stroke="#1D3C73" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="27" fill="#DCE5E6" stroke="#B5C4C8" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="22.5" fill="#8E3410" />
      <circle cx="50" cy="50" r="18" fill="#A84617" />
      <Mint x={52} y={50} size={0.85} />
      <rect
        x="75"
        y="62"
        width="8"
        height="8"
        rx="1.4"
        fill="#fff"
        stroke="#D5D8D3"
        transform="rotate(18 79 66)"
      />
      <rect
        x="69"
        y="73"
        width="8"
        height="8"
        rx="1.4"
        fill="#fff"
        stroke="#D5D8D3"
        transform="rotate(-12 73 77)"
      />
    </>
  );
}

// One logo per LightsNGo game: asphalt tile, our red, our gold.
type Game = "reflex" | "dash" | "pitstop" | "line" | "gearshift";

export default function GameIcon({ game, size = 64 }: { game: Game; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" width={size} height={size} className="shrink-0 rounded-[14px]">
      <defs>
        <linearGradient id={`bg-${game}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A2F37" />
          <stop offset="1" stopColor="#111418" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill={`url(#bg-${game})`} />
      {game === "reflex" && (
        <g>
          {/* five red lights on a gantry */}
          <rect x="7" y="22" width="50" height="20" rx="5" fill="#0A0B0D" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={13.5 + i * 9.25} cy="32" r="3.6" fill="#FF1A0D" />
          ))}
          <rect x="29" y="10" width="6" height="12" fill="#0A0B0D" />
          <text x="32" y="55" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="9" fill="#D4AF37">
            0.2s
          </text>
        </g>
      )}
      {game === "dash" && (
        <g>
          {/* our car dodging between two rival cars */}
          <path d="M18 8v48M46 8v48" stroke="#fff" strokeOpacity=".18" strokeWidth="1.5" strokeDasharray="5 5" />
          <Car x={10} y={10} col="#8A94A3" />
          <Car x={38} y={18} col="#8A94A3" />
          <Car x={24} y={34} col="#0F1013" gold />
          <path d="M10 52l5-4M54 52l-5-4" stroke="#E10600" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {game === "pitstop" && (
        <g>
          {/* yellow box T and the nose stopping right on the line */}
          <rect x="12" y="12" width="40" height="5" fill="#FFD000" />
          <rect x="29.5" y="12" width="5" height="22" fill="#FFD000" />
          <path d="M28 46l2.5-28h3L36 46z" fill="#0F1013" stroke="#D4AF37" strokeWidth="1" />
          <rect x="17" y="20" width="30" height="3.5" rx="1" fill="#0F1013" />
          <text x="32" y="58" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="9" fill="#D4AF37">
            0.00 m
          </text>
        </g>
      )}
      {game === "line" && (
        <g>
          {/* a corner with the racing line: wide in, apex, wide out */}
          <path d="M10 56V30a18 18 0 0 1 18-18h26" fill="none" stroke="#4A4E56" strokeWidth="14" />
          <path d="M14 58V32a16 16 0 0 1 4-10" fill="none" stroke="#fff" strokeOpacity=".0" />
          <path d="M6 54C6 40 10 22 22 18S48 8 58 8" fill="none" stroke="#D4AF37" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="17" cy="21" r="3" fill="#E10600" />
          <path d="M2 30h4M2 34h4M2 38h4" stroke="#E10600" strokeWidth="2" />
        </g>
      )}
      {game === "gearshift" && (
        <g>
          {/* shift lights: green, red, blue, all lit = shift */}
          <rect x="6" y="16" width="52" height="14" rx="7" fill="#0A0B0D" stroke="#D4AF37" strokeWidth="1" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <circle key={i} cx={11 + i * 5.25} cy="23" r="2.1" fill={i < 3 ? "#28D25A" : i < 6 ? "#E10600" : "#2F7BFF"} />
          ))}
          <text x="32" y="52" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="20" fill="#D4AF37">
            7
          </text>
        </g>
      )}
    </svg>
  );
}

function Car({ x, y, col, gold = false }: { x: number; y: number; col: string; gold?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="2" width="16" height="3" rx="1" fill={col} />
      <rect x="5" y="0" width="6" height="18" rx="3" fill={col} />
      <rect x="1" y="5" width="3" height="5" rx="1" fill="#050506" />
      <rect x="12" y="5" width="3" height="5" rx="1" fill="#050506" />
      <rect x="1" y="12" width="3" height="5" rx="1" fill="#050506" />
      <rect x="12" y="12" width="3" height="5" rx="1" fill="#050506" />
      <rect x="2" y="16" width="12" height="3" rx="1" fill={col} />
      {gold && <path d="M7 1v15M9 1v15" stroke="#D4AF37" strokeWidth=".8" />}
    </g>
  );
}

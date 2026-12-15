/**
 * Vector product renders used until real product photography is uploaded
 * through the admin panel. Each "kind" is a stylised, top-down drawing of the
 * part (no third-party imagery). View "detail" zooms into the board.
 */
import { memo, useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Photo } from "./Photo";

type View = "top" | "detail" | "angle";

const PCB = {
  black: { base: "#14181f", edge: "#2a313d", silk: "#d9e2ec" },
  blue: { base: "#0f3d8c", edge: "#2a62c2", silk: "#e8f0ff" },
  teal: { base: "#0c5d6b", edge: "#1b8697", silk: "#e8fbff" },
  green: { base: "#0f5a3a", edge: "#1d7f55", silk: "#eafff4" },
  red: { base: "#8a1622", edge: "#b8303d", silk: "#ffeef0" },
  purple: { base: "#3b2470", edge: "#5a3ea0", silk: "#f2ebff" },
};
type Pcb = keyof typeof PCB;

function Board({ x, y, w, h, c, holes = true }: { x: number; y: number; w: number; h: number; c: Pcb; holes?: boolean }) {
  const p = PCB[c];
  return (
    <g>
      <rect x={x + 4} y={y + 8} width={w} height={h} rx={8} fill="#000" opacity={0.45} />
      <rect x={x} y={y} width={w} height={h} rx={8} fill={p.base} stroke={p.edge} strokeWidth={2} />
      {/* copper traces */}
      <g stroke={p.edge} strokeWidth={1.4} fill="none" opacity={0.7}>
        <path d={`M${x + 18} ${y + h - 22} h${w * 0.25} l12 -12 h${w * 0.2}`} />
        <path d={`M${x + w - 20} ${y + 24} v${h * 0.3} l-10 10 h-${w * 0.18}`} />
      </g>
      {holes &&
        [
          [x + 10, y + 10],
          [x + w - 10, y + 10],
          [x + 10, y + h - 10],
          [x + w - 10, y + h - 10],
        ].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={4} fill="#0a0d12" stroke="#c9a54a" strokeWidth={1.5} />)}
    </g>
  );
}

function Header({ x, y, n, vertical = false, gap = 10 }: { x: number; y: number; n: number; vertical?: boolean; gap?: number }) {
  return (
    <g>
      <rect
        x={x - 5}
        y={y - 5}
        width={vertical ? 10 : n * gap}
        height={vertical ? n * gap : 10}
        rx={2}
        fill="#0b0d11"
      />
      {Array.from({ length: n }).map((_, i) => (
        <rect
          key={i}
          x={(vertical ? x : x + i * gap) - 2}
          y={(vertical ? y + i * gap : y) - 2}
          width={4}
          height={4}
          fill="#d8b660"
        />
      ))}
    </g>
  );
}

function Chip({ x, y, w, h, label, legs = true }: { x: number; y: number; w: number; h: number; label?: string; legs?: boolean }) {
  const n = Math.max(3, Math.floor(w / 9));
  return (
    <g>
      {legs &&
        Array.from({ length: n }).map((_, i) => {
          const lx = x + 6 + i * ((w - 12) / (n - 1));
          return (
            <g key={i} fill="#b9c2cf">
              <rect x={lx - 1.5} y={y - 5} width={3} height={6} />
              <rect x={lx - 1.5} y={y + h - 1} width={3} height={6} />
            </g>
          );
        })}
      <rect x={x} y={y} width={w} height={h} rx={3} fill="#15171c" stroke="#2d323c" />
      <circle cx={x + 7} cy={y + 7} r={2} fill="#2d323c" />
      {label && (
        <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={Math.min(11, w / 6)} fill="#8a93a3" fontFamily="IBM Plex Mono, monospace">
          {label}
        </text>
      )}
    </g>
  );
}

function Shield({ x, y, w, h, label, sub }: { x: number; y: number; w: number; h: number; label: string; sub?: string }) {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9edf2" />
          <stop offset="0.55" stopColor="#aab3bf" />
          <stop offset="1" stopColor="#d5dbe3" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={`url(#${id})`} stroke="#7d8794" />
      <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" fontSize={13} fontWeight={700} fill="#36404c" fontFamily="Chakra Petch, sans-serif">
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize={8} fill="#56606c" fontFamily="IBM Plex Mono, monospace">
          {sub}
        </text>
      )}
    </g>
  );
}

function Usb({ x, y, type = "micro" }: { x: number; y: number; type?: "micro" | "c" | "b" }) {
  const w = type === "b" ? 34 : 26;
  const h = type === "b" ? 30 : 14;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={type === "c" ? 6 : 2} fill="#c4ccd6" stroke="#7d8794" />
      <rect x={x + 5} y={y + h / 2 - 2.5} width={w - 10} height={5} rx={2} fill="#3a414c" />
    </g>
  );
}

function Led({ x, y, c = "#00d9ff" }: { x: number; y: number; c?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill={c} opacity={0.18} className="animate-led" />
      <rect x={x - 3} y={y - 2} width={6} height={4} rx={1} fill={c} />
    </g>
  );
}

function Silk({ x, y, children, size = 10, c = "#d9e2ec", anchor = "start" }: { x: number; y: number; children: ReactNode; size?: number; c?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} fontSize={size} fill={c} textAnchor={anchor} fontFamily="Chakra Petch, sans-serif" fontWeight={600} opacity={0.9}>
      {children}
    </text>
  );
}

function Cap({ x, y, r = 9, c = "#1a2b4f" }: { x: number; y: number; r?: number; c?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={c} stroke="#9aa6b6" strokeWidth={2} />
      <path d={`M${x - r * 0.6} ${y} h${r * 1.2} M${x} ${y - r * 0.6} v${r * 1.2}`} stroke="#9aa6b6" strokeWidth={1.2} />
    </g>
  );
}

function Pot({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 9} y={y - 9} width={18} height={18} rx={3} fill="#2459c9" stroke="#7aa3f0" />
      <circle cx={x} cy={y} r={5} fill="#e8eef8" />
      <path d={`M${x - 3} ${y} h6`} stroke="#2459c9" strokeWidth={2} />
    </g>
  );
}

const drawings: Record<string, () => ReactNode> = {
  "board-esp32": () => (
    <g>
      <Board x={60} y={85} w={280} h={130} c="black" />
      <Header x={88} y={98} n={15} gap={16} />
      <Header x={88} y={202} n={15} gap={16} />
      <rect x={70} y={112} width={150} height={76} rx={4} fill="#1d2430" />
      <path d="M74 118 h18 v10 h-10 v10 h10 v10 h-10 v10 h10 v10" stroke="#c9a54a" strokeWidth={2} fill="none" />
      <Shield x={100} y={114} w={118} h={72} label="ESP-WROOM-32" sub="Wi-Fi + BT" />
      <Chip x={240} y={128} w={30} h={30} label="UART" />
      <Usb x={318} y={142} />
      <Led x={292} y={180} c="#ff4d4d" />
      <Led x={292} y={118} c="#00d9ff" />
      <Silk x={240} y={190} size={9}>EN</Silk>
      <Silk x={258} y={190} size={9}>BOOT</Silk>
    </g>
  ),
  "board-esp32s3": () => (
    <g>
      <Board x={60} y={80} w={280} h={140} c="black" />
      <Header x={86} y={94} n={16} gap={15} />
      <Header x={86} y={206} n={16} gap={15} />
      <Shield x={78} y={110} w={128} h={84} label="ESP32-S3" sub="WROOM-1  N8" />
      <Chip x={228} y={130} w={28} h={28} />
      <Usb x={316} y={112} type="c" />
      <Usb x={316} y={170} type="c" />
      <Led x={270} y={185} c="#22c55e" />
      <Silk x={262} y={124} size={9}>UART</Silk>
      <Silk x={268} y={160} size={9}>USB</Silk>
    </g>
  ),
  "board-esp8266": () => (
    <g>
      <Board x={80} y={80} w={240} h={140} c="black" />
      <Header x={100} y={94} n={15} gap={14} />
      <Header x={100} y={206} n={15} gap={14} />
      <Shield x={94} y={112} w={110} h={76} label="ESP-12E" sub="ESP8266" />
      <Chip x={222} y={130} w={36} h={26} label="CH340" />
      <Usb x={298} y={142} />
      <Silk x={224} y={180} size={11}>NodeMCU</Silk>
    </g>
  ),
  "board-uno": () => (
    <g>
      <Board x={70} y={60} w={260} h={180} c="teal" />
      <Header x={140} y={74} n={18} gap={10} />
      <Header x={170} y={226} n={14} gap={10} />
      <Usb x={60} y={84} type="b" />
      <rect x={58} y={176} width={36} height={34} rx={4} fill="#1b1d22" />
      <Chip x={170} y={150} w={120} h={30} label="ATMEGA328P" />
      <Chip x={120} y={100} w={26} h={26} />
      <rect x={210} y={98} width={36} height={14} rx={7} fill="#c8ced8" />
      <Led x={274} y={110} c="#22c55e" />
      <Led x={274} y={128} c="#f5b942" />
      <Silk x={210} y={136} size={20} c="#e8fbff">UNO</Silk>
    </g>
  ),
  "board-nano": () => (
    <g>
      <Board x={110} y={110} w={200} h={80} c="blue" />
      <Header x={128} y={120} n={15} gap={12} />
      <Header x={128} y={180} n={15} gap={12} />
      <Usb x={290} y={142} />
      <Chip x={170} y={136} w={34} h={34} label="328P" />
      <Chip x={226} y={140} w={30} h={22} />
      <Led x={140} y={150} c="#22c55e" />
      <Silk x={214} y={176} size={9}>NANO</Silk>
    </g>
  ),
  "board-mega": () => (
    <g>
      <Board x={30} y={70} w={340} h={160} c="teal" />
      <Header x={120} y={84} n={22} gap={10} />
      <Header x={120} y={216} n={22} gap={10} />
      <Header x={354} y={96} n={11} gap={10} vertical />
      <Usb x={20} y={92} type="b" />
      <Chip x={180} y={130} w={56} h={56} label="2560" />
      <Silk x={250} y={164} size={20} c="#e8fbff">MEGA</Silk>
      <Led x={110} y={130} c="#22c55e" />
    </g>
  ),
  "board-pico": () => (
    <g>
      <Board x={90} y={110} w={220} h={86} c="green" holes={false} />
      <Header x={104} y={118} n={20} gap={10.5} />
      <Header x={104} y={188} n={20} gap={10.5} />
      <Usb x={74} y={146} />
      <Chip x={170} y={133} w={40} h={40} label="RP2" />
      <Chip x={232} y={140} w={22} h={22} legs={false} />
      <rect x={118} y={136} width={20} height={14} rx={3} fill="#e8eef8" />
      <Led x={278} y={152} c="#22c55e" />
      <Silk x={256} y={176} size={9}>Pico</Silk>
    </g>
  ),
  "board-bluepill": () => (
    <g>
      <Board x={110} y={110} w={200} h={80} c="blue" holes={false} />
      <Header x={124} y={120} n={18} gap={10.5} />
      <Header x={124} y={180} n={18} gap={10.5} />
      <Usb x={294} y={142} />
      <Chip x={180} y={134} w={34} h={34} label="F103" />
      <rect x={130} y={140} width={30} height={18} rx={2} fill="#e3e7ee" />
      <Led x={240} y={150} c="#ff4d4d" />
    </g>
  ),
  "sensor-ultrasonic": () => (
    <g>
      <Board x={70} y={95} w={260} h={110} c="blue" />
      {[135, 265].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={150} r={46} fill="#c7cdd6" stroke="#7d8794" strokeWidth={2} />
          <circle cx={cx} cy={150} r={38} fill="#2a2f37" />
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} d={`M${cx - 30} ${128 + i * 7} h60`} stroke="#3c434e" strokeWidth={2.5} />
          ))}
        </g>
      ))}
      <rect x={180} y={110} width={40} height={12} rx={6} fill="#c8ced8" />
      <Header x={175} y={196} n={4} gap={12} />
      <Silk x={200} y={180} size={11} anchor="middle">HC-SR04</Silk>
    </g>
  ),
  "sensor-dht": () => (
    <g>
      <Board x={140} y={190} w={120} h={46} c="blue" />
      <rect x={150} y={60} width={100} height={130} rx={8} fill="#eef1f5" stroke="#b9c1cc" strokeWidth={2} />
      {Array.from({ length: 5 }).map((_, r) =>
        Array.from({ length: 4 }).map((_, c) => (
          <rect key={`${r}-${c}`} x={164 + c * 20} y={78 + r * 20} width={12} height={12} rx={2} fill="#c9d0da" />
        )),
      )}
      <Header x={186} y={226} n={3} gap={14} />
      <Silk x={200} y={210} size={10} anchor="middle">DHT22</Silk>
    </g>
  ),
  "sensor-pir": () => (
    <g>
      <Board x={110} y={110} w={180} h={120} c="green" />
      <circle cx={200} cy={150} r={62} fill="#f3f5f8" stroke="#c9d0da" strokeWidth={2} />
      {Array.from({ length: 6 }).map((_, i) => (
        <path key={i} d={`M${148 + i * 20} 108 q8 42 0 84`} stroke="#d8dde5" strokeWidth={2} fill="none" />
      ))}
      <circle cx={186} cy={136} r={14} fill="#ffffff" opacity={0.7} />
      <Pot x={130} y={208} />
      <Pot x={270} y={208} />
      <Header x={186} y={222} n={3} gap={14} />
    </g>
  ),
  "sensor-ir": () => (
    <g>
      <Board x={110} y={120} w={200} h={70} c="blue" />
      <g>
        <rect x={60} y={138} width={50} height={14} rx={7} fill="#dfe7f2" />
        <rect x={60} y={158} width={50} height={14} rx={7} fill="#20242b" />
      </g>
      <Pot x={160} y={156} />
      <Chip x={198} y={140} w={34} h={30} label="LM393" />
      <Led x={256} y={140} c="#22c55e" />
      <Led x={256} y={172} c="#ff4d4d" />
      <Header x={290} y={140} n={3} gap={14} vertical />
    </g>
  ),
  "sensor-gas": () => (
    <g>
      <Board x={110} y={150} w={180} h={80} c="blue" />
      <circle cx={200} cy={136} r={58} fill="#d0d6de" stroke="#8b95a3" strokeWidth={3} />
      <circle cx={200} cy={136} r={46} fill="#e9ecf0" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M${162 + i * 9.5} 100 v72`} stroke="#b4bcc7" strokeWidth={2} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={`h${i}`} d={`M158 ${104 + i * 9.5} h84`} stroke="#b4bcc7" strokeWidth={2} />
      ))}
      <Pot x={140} y={210} />
      <Header x={232} y={214} n={4} gap={12} />
    </g>
  ),
  "module-rfid": () => (
    <g>
      <Board x={90} y={60} w={220} h={180} c="blue" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={110 + i * 10} y={74 + i * 10} width={150 - i * 20} height={110 - i * 20} rx={10} fill="none" stroke="#c9a54a" strokeWidth={3} />
      ))}
      <Chip x={240} y={196} w={34} h={26} label="RC522" />
      <Header x={110} y={226} n={8} gap={13} />
      <path d="M330 120 q30 30 0 60 M345 105 q50 45 0 90" stroke="#00d9ff" strokeWidth={2.5} fill="none" opacity={0.7} className="animate-led" />
    </g>
  ),
  "module-oled": () => (
    <g>
      <Board x={110} y={80} w={180} h={150} c="black" />
      <rect x={122} y={108} width={156} height={104} rx={3} fill="#05070b" stroke="#2a313d" />
      <rect x={130} y={118} width={140} height={84} fill="#00141c" />
      <text x={140} y={142} fontSize={14} fill="#00d9ff" fontFamily="IBM Plex Mono, monospace">SYN6</text>
      <text x={140} y={162} fontSize={10} fill="#00d9ff" fontFamily="IBM Plex Mono, monospace">T 27.4C</text>
      <path d="M140 190 l14 -8 l12 4 l12 -14 l14 8 l12 -10 l16 6 l16 -12" stroke="#00d9ff" strokeWidth={2} fill="none" />
      <Header x={176} y={92} n={4} gap={14} />
    </g>
  ),
  "module-relay": () => (
    <g>
      <Board x={90} y={100} w={220} h={110} c="blue" />
      <rect x={150} y={110} width={90} height={74} rx={4} fill="#1f5fd6" stroke="#7aa3f0" />
      <Silk x={195} y={140} size={10} anchor="middle" c="#e8f0ff">SRD-05VDC</Silk>
      <Silk x={195} y={156} size={8} anchor="middle" c="#e8f0ff">10A 250VAC</Silk>
      <rect x={252} y={120} width={50} height={60} rx={3} fill="#1f8a4c" />
      {[132, 150, 168].map((y) => (
        <circle key={y} cx={277} cy={y} r={6} fill="#c4ccd6" />
      ))}
      <Header x={104} y={134} n={3} gap={14} vertical />
      <Led x={130} y={196} c="#ff4d4d" />
    </g>
  ),
  "module-driver": () => (
    <g>
      <Board x={100} y={70} w={200} h={170} c="red" />
      <rect x={160} y={82} width={80} height={70} rx={3} fill="#1b1d22" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={164 + i * 9.5} y={86} width={5} height={62} fill="#2d323a" />
      ))}
      <Chip x={170} y={156} w={60} h={18} label="L298N" />
      <Cap x={130} y={190} r={12} />
      <Cap x={270} y={190} r={12} />
      {[112, 272].map((x) => (
        <rect key={x} x={x} y={96} width={18} height={40} rx={2} fill="#1f6fd6" />
      ))}
      <Header x={170} y={222} n={6} gap={12} />
    </g>
  ),
  "module-gps": () => (
    <g>
      <Board x={110} y={80} w={180} h={150} c="blue" />
      <rect x={150} y={96} width={100} height={100} rx={4} fill="#d5b27a" stroke="#a6845a" />
      <rect x={168} y={114} width={64} height={64} rx={3} fill="#c9a160" />
      <circle cx={200} cy={146} r={8} fill="#e3e7ee" />
      <Header x={162} y={216} n={4} gap={14} />
      <Led x={270} y={210} c="#22c55e" />
    </g>
  ),
  "power-buck": () => (
    <g>
      <Board x={80} y={100} w={240} h={110} c="blue" />
      <Cap x={124} y={140} r={20} c="#1b2742" />
      <Cap x={276} y={140} r={20} c="#1b2742" />
      <rect x={168} y={120} width={58} height={58} rx={6} fill="#2a2f37" />
      <circle cx={197} cy={149} r={20} fill="#3a3f48" stroke="#c9a54a" strokeWidth={4} strokeDasharray="4 3" />
      <Chip x={170} y={186} w={50} h={16} label="LM2596" />
      <rect x={240} y={174} width={30} height={22} rx={3} fill="#2459c9" />
      <circle cx={262} cy={185} r={4} fill="#d8b660" />
      <Silk x={92} y={198} size={9}>IN</Silk>
      <Silk x={292} y={198} size={9}>OUT</Silk>
    </g>
  ),
  "power-charger": () => (
    <g>
      <Board x={130} y={110} w={140} h={90} c="blue" />
      <Usb x={110} y={145} type="c" />
      <Chip x={180} y={132} w={30} h={24} label="4056" />
      <Chip x={222} y={160} w={22} h={14} legs={false} />
      <Led x={190} y={180} c="#ff4d4d" />
      <Led x={210} y={180} c="#00d9ff" />
      {[124, 186].map((y) => (
        <g key={y}>
          <rect x={248} y={y - 8} width={14} height={16} fill="#d8b660" />
        </g>
      ))}
    </g>
  ),
  "power-cell": () => (
    <g>
      <rect x={84} y={118} width={232} height={74} rx={14} fill="#000" opacity={0.45} transform="translate(4 8)" />
      <rect x={84} y={118} width={232} height={74} rx={14} fill="#1f6fd6" />
      <rect x={84} y={118} width={232} height={22} rx={10} fill="#ffffff" opacity={0.12} />
      <rect x={316} y={140} width={12} height={30} rx={3} fill="#c4ccd6" />
      <Silk x={150} y={164} size={18} c="#ffffff">18650</Silk>
      <Silk x={238} y={162} size={11} c="#e8f0ff">3.7V</Silk>
    </g>
  ),
  "wire-jumper": () => (
    <g>
      {["#ff4d4d", "#f5b942", "#22c55e", "#00d9ff", "#1677ff", "#a855f7", "#f5f5f5", "#1b1d22"].map((c, i) => (
        <g key={c}>
          <path d={`M70 ${90 + i * 16} C 170 ${40 + i * 22}, 230 ${250 - i * 12}, 330 ${100 + i * 15}`} stroke={c} strokeWidth={7} fill="none" strokeLinecap="round" />
          <rect x={52} y={84 + i * 16} width={20} height={12} rx={2} fill="#14171c" />
          <rect x={328} y={94 + i * 15} width={20} height={12} rx={2} fill="#14171c" />
        </g>
      ))}
    </g>
  ),
  breadboard: () => (
    <g>
      <rect x={44} y={88} width={312} height={132} rx={8} fill="#000" opacity={0.4} transform="translate(4 8)" />
      <rect x={44} y={88} width={312} height={132} rx={8} fill="#eef1f5" stroke="#c9d0da" />
      <path d="M56 100 h288 M56 208 h288" stroke="#ff4d4d" strokeWidth={1.5} opacity={0.6} />
      <path d="M56 112 h288 M56 196 h288" stroke="#1677ff" strokeWidth={1.5} opacity={0.6} />
      <rect x={52} y={150} width={296} height={8} fill="#d9dee6" />
      {Array.from({ length: 28 }).map((_, c) =>
        [124, 132, 140, 166, 174, 182].map((y) => <rect key={`${c}-${y}`} x={60 + c * 10.4} y={y - 2} width={3.5} height={3.5} fill="#8b95a3" />),
      )}
      {Array.from({ length: 24 }).map((_, c) =>
        [104, 116, 192, 204].map((y) => <rect key={`r${c}-${y}`} x={66 + c * 11.6} y={y - 2} width={3.5} height={3.5} fill="#8b95a3" />),
      )}
    </g>
  ),
  "wire-usb": () => (
    <g>
      <path d="M90 150 C 160 60, 240 240, 310 150" stroke="#1b1f27" strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M90 150 C 160 60, 240 240, 310 150" stroke="#3a4250" strokeWidth={3} fill="none" opacity={0.6} />
      <rect x={42} y={132} width={52} height={36} rx={5} fill="#22262e" />
      <rect x={22} y={138} width={24} height={24} rx={2} fill="#c4ccd6" />
      <rect x={306} y={134} width={46} height={32} rx={6} fill="#22262e" />
      <rect x={350} y={142} width={22} height={16} rx={6} fill="#c4ccd6" />
    </g>
  ),
  "motor-servo": () => (
    <g>
      <rect x={110} y={110} width={180} height={100} rx={8} fill="#000" opacity={0.45} transform="translate(4 8)" />
      <rect x={80} y={140} width={240} height={20} rx={4} fill="#1a4fb8" />
      <rect x={110} y={110} width={180} height={100} rx={8} fill="#1f5fd6" stroke="#7aa3f0" />
      <circle cx={160} cy={130} r={26} fill="#1a4fb8" />
      <circle cx={160} cy={130} r={10} fill="#f3f5f8" />
      <path d="M160 130 L 250 112" stroke="#f3f5f8" strokeWidth={14} strokeLinecap="round" />
      <circle cx={160} cy={130} r={5} fill="#9aa6b6" />
      <Silk x={240} y={190} size={16} c="#e8f0ff">SG90</Silk>
      {["#7a4a2a", "#ff4d4d", "#f59e0b"].map((c, i) => (
        <path key={c} d={`M290 ${180 + i * 6} C 330 ${180 + i * 6}, 330 ${240 + i * 6}, 370 ${236 + i * 6}`} stroke={c} strokeWidth={4} fill="none" />
      ))}
    </g>
  ),
  "motor-stepper": () => (
    <g>
      <circle cx={140} cy={150} r={70} fill="#000" opacity={0.45} transform="translate(4 8)" />
      <circle cx={140} cy={150} r={70} fill="#c4ccd6" stroke="#7d8794" strokeWidth={2} />
      <circle cx={140} cy={150} r={56} fill="#d8dee6" />
      <circle cx={120} cy={130} r={14} fill="#9aa6b6" />
      <rect x={116} y={126} width={8} height={8} fill="#5b6573" />
      <rect x={110} y={210} width={60} height={20} rx={3} fill="#1f5fd6" />
      <Board x={232} y={96} w={120} h={110} c="green" />
      <Chip x={252} y={120} w={60} h={26} label="ULN2003" />
      {[0, 1, 2, 3].map((i) => (
        <Led key={i} x={260 + i * 18} y={176} c="#ff4d4d" />
      ))}
    </g>
  ),
  kit: () => (
    <g>
      <rect x={60} y={80} width={280} height={160} rx={14} fill="#000" opacity={0.45} transform="translate(4 8)" />
      <rect x={60} y={80} width={280} height={160} rx={14} fill="#121a26" stroke="#263244" strokeWidth={2} />
      <path d="M60 140 h280 M200 140 v100 M130 80 v60" stroke="#263244" strokeWidth={2} />
      <g transform="translate(18 82) scale(0.42)">
        <Board x={70} y={60} w={260} h={140} c="teal" holes={false} />
        <Chip x={160} y={110} w={90} h={30} label="UNO" />
      </g>
      <g transform="translate(150 70) scale(0.5)">
        <circle cx={135} cy={150} r={40} fill="#c7cdd6" />
        <circle cx={135} cy={150} r={32} fill="#2a2f37" />
        <circle cx={245} cy={150} r={40} fill="#c7cdd6" />
        <circle cx={245} cy={150} r={32} fill="#2a2f37" />
      </g>
      <rect x={218} y={156} width={100} height={64} rx={6} fill="#eef1f5" />
      {Array.from({ length: 8 }).map((_, c) => (
        <rect key={c} x={226 + c * 11} y={180} width={4} height={4} fill="#8b95a3" />
      ))}
      {["#ff4d4d", "#f5b942", "#22c55e", "#00d9ff"].map((c, i) => (
        <path key={c} d={`M78 ${170 + i * 14} q60 -10 110 6`} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" />
      ))}
      <Silk x={318} y={108} size={13} anchor="end" c="#00d9ff">SYN6 KIT</Silk>
    </g>
  ),
  "component-resistor": () => (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(0 ${i * 40})`}>
          <path d="M60 100 h280" stroke="#b9c2cf" strokeWidth={3} />
          <rect x={150} y={88} width={100} height={24} rx={12} fill="#7ab8e8" />
          {[
            ["#7a4a2a", "#1b1d22", "#ff4d4d", "#c9a54a"],
            ["#f5b942", "#8a3ffc", "#7a4a2a", "#c9a54a"],
            ["#7a4a2a", "#1b1d22", "#f59e0b", "#c9a54a"],
            ["#ff4d4d", "#ff4d4d", "#7a4a2a", "#c9a54a"],
          ][i].map((c, j) => (
            <rect key={j} x={166 + j * 18 + (j === 3 ? 10 : 0)} y={88} width={7} height={24} fill={c} />
          ))}
        </g>
      ))}
    </g>
  ),
  "tool-iron": () => (
    <g>
      <path d="M40 210 L 210 120" stroke="#c4ccd6" strokeWidth={6} strokeLinecap="round" />
      <path d="M30 216 L 46 207" stroke="#f5b942" strokeWidth={4} strokeLinecap="round" />
      <rect x={200} y={98} width={70} height={36} rx={8} transform="rotate(-28 235 116)" fill="#2a2f37" />
      <rect x={250} y={58} width={120} height={46} rx={18} transform="rotate(-28 310 81)" fill="#1f5fd6" />
      <circle cx={292} cy={88} r={9} fill="#f3f5f8" />
      <path d="M352 44 q24 -14 40 -10" stroke="#1b1d22" strokeWidth={8} fill="none" strokeLinecap="round" />
      <circle cx={40} cy={210} r={14} fill="#ff7a3d" opacity={0.25} className="animate-led" />
    </g>
  ),
  "tool-meter": () => (
    <g>
      <rect x={130} y={50} width={140} height={210} rx={16} fill="#000" opacity={0.45} transform="translate(4 8)" />
      <rect x={130} y={50} width={140} height={210} rx={16} fill="#f5b942" />
      <rect x={140} y={60} width={120} height={190} rx={10} fill="#1b1d22" />
      <rect x={152} y={72} width={96} height={44} rx={4} fill="#b5c9b4" />
      <text x={238} y={104} fontSize={24} textAnchor="end" fill="#20291f" fontFamily="IBM Plex Mono, monospace">
        5.02
      </text>
      <circle cx={200} cy={170} r={34} fill="#2a2f37" stroke="#3c434e" strokeWidth={3} />
      <path d="M200 170 L 200 140" stroke="#f3f5f8" strokeWidth={6} strokeLinecap="round" />
      {[160, 200, 240].map((x, i) => (
        <circle key={x} cx={x} cy={228} r={8} fill={i === 2 ? "#ff4d4d" : "#0b0d11"} stroke="#3c434e" strokeWidth={2} />
      ))}
    </g>
  ),
};

function ProductArtBase({ kind, view = "top", className, title, bare }: { kind: string; view?: View; className?: string; title?: string; bare?: boolean }) {
  const draw = drawings[kind] ?? drawings["board-esp32"];
  const transform =
    view === "detail" ? "translate(-200 -150) scale(2)" : view === "angle" ? "translate(30 20) skewX(-8) scale(0.85)" : undefined;
  const gid = useId();
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={title ?? "Product illustration"}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="45%" r="65%">
          <stop offset="0" stopColor="#D4AF37" stopOpacity="0.22" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
      </defs>
      {!bare && <rect width="400" height="300" fill={`url(#${gid})`} />}
      <g transform={transform}>{draw()}</g>
    </svg>
  );
}

export const ProductArt = memo(ProductArtBase);

export function ProductVisual({
  product,
  view = "top",
  className,
}: {
  product: { name: string; image_kind: string; images: { url: string; alt: string }[] };
  view?: View;
  className?: string;
}) {
  const idx = view === "top" ? 0 : view === "angle" ? 1 : 2;
  const img = product.images[idx] ?? (view === "top" ? product.images[0] : undefined);
  if (img) {
    // photos are shown whole on white (most source photos have light backgrounds)
    return <Photo src={img.url} alt={img.alt || product.name} light className="size-full" imgClassName={cn(className, "object-contain p-3")} />;
  }
  return <ProductArt kind={product.image_kind} view={view} className={className} title={product.name} />;
}

export const ART_KINDS = Object.keys(drawings);

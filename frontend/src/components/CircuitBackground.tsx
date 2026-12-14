import { useReducedMotion } from 'framer-motion'

const traces = [
  'M0 120h180l40 40h220',
  'M0 420h120l60-60h260l40 40h140',
  'M1440 90h-220l-40 40h-200',
  'M1440 520h-160l-40-40h-260',
  'M720 0v80h120l40 40h180',
  'M300 640v-80h160l40-40h120',
  'M1100 640v-60h-120l-30-30h-90',
]
const nodes: [number, number][] = [
  [220, 160], [440, 160], [180, 360], [620, 400], [1180, 130], [980, 130], [1280, 480], [1020, 480], [840, 120], [1020, 160], [500, 520], [620, 520],
]

/** Decorative animated circuit traces behind the hero. */
export function CircuitBackground() {
  const reduce = useReducedMotion()
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="trace-g" x1="0" x2="1">
          <stop stopColor="#1677FF" />
          <stop offset="1" stopColor="#00D9FF" />
        </linearGradient>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0v40" fill="none" stroke="#263244" strokeOpacity="0.35" strokeWidth="1" />
        </pattern>
        <radialGradient id="fade" cx="0.7" cy="0.45" r="0.7">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="grid-mask">
          <rect width="1440" height="640" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="1440" height="640" fill="url(#grid)" mask="url(#grid-mask)" />
      <g fill="none" stroke="url(#trace-g)" strokeWidth="1.5" strokeOpacity="0.45" strokeLinecap="round">
        {traces.map((d, i) => (
          <path
            key={d}
            d={d}
            strokeDasharray="700"
            strokeDashoffset={reduce ? 0 : 700}
            style={reduce ? undefined : { animation: `trace 3.2s ${i * 0.35}s ease-out forwards` }}
          />
        ))}
      </g>
      <g fill="#00D9FF">
        {nodes.map(([x, y], i) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3" style={reduce ? { opacity: 0.6 } : { animation: `pulse-dot 2.4s ${i * 0.2}s ease-in-out infinite` }} />
        ))}
      </g>
    </svg>
  )
}

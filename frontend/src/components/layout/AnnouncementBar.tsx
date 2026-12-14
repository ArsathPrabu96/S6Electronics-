import { ShieldCheck, Truck, Zap } from 'lucide-react'

const items = [
  { icon: Zap, text: 'New arrivals: ESP32-S3 boards' },
  { icon: Truck, text: 'Free shipping above ₹499 (sample offer)' },
  { icon: ShieldCheck, text: 'Secure payments via Razorpay' },
]

export function AnnouncementBar() {
  return (
    <div className="bg-[linear-gradient(90deg,#0f2a52_0%,#1677ff_50%,#0f2a52_100%)]">
      <div className="container-x flex items-center justify-center gap-7 py-2.5 text-xs font-medium">
        {items.map(({ icon: Icon, text }, i) => (
          <span key={text} className={`items-center gap-2 ${i === 0 ? 'inline-flex' : 'hidden md:inline-flex'}`}>
            <Icon className="size-3.5 text-cyan" aria-hidden />
            {text}
          </span>
        ))}
      </div>
    </div>
  )
}

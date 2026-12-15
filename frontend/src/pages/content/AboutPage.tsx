import { Link } from "react-router-dom";
import { Cpu, GraduationCap, Rocket, Wrench } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/Button";
import { ProductArt } from "@/components/product/ProductArt";

const WHO = [
  { icon: Cpu, title: "Engineers and IoT developers", body: "Reliable boards and modules with the electrical data you need to design around them." },
  { icon: GraduationCap, title: "Students and institutions", body: "Starter kits and lab quantities for projects, labs and final-year builds." },
  { icon: Wrench, title: "Makers and hobbyists", body: "The sensors, wires and tools that turn a weekend idea into a working prototype." },
  { icon: Rocket, title: "Hardware startups", body: "A dependable source for prototyping parts while you move toward production." },
];

export default function AboutPage() {
  return (
    <div>
      <Seo title="About SYN6 Electronics" description="SYN6 Electronics supplies microcontrollers, sensors, modules and tools to engineers, students and makers across India." />
      <section className="border-b border-line">
        <div className="container-x grid items-center gap-10 py-12 md:grid-cols-2 md:py-16">
          <div>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "About us" }]} />
            <h1 className="mt-6 text-4xl font-bold md:text-5xl">Parts for people who build</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              SYN6 Electronics is an Indian store for electronic components, microcontrollers, IoT hardware and robotics parts. We exist so that the
              part you need is easy to find, clearly documented and at your door quickly.
            </p>
            <p className="mt-4 font-display text-accent">Powering Ideas. Building Innovation.</p>
          </div>
          <div className="card pcb-grid overflow-hidden p-4">
            <ProductArt kind="board-uno" className="w-full" title="Development board" />
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-2xl font-semibold md:text-3xl">Who we serve</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHO.map((w) => (
            <div key={w.title} className="card p-6">
              <w.icon className="size-6 text-accent" aria-hidden />
              <h3 className="mt-4 font-display text-lg font-semibold">{w.title}</h3>
              <p className="mt-2 text-sm text-muted">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="prose-syn">
            <h2>What we care about</h2>
            <p>
              Technical accuracy. Every product page lists operating voltage, current, interface and pin information so you can check
              compatibility before you order, not after.
            </p>
            <p>Honest pricing in rupees with GST included, and shipping costs shown before you pay.</p>
            <p>Secure checkout through Razorpay. We never see or store your card details.</p>
          </div>
          <div className="card flex flex-col justify-center p-8">
            <h2 className="text-2xl font-semibold">Have a project in mind?</h2>
            <p className="mt-2 text-muted">Tell us what you're building and we'll help you pick compatible parts.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/contact">Contact us</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/shop">Browse the catalogue</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

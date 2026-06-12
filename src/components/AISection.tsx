import Image from "next/image";
import { ArrowRightIcon, SparklesIcon } from "@/components/icons";

const FEATURES = [
  {
    title: "Ask Anything, Anytime, Anywhere.",
    body: "Quick AI combines the power of AI with the web to answer any question.",
  },
  {
    title: "Always On ChatGPT.",
    body: "Stuck while coding? Need help writing an email? Meet your new virtual assistant.",
  },
  {
    title: "Your Automation Assistant.",
    body: "Create your own AI Commands to automate repetitive tasks and eliminate chores.",
  },
];

export function AISection() {
  return (
    <section className="relative overflow-hidden px-4 py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="ray-section-title">Your Mac just got smarter.</h2>
        <p className="ray-section-subtitle">
          AI where it&apos;s most useful - on your OS.
        </p>

        <div className="relative mt-16 flex justify-center">
          {/* glow */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2">
            <Image
              src="/images/isolatedCube.png"
              alt=""
              width={760}
              height={760}
              className="opacity-70"
            />
          </div>

          {/* AI window */}
          <div className="w-full max-w-[760px] overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c0f]/70 shadow-[0_40px_120px_-30px_rgba(255,70,70,0.25)] backdrop-blur-md">
            <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-4">
              <SparklesIcon className="h-4 w-4 text-[#FF6363]" />
              <span className="text-[15px] text-white">
                How do I quit V
                <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-white/70 align-middle" />
              </span>
            </div>
            <div className="h-[260px] bg-gradient-to-br from-transparent via-[#1a0d0e]/40 to-[#3a1416]/30" />
          </div>
        </div>

        <div className="mt-7 flex justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all ${
                i === 0 ? "w-6 bg-[#FF6363]" : "w-3 bg-white/15"
              }`}
            />
          ))}
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="max-w-[280px]">
              <p className="text-sm leading-relaxed">
                <span className="font-semibold text-white">{f.title} </span>
                <span className="text-ray-text-dim">{f.body}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <a
            href="#"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white"
          >
            More about AI
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

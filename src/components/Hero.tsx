import { AppleIcon, ArrowRightIcon, WindowsIcon } from "@/components/icons";

export function Hero() {
  return (
    <section className="relative flex min-h-[760px] flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-[120px]">
      {/* Red diagonal light streaks */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="ray-streaks ray-fade-mask h-[150%] w-[150%] -translate-y-[6%] opacity-90" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,transparent_30%,#07080a_82%)]" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <h1 className="max-w-[760px] text-balance text-[52px] font-semibold leading-[1.02] tracking-[-0.02em] text-white sm:text-[68px]">
          Your shortcut to everything.
        </h1>
        <p className="mt-6 max-w-[440px] text-balance text-[15px] font-medium leading-relaxed text-ray-text-dim sm:text-base">
          A collection of powerful productivity tools all within an extendable
          launcher. Fast, ergonomic and reliable.
        </p>
      </div>

      <div className="relative z-10 mt-[280px] flex flex-col items-center gap-5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href="#"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition-transform hover:scale-[1.02]"
          >
            <AppleIcon className="h-4 w-4" />
            Download for Mac
          </a>
          <a
            href="#"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/10"
          >
            <WindowsIcon className="h-4 w-4" />
            Download for Windows (beta)
          </a>
        </div>
        <p className="font-mono text-xs text-ray-text-dimmer">
          v1.104.19 &nbsp;|&nbsp; macOS 13+ &nbsp;|&nbsp; Install via homebrew
        </p>

        <a
          href="#"
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-4 pr-2 text-[13px] backdrop-blur-sm transition-colors hover:bg-white/[0.08]"
        >
          <span className="font-medium text-white">Try the new Raycast</span>
          <span className="inline-flex items-center gap-1 text-ray-text-dim">
            Learn more
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </span>
        </a>
      </div>
    </section>
  );
}

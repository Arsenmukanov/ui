import Image from "next/image";

export function Automate() {
  return (
    <section className="px-4 py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="ray-section-title">Don&apos;t repeat yourself.</h2>
        <p className="ray-section-subtitle">Automate the things you do all the time.</p>

        <div className="mt-16 grid gap-5">
          {/* Snippets — wide card */}
          <div className="relative grid items-center gap-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0a0b0e] p-8 md:grid-cols-2">
            <div className="relative z-10 max-w-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[0.06] text-ray-text-dim">
                  ☰
                </span>
                <h3 className="text-base font-semibold text-white">Snippets</h3>
              </div>
              <p className="text-[13px] leading-relaxed text-ray-text-dim">
                Tired of typing the same thing? Create a snippet and insert it by
                simply typing its keyword.
              </p>
            </div>

            <div className="relative">
              <Image
                src="/images/snippets-blue-glass.png"
                alt=""
                fill
                className="object-cover opacity-90"
                sizes="500px"
              />
              <div className="relative z-10 ml-auto w-full max-w-[340px] rounded-xl border border-white/10 bg-[#0d0f13]/80 p-4 backdrop-blur-md">
                <p className="mb-3 text-[13px] text-white">Sure, here you go:</p>
                <div className="h-10 rounded-md border border-white/10 bg-black/30" />
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-ray-text-dim">☺</span>
                  <span className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-black">
                    Send
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* Quicklinks */}
            <div className="rounded-2xl border border-white/10 bg-[#0a0b0e] p-8">
              <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                <p className="mb-2 text-[13px] text-white">scratch</p>
                <p className="mb-1.5 text-[11px] text-ray-text-dimmer">Results</p>
                <div className="flex items-center gap-2 rounded-md bg-white/[0.06] px-2 py-1.5 text-[13px]">
                  <span className="grid h-4 w-4 place-items-center rounded bg-[#FF6363] text-[9px]">
                    F
                  </span>
                  <span className="text-white">Figma Scratchpad</span>
                  <span className="text-ray-text-dimmer">figma.com</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1.5 text-[13px]">
                  <span className="grid h-4 w-4 place-items-center rounded bg-white/10 text-[9px]">
                    F
                  </span>
                  <span className="text-ray-text-dim">Framer Scratchpad</span>
                  <span className="text-ray-text-dimmer">framer.com</span>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-2">
                <span className="text-ray-text-dim">🔗</span>
                <h3 className="text-base font-semibold text-white">Quicklinks</h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ray-text-dim">
                Say goodbye to open tabs. Create quicklinks to launch anything
                from anywhere.
              </p>
            </div>

            {/* Hotkeys */}
            <div className="rounded-2xl border border-white/10 bg-[#0a0b0e] p-8">
              <div className="flex items-center justify-center gap-3 py-6">
                {[
                  ["⌥", "option"],
                  ["⌘", "command"],
                  ["", "L"],
                ].map(([sym, label], i) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="flex h-20 w-20 flex-col items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <span className="self-start text-sm text-ray-text-dim">
                        {sym}
                      </span>
                      <span className="self-start text-sm font-medium text-white">
                        {label}
                      </span>
                    </div>
                    {i < 2 && <span className="text-ray-text-dim">+</span>}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-ray-text-dim">⌨</span>
                <h3 className="text-base font-semibold text-white">
                  Hotkeys and Aliases
                </h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ray-text-dim">
                Speed up your workflow by assigning hotkeys or aliases to common
                commands or apps.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { AppleIcon, WindowsIcon } from "@/components/icons";

const ROWS: string[][] = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["~", "Z", "X", "C", "V", "B", "N", "M", "<", ">"],
];

export function CommandYourTime() {
  return (
    <section className="relative overflow-hidden px-4 pb-24 pt-16">
      <div className="mx-auto max-w-[1100px]">
        {/* dim keyboard */}
        <div className="ray-fade-mask relative mx-auto flex max-w-[820px] flex-col items-center gap-2.5 opacity-[0.16]">
          {ROWS.map((row, i) => (
            <div key={i} className="flex gap-2.5">
              {row.map((key) => (
                <div
                  key={key}
                  className="flex h-[72px] w-[72px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-2xl text-white"
                >
                  {key}
                </div>
              ))}
            </div>
          ))}
          <div className="flex gap-2.5">
            {["control", "option", "command"].map((k) => (
              <div
                key={k}
                className="flex h-[72px] w-24 items-end justify-start rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white"
              >
                {k}
              </div>
            ))}
            <div className="h-[72px] w-[260px] rounded-xl border border-white/10 bg-white/[0.03]" />
            {["command", "option"].map((k) => (
              <div
                key={k}
                className="flex h-[72px] w-24 items-end justify-start rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white"
              >
                {k}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-2 flex flex-col items-center">
          <h2 className="ray-section-title">Take the short way.</h2>
          <p className="ray-section-subtitle">Download and use Raycast for free.</p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition-transform hover:scale-[1.02]"
            >
              <AppleIcon className="h-4 w-4" />
              Download for Mac
            </a>
            <a
              href="#"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <WindowsIcon className="h-4 w-4" />
              Download for Windows (beta)
            </a>
          </div>
          <p className="mt-5 font-mono text-xs text-ray-text-dimmer">
            v1.104.19 &nbsp;|&nbsp; macOS 13+ &nbsp;|&nbsp; Install via homebrew
          </p>
        </div>
      </div>
    </section>
  );
}

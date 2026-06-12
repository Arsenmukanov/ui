import Image from "next/image";
import { ChevronDownIcon } from "@/components/icons";

const CLIPBOARD_ITEMS = [
  { label: "Image (1200 × 1000)", swatch: null, kind: "img" },
  { label: "#FF6363", swatch: "#FF6363", active: true },
  { label: "#59D499", swatch: "#59D499" },
  { label: "#56C2FF", swatch: "#56C2FF" },
  { label: "#FFC531", swatch: "#FFC531" },
  { label: "https://raycast.com", swatch: null, kind: "link" },
  { label: "https://github.com/raycast/exten…", swatch: null, kind: "link" },
  { label: "The first Macintosh computer w…", swatch: null, kind: "doc" },
  { label: "hello@raycast.com", swatch: null, kind: "mail" },
] as const;

function ClipboardWindow() {
  return (
    <div className="mx-auto w-full max-w-[860px] overflow-hidden rounded-xl border border-white/10 bg-[#0b0c0f]/80 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md">
      {/* search bar */}
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3">
        <span className="text-ray-text-dimmer">←</span>
        <span className="flex-1 text-[15px] text-ray-text-dimmer">
          Type to filter entries...
        </span>
        <span className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-ray-text-dim">
          All Types
          <ChevronDownIcon className="h-3 w-3" />
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* list */}
        <div className="border-r border-white/[0.06] p-2">
          <p className="px-2 py-1 text-[11px] font-medium text-ray-text-dimmer">
            Today
          </p>
          {CLIPBOARD_ITEMS.map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-2.5 rounded-md px-2 py-[7px] text-[13px] ${
                "active" in item && item.active
                  ? "bg-white/[0.07] text-white"
                  : "text-ray-text-dim"
              }`}
            >
              {item.swatch ? (
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{ background: item.swatch }}
                />
              ) : (
                <span className="grid h-3.5 w-3.5 shrink-0 place-items-center text-[10px] text-ray-text-dimmer">
                  {item.kind === "link"
                    ? "↗"
                    : item.kind === "mail"
                      ? "✉"
                      : item.kind === "doc"
                        ? "▤"
                        : "▦"}
                </span>
              )}
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>

        {/* detail */}
        <div className="flex flex-col">
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="flex flex-col items-center gap-3">
              <span
                className="h-20 w-20 rounded-full"
                style={{
                  background: "#FF6363",
                  boxShadow: "0 0 60px 4px rgba(255,99,99,0.45)",
                }}
              />
              <span className="font-mono text-xs text-ray-text-dim">#FF6363</span>
            </div>
          </div>
          <div className="border-t border-white/[0.06] px-5 py-4 text-[13px]">
            <p className="mb-3 font-medium text-white">Information</p>
            {[
              ["Application", "VS Code"],
              ["Content Type", "Color"],
              ["Copied", "Today, 13:35:07"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-b border-white/[0.04] py-1.5 last:border-0"
              >
                <span className="text-ray-text-dim">{k}</span>
                <span className="text-white">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* footer */}
      <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5 text-[12px]">
        <span className="flex items-center gap-2 font-medium text-white">
          <span className="grid h-4 w-4 place-items-center rounded bg-[#FF6363] text-[9px]">
            ▦
          </span>
          Clipboard History
        </span>
        <span className="flex items-center gap-3 text-ray-text-dim">
          <span className="flex items-center gap-1.5">
            Copy to Clipboard
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
              ↵
            </kbd>
          </span>
          <span className="h-3 w-px bg-white/10" />
          <span className="flex items-center gap-1.5">
            Actions
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
              ⌘K
            </kbd>
          </span>
        </span>
      </div>
    </div>
  );
}

export function ShortcutsSection() {
  return (
    <section className="relative px-4 py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="ray-section-title">Take shortcuts, not detours.</h2>
        <p className="ray-section-subtitle">One interface, everything you need.</p>

        <div className="relative mt-16">
          {/* feature backdrop */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[120%] -translate-x-1/2 -translate-y-1/2">
            <Image
              src="/images/featureBackground.png"
              alt=""
              width={1793}
              height={1011}
              className="w-full opacity-80"
              priority={false}
            />
          </div>

          <div className="rounded-[20px] border border-white/[0.06] bg-black/40 p-6 backdrop-blur-sm sm:p-10">
            <ClipboardWindow />
          </div>
        </div>

        <p className="mx-auto mt-10 max-w-[520px] text-center text-sm leading-relaxed text-ray-text-dim">
          <span className="font-semibold text-white">Remember Everything. </span>
          Stop playing Clipboard ping pong - with Clipboard History you&apos;ll
          never forget anything.
        </p>
      </div>
    </section>
  );
}

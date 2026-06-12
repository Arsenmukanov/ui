import { AppleIcon } from "@/components/icons";

const KEY_ROWS = [
  ["esc", "F1", "F2", "F3", "F4", "F5", "F6"],
  ["±", "1", "2", "3", "4", "5", "6"],
  ["⇥", "Q", "W", "E", "R", "T", "Y"],
  ["⇪", "A", "S", "D", "F", "G", "H"],
  ["⇧", "~", "Z", "X", "C", "V", "B"],
];

const CARDS = [
  { title: "Fast.", body: "Think in milliseconds.", top: "16%", left: "30%" },
  { title: "Ergonomic.", body: "Keyboard First.", top: "16%", left: "66%" },
  { title: "Native.", body: "Pure performance.", top: "52%", left: "16%" },
  { title: "Reliable.", body: "99.9% crash-free rate.", top: "52%", left: "52%" },
];

export function GetYourTimeBack() {
  return (
    <section className="relative overflow-hidden px-4 py-24">
      <div className="mx-auto grid max-w-[1100px] items-center gap-12 lg:grid-cols-2">
        <div className="max-w-sm">
          <h2 className="text-[26px] font-semibold leading-tight tracking-tight">
            <span className="text-white">It&apos;s not about saving time. </span>
            <span className="text-ray-text-dim">
              It&apos;s about feeling like you&apos;re never wasting it.
            </span>
          </h2>
          <a
            href="#"
            className="mt-7 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black transition-transform hover:scale-[1.02]"
          >
            <AppleIcon className="h-4 w-4" />
            Download
          </a>
        </div>

        {/* faded keyboard grid with feature cards */}
        <div className="relative h-[420px]">
          <div className="ray-fade-mask absolute inset-0 flex flex-col gap-2 opacity-[0.18]">
            {KEY_ROWS.map((row, i) => (
              <div key={i} className="flex gap-2" style={{ marginLeft: `${i * 14}px` }}>
                {row.map((key, j) => (
                  <div
                    key={j}
                    className="flex h-16 w-16 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-lg text-white"
                  >
                    {key}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {CARDS.map((card) => (
            <div
              key={card.title}
              className="absolute w-[150px] rounded-xl border border-white/10 bg-[#0d0f13]/90 p-3 backdrop-blur-md"
              style={{ top: card.top, left: card.left }}
            >
              <p className="text-[13px] leading-snug">
                <span className="font-semibold text-white">{card.title} </span>
                <span className="text-ray-text-dim">{card.body}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

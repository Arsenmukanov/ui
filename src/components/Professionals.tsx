"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { TESTIMONIALS } from "@/lib/content";

export function Professionals() {
  const [active, setActive] = useState(1);
  const current = TESTIMONIALS[active];

  return (
    <section className="px-4 py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="ray-section-title">Built for professionals like you.</h2>
        <p className="ray-section-subtitle">Used by seriously productive people.</p>

        {/* avatar row */}
        <div className="mt-16 flex items-center justify-center gap-4 overflow-x-auto ray-no-scrollbar">
          {TESTIMONIALS.map((t, i) => {
            const isActive = i === active;
            return (
              <button
                key={t.handle}
                onClick={() => setActive(i)}
                className={cn(
                  "flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 transition-all",
                  isActive
                    ? "border border-white/10 bg-white/[0.05]"
                    : "opacity-40 hover:opacity-70"
                )}
              >
                <Image
                  src={t.avatar}
                  alt={t.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <span className="text-left">
                  <span className="block text-[13px] font-semibold text-white">
                    {t.name}{" "}
                    <span className="font-normal text-ray-text-dim">
                      {t.handle}
                    </span>
                  </span>
                  <span className="block text-xs text-ray-text-dim">
                    {t.title}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="my-14 h-px w-full bg-white/[0.06]" />

        <div className="grid gap-12 md:grid-cols-2">
          <div className="space-y-8">
            <div className="grid grid-cols-[120px_1fr] items-start gap-4">
              <span className="font-mono text-xs uppercase tracking-wider text-ray-text-dimmer">
                Favorite Feature:
              </span>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1 text-[13px] font-medium text-white">
                  <span className="grid h-4 w-4 place-items-center rounded bg-[#FF6363] text-[9px]">
                    ✦
                  </span>
                  AI Chat
                </span>
                <p className="mt-2 text-[13px] text-ray-text-dim">
                  Realtime knowledge, anywhere in your OS.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-start gap-4">
              <span className="font-mono text-xs uppercase tracking-wider text-ray-text-dimmer">
                Top Extension:
              </span>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1 text-[13px] font-medium text-white">
                  <span className="grid h-4 w-4 place-items-center rounded bg-white/80 text-[9px] text-black">
                    N
                  </span>
                  Notion Search
                </span>
                <p className="mt-2 max-w-xs text-[13px] text-ray-text-dim">
                  I forked the Notion Search extension so I can easily paste
                  &quot;tokenized&quot; doc links into Slack.
                </p>
              </div>
            </div>
          </div>

          <div className="border-l border-white/[0.06] pl-8">
            <p className="text-xl font-medium leading-relaxed">
              <span className="text-ray-text-dim">Raycast is incrementally </span>
              <span className="text-white">turning my Mac into an AI-native operating system</span>
              <span className="text-ray-text-dim"> and I&apos;m so here for it.</span>
            </p>
            <p className="mt-4 text-[13px] text-ray-text-dim">
              — {current.name}, {current.title}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { EXTENSIONS, EXTENSION_TABS } from "@/lib/content";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@/components/icons";

export function ExtensionHighlight() {
  const [active, setActive] = useState<(typeof EXTENSION_TABS)[number]>(
    "Productivity"
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  const cards = useMemo(
    () => EXTENSIONS.filter((e) => e.category === active),
    [active]
  );

  const scroll = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  return (
    <section className="px-4 py-24">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <h2 className="text-[26px] font-semibold leading-tight tracking-tight text-white">
              There&apos;s an extension for that.
            </h2>
            <p className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-ray-text-dim">
              Use your favorite tools without even opening them.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
            {EXTENSION_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActive(tab)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                  active === tab
                    ? "bg-white/10 text-white"
                    : "text-ray-text-dim hover:text-white"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={scrollRef}
          className="ray-no-scrollbar mt-12 flex snap-x gap-5 overflow-x-auto pb-2"
        >
          {cards.map((ext) => (
            <article
              key={ext.id}
              className="flex w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10"
              style={{
                background: `linear-gradient(180deg, ${ext.accent} 0%, #0a0b0e 70%)`,
              }}
            >
              <div className="flex items-start justify-between p-5">
                <div className="flex items-center gap-3">
                  <Image
                    src={ext.icon}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-lg"
                  />
                  <h3 className="text-base font-semibold text-white">
                    {ext.name}
                  </h3>
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/5 text-ray-text-dim">
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="px-5 text-[13px] font-medium leading-relaxed text-ray-text-dim">
                {ext.description}
              </p>
              <div className="relative mt-5 h-[200px] w-full overflow-hidden">
                <Image
                  src={ext.web}
                  alt={`${ext.name} preview`}
                  fill
                  className="object-cover object-top"
                  sizes="300px"
                />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <a
            href="#"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ray-text-dim transition-colors hover:text-white"
          >
            Browse thousands more
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
          <div className="flex gap-2">
            <button
              onClick={() => scroll(-1)}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-ray-text-dim transition-colors hover:text-white"
              aria-label="Previous"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll(1)}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-ray-text-dim transition-colors hover:text-white"
              aria-label="Next"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

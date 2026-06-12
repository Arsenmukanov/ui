"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FEATURE_WALL } from "@/lib/content";

export function WhatElse() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setIndex((i) => (i + 1) % FEATURE_WALL.length),
      2600
    );
    return () => clearInterval(id);
  }, []);

  return (
    <section className="px-4 py-24">
      <div className="mx-auto grid max-w-[1100px] items-center gap-12 lg:grid-cols-2">
        <div className="max-w-lg">
          <h2 className="text-[28px] font-semibold leading-snug tracking-tight">
            <span className="block text-white">What else can Raycast do?</span>
            <span className="text-white">It can take notes. </span>
            <span className="text-ray-text-dim">
              Track your flights. Convert anything. Search files. Run scripts.
              Manage your windows. Plan your day. Remind you of stuff. Translate
              into any language. Block distractions. Find text in screenshots.
              Insert Emojis. And much, much more.
            </span>
          </h2>

          <div className="mt-8">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1 text-[13px] font-medium text-white">
              <span className="grid h-4 w-4 place-items-center rounded bg-[#FF6363] text-[9px]">
                ✎
              </span>
              Raycast Notes
            </span>
            <p className="mt-3 max-w-xs text-[13px] text-ray-text-dim">
              A quick way to capture a thought while working on something else.{" "}
              <a href="#" className="text-white underline underline-offset-2">
                Learn more
              </a>
            </p>
          </div>
        </div>

        <div className="relative aspect-square w-full max-w-[460px] justify-self-center">
          {FEATURE_WALL.map((item, i) => (
            <Image
              key={item.title}
              src={item.image}
              alt={item.title}
              width={720}
              height={720}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
              priority={i === 0}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

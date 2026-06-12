"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "@/lib/content";
import { AppleIcon, RaycastLogo } from "@/components/icons";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3 sm:pt-4">
      <nav
        className={cn(
          "pointer-events-auto flex h-[60px] w-full max-w-[1100px] items-center justify-between rounded-2xl pl-5 pr-3 transition-all duration-300",
          scrolled
            ? "border border-white/10 bg-[#0c0e12]/80 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl"
            : "border border-transparent bg-transparent"
        )}
      >
        <a href="#" className="flex items-center gap-2">
          <RaycastLogo className="h-6 w-6" />
          <span className="text-[17px] font-semibold tracking-tight text-white">
            Raycast
          </span>
        </a>

        <ul className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="text-[13px] font-medium text-ray-text-dim transition-colors hover:text-white"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a
            href="#"
            className="hidden text-[13px] font-medium text-ray-text-dim transition-colors hover:text-white sm:inline"
          >
            Log in
          </a>
          <a
            href="#"
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-black transition-transform hover:scale-[1.02]"
          >
            <AppleIcon className="h-3.5 w-3.5" />
            Download
          </a>
        </div>
      </nav>
    </header>
  );
}

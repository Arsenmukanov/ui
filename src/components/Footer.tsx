import Image from "next/image";
import { FOOTER_COLUMNS } from "@/lib/content";
import { RaycastLogo } from "@/components/icons";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] px-4 pb-16 pt-20">
      <div className="pointer-events-none absolute -top-40 right-0 -z-10 opacity-50">
        <Image src="/images/isolatedCube.png" alt="" width={560} height={560} />
      </div>

      <div className="mx-auto max-w-[1100px]">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="mb-4 text-[13px] font-semibold text-white">
                {col.heading}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="inline-flex items-center gap-0.5 text-[13px] text-ray-text-dim transition-colors hover:text-white"
                    >
                      {link.label}
                      {link.external && (
                        <span className="text-[10px] text-ray-text-dimmer">↗</span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="my-12 h-px w-full bg-white/[0.06]" />

        <div className="grid items-start gap-8 md:grid-cols-2">
          <div className="max-w-xs">
            <p className="text-[13px] font-semibold text-white">
              Subscribe to our newsletter.
            </p>
            <p className="mt-1 text-[13px] text-ray-text-dim">
              Get product updates and news in your inbox. No spam.
            </p>
          </div>
          <div className="md:justify-self-end">
            <form className="flex gap-2">
              <input
                type="email"
                placeholder="matz@ruby-lang.jp"
                className="h-10 w-[260px] rounded-lg border border-white/10 bg-white/[0.04] px-3 text-[13px] text-white placeholder:text-ray-text-dimmer focus:border-white/30 focus:outline-none"
              />
              <button
                type="button"
                className="h-10 rounded-lg bg-white px-4 text-[13px] font-semibold text-black"
              >
                Subscribe
              </button>
            </form>
            <p className="mt-3 max-w-[420px] text-[11px] leading-relaxed text-ray-text-dimmer">
              By submitting your email address, you agree to receive Raycast&apos;s
              monthly newsletter. For more information, please read our privacy
              policy. You can always withdraw your consent.
            </p>
          </div>
        </div>

        <div className="mt-14 flex items-center gap-2">
          <RaycastLogo className="h-5 w-5" />
          <span className="text-[13px] text-ray-text-dimmer">
            © {new Date().getFullYear()} Raycast Technologies Ltd.
          </span>
        </div>
      </div>
    </footer>
  );
}

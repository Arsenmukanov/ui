import Image from "next/image";
import { YOUTUBE_VIDEOS } from "@/lib/content";
import {
  ArrowRightIcon,
  PlayIcon,
  SlackIcon,
  XTwitterIcon,
  YoutubeIcon,
} from "@/components/icons";

const SOCIALS = [
  {
    icon: <SlackIcon className="h-6 w-6" />,
    name: "Slack",
    meta: "37k members",
    body: "Get the inside track on new features and learn how other people use Raycast.",
    cta: "Join",
  },
  {
    icon: <XTwitterIcon className="h-5 w-5 text-white" />,
    name: "X/Twitter",
    meta: "90k followers",
    body: "Keep up to date with the latest releases, features and improvements.",
    cta: "Follow",
  },
];

export function Community() {
  return (
    <section className="relative overflow-hidden px-4 py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/3 -z-10 -translate-x-1/2">
        <Image
          src="/images/community-background.png"
          alt=""
          width={828}
          height={665}
          className="opacity-60"
        />
      </div>

      <div className="mx-auto max-w-[1100px]">
        <h2 className="ray-section-title">Stay in the loop.</h2>
        <p className="ray-section-subtitle">
          Join the community and learn how other people get the most out of
          Raycast.
        </p>

        <div className="mx-auto mt-14 grid max-w-[760px] gap-5 sm:grid-cols-2">
          {SOCIALS.map((s) => (
            <div
              key={s.name}
              className="rounded-2xl border border-white/10 bg-[#0c0e12]/70 p-6 backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {s.icon}
                  <span className="text-base font-semibold text-white">
                    {s.name}
                  </span>
                </div>
                <span className="text-[13px] text-ray-text-dim">{s.meta}</span>
              </div>
              <p className="mt-4 text-[13px] leading-relaxed text-ray-text-dim">
                {s.body}
              </p>
              <a
                href="#"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-white"
              >
                {s.cta}
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>

        <div className="ray-no-scrollbar mt-16 flex gap-4 overflow-x-auto pb-2">
          {YOUTUBE_VIDEOS.map((v) => (
            <a
              key={v.id}
              href={`https://www.youtube.com/watch?v=${v.id}`}
              target="_blank"
              rel="noreferrer"
              className="group w-[230px] shrink-0"
            >
              <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10">
                <Image
                  src={v.thumbnail}
                  alt={v.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="230px"
                />
                <span className="absolute inset-0 grid place-items-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
                  <PlayIcon className="h-9 w-9 text-white" />
                </span>
              </div>
              <p className="mt-2.5 text-[13px] font-medium leading-snug text-ray-text-dim transition-colors group-hover:text-white">
                {v.title}
              </p>
            </a>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-4">
          <p className="max-w-sm text-center text-[13px] text-ray-text-dim">
            Check out our YouTube channel to learn about features you didn&apos;t
            even know existed.
          </p>
          <a
            href="#"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white"
          >
            <YoutubeIcon className="h-5 w-5" />
            YouTube
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

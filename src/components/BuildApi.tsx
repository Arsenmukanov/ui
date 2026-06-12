import { ArrowRightIcon } from "@/components/icons";

const STEPS = [
  {
    title: "React to macOS",
    body: "Build rich, native extensions with the technologies you already know - React, TypeScript and Node.",
  },
  {
    title: "Built-in UI",
    body: "Our UI component library allows you to concentrate on the logic while we push the pixels.",
  },
  {
    title: "Batteries included",
    body: "A strongly typed API, hot-reloading and modern tooling that make it a blast to work with.",
  },
  {
    title: "Publish to the Store",
    body: "Submit your extension to the Raycast Store and share it with thousands of users.",
  },
];

function IsoBlock() {
  return (
    <div className="relative grid h-[180px] place-items-center">
      <div
        className="h-24 w-36 rounded-lg border border-[#3b6bd6]/40"
        style={{
          transform: "rotateX(58deg) rotateZ(-42deg)",
          background:
            "linear-gradient(135deg, rgba(58,110,230,0.45), rgba(20,40,90,0.25))",
          boxShadow: "0 30px 60px -20px rgba(40,90,220,0.5)",
        }}
      />
    </div>
  );
}

export function BuildApi() {
  return (
    <section className="px-4 py-24">
      <div className="mx-auto max-w-[1000px]">
        <div className="grid items-center gap-10 border-b border-white/[0.06] pb-20 md:grid-cols-2">
          <div className="max-w-xs">
            <h2 className="text-[40px] font-semibold leading-[1.05] tracking-tight text-white">
              Build the perfect tools.
            </h2>
            <p className="mt-5 text-[13px] leading-relaxed text-ray-text-dim">
              Our extension API is designed to allow anyone with web development
              skills to release the power of Raycast.
            </p>
            <a
              href="#"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white"
            >
              Read the docs
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </a>
          </div>
          <IsoBlock />
        </div>

        <div className="grid divide-y divide-white/[0.06] md:grid-cols-2 md:divide-y-0">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className={`grid items-center gap-8 py-16 md:grid-cols-2 ${
                i % 2 === 1 ? "md:[direction:rtl]" : ""
              }`}
            >
              <div className="md:[direction:ltr]">
                <IsoBlock />
              </div>
              <div className="max-w-xs md:[direction:ltr]">
                <h3 className="text-lg font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ray-text-dim">
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-center pt-4">
          <a
            href="#"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white"
          >
            Get started
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

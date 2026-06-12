import type { ReactNode } from "react";

export default function BirgeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f4f1ec] text-stone-900 antialiased transition-colors duration-300 dark:bg-[#0B0B0C] dark:text-white">
      {children}
    </div>
  );
}

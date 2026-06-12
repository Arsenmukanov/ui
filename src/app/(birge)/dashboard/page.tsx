"use client";

import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users, PackageCheck, TrendingUp, ShieldCheck, Sparkles, Send, Flame, MapPin,
  Brain, Star, Shirt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DealBanner } from "@/components/birge/DealBanner";
import { ThemeToggle } from "@/components/birge/ThemeToggle";
import {
  SEED,
  ALL_FILTERS,
  SHOP_STYLE,
  type Product,
  type SourceShop,
  type FilterTab,
} from "@/lib/birge-products";
import { getCartIds, setCartStorage } from "@/lib/cart-storage";

type ProductCategory =
  | "Электроника" | "Красота" | "Одежда" | "Гейминг"
  | "Обувь" | "Аксессуары" | "ТВ и аудио" | "Бытовая техника";
type AppView = "catalog" | "mypools" | "chat";
interface Joiner { initials: string; bg: string; }

// ─── Live Activity feed ───────────────────────────────────────────────────────
type ActivityKind = "join" | "reserve" | "milestone" | "verified" | "note";

interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  text: string;
  district?: string;
  timestamp: Date;
  isMe?: boolean;
}

function minsAgo(n: number) { return new Date(Date.now() - n * 60000); }

const DISTRICTS = ["Бостандыкский", "Медеуский", "Алмалинский", "Ауэзовский", "Наурызбайский"];

/** Deterministic per-pool seed — crisp trading-room events, no chat spam. */
function seedActivity(product: Product): ActivityEvent[] {
  const h = [...product.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const d = (i: number) => DISTRICTS[(h + i) % DISTRICTS.length];
  const events: ActivityEvent[] = [
    { id: `${product.id}_a1`, kind: "verified", timestamp: minsAgo(170 + (h % 40)),
      text: "IntentGrid проверил поставщика и зафиксировал оптовую цену" },
    { id: `${product.id}_a2`, kind: "join", district: d(1), timestamp: minsAgo(96 + (h % 30)),
      text: "Участник вступил в пул" },
    { id: `${product.id}_a3`, kind: "reserve", district: d(2), timestamp: minsAgo(64 + (h % 20)),
      text: `Зарезервировано ${1 + (h % 3)} шт.` },
    { id: `${product.id}_a4`, kind: "join", district: d(3), timestamp: minsAgo(31 + (h % 15)),
      text: "Участник вступил в пул" },
  ];
  const pct = product.poolCurrent / product.poolTarget;
  if (pct >= 0.8) {
    events.push({
      id: `${product.id}_a5`, kind: "milestone", timestamp: minsAgo(8 + (h % 6)),
      text: `Пул достиг ${Math.round(pct * 100)}% — финальная стадия сбора`,
    });
  }
  return events;
}

const ACTIVITY_META: Record<ActivityKind, {
  icon: React.ComponentType<{ className?: string }>; tint: string; bg: string;
}> = {
  join:      { icon: Users,       tint: "text-[#56C2FF]",  bg: "bg-[#56C2FF]/[0.10]" },
  reserve:   { icon: PackageCheck,tint: "text-[#FF6363]",  bg: "bg-[#FF6363]/[0.10]" },
  milestone: { icon: TrendingUp,  tint: "text-emerald-400", bg: "bg-emerald-400/[0.10]" },
  verified:  { icon: ShieldCheck, tint: "text-[#d4a373]",  bg: "bg-[#d4a373]/[0.12]" },
  note:      { icon: Sparkles,    tint: "text-[#a78bfa]",  bg: "bg-[#a78bfa]/[0.10]" },
};

// ─── llama: interest → product-category mapping ───────────────────────────────
type InterestId =
  | "tech" | "sport" | "fashion" | "beauty" | "travel" | "food"
  | "kids" | "business" | "auto" | "gaming" | "music" | "art"
  | "photo" | "home" | "fitness" | "cinema" | "books" | "pets";

const INTEREST_LABEL: Record<InterestId, string> = {
  tech: "Технологии", sport: "Спорт", fashion: "Мода", beauty: "Красота",
  travel: "Путешествия", food: "Кулинария", kids: "Дети", business: "Бизнес",
  auto: "Авто", gaming: "Игры", music: "Музыка", art: "Искусство",
  photo: "Фото/Видео", home: "Дом и уют", fitness: "Фитнес", cinema: "Кино",
  books: "Книги", pets: "Питомцы",
};

/** Maps onboarding interest IDs → catalog ProductCategory values.
 *  Each category listed gives +2 relevance points to matching products. */
const INTEREST_TO_CATEGORIES: Partial<Record<InterestId, ProductCategory[]>> = {
  tech:     ["Электроника", "ТВ и аудио"],
  sport:    ["Бытовая техника"],
  fashion:  ["Одежда", "Аксессуары"],
  beauty:   ["Красота"],
  travel:   ["Аксессуары", "Одежда"],
  food:     ["Бытовая техника"],
  kids:     ["Одежда", "Аксессуары"],
  business: ["Электроника"],
  auto:     ["Аксессуары"],
  gaming:   ["Гейминг"],
  music:    ["ТВ и аудио"],
  art:      ["Аксессуары"],
  photo:    ["Электроника"],
  home:     ["Бытовая техника"],
  fitness:  ["Бытовая техника", "Аксессуары"],
  cinema:   ["ТВ и аудио"],
  books:    [],
  pets:     ["Аксессуары"],
};

export interface ScoredProduct { product: Product; score: number; }

/**
 * Llama scoring engine.
 * Each matching interest → category pair awards +2 points.
 * Falls back to top-N trending pools when no interests are set.
 */
function llamaScore(products: Product[], interests: string[]): ScoredProduct[] {
  const active = products.filter(p => !p.formed);

  if (interests.length === 0) {
    // Default: 4 most-filled pools (trending signal)
    return active
      .slice()
      .sort((a, b) => (b.poolCurrent / b.poolTarget) - (a.poolCurrent / a.poolTarget))
      .slice(0, 4)
      .map(p => ({ product: p, score: 0 }));
  }

  const scored = active.map(p => {
    let score = 0;
    for (const id of interests) {
      const cats = INTEREST_TO_CATEGORIES[id as InterestId] ?? [];
      if (cats.includes(p.category)) score += 2;
    }
    return { product: p, score };
  });

  // Products with score > 0, sorted: score↓, then fill-rate↓, then discount↓
  const matched = scored
    .filter(s => s.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      (b.product.poolCurrent / b.product.poolTarget) - (a.product.poolCurrent / a.product.poolTarget) ||
      b.product.discount - a.product.discount,
    )
    .slice(0, 8);

  // If no overlap at all, fall back to trending
  if (matched.length === 0) {
    return active
      .slice()
      .sort((a, b) => (b.poolCurrent / b.poolTarget) - (a.poolCurrent / a.poolTarget))
      .slice(0, 4)
      .map(p => ({ product: p, score: 0 }));
  }

  return matched;
}

// ─── llama skeleton loader ─────────────────────────────────────────────────────
function LlamaSkeletonBlock() {
  return (
    <div className="mb-5 overflow-hidden rounded-3xl border border-[#a78bfa]/[0.15] bg-white/55 backdrop-blur-xl transition-colors duration-300 dark:border-[#a78bfa]/[0.10] dark:bg-[#0F0F11]">
      <div className="px-5 pb-5 pt-5">
        {/* fake header */}
        <div className="mb-4 flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-2xl bg-[#a78bfa]/[0.18]" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-52 animate-pulse rounded-full bg-black/[0.07] dark:bg-white/[0.07]" />
            <div className="h-2.5 w-36 animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]" />
          </div>
          <div className="ml-auto flex gap-1.5">
            {[48, 38, 42].map((w, i) => (
              <div key={i} className="h-5 animate-pulse rounded-full bg-[#a78bfa]/[0.10]"
                style={{ width: w, animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        </div>
        {/* fake cards */}
        <div className="flex gap-3">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="flex w-[160px] shrink-0 flex-col overflow-hidden rounded-2xl border border-black/[0.05] dark:border-white/[0.06]"
              style={{ animationDelay: `${i * 80}ms` }}>
              <div className="h-[100px] animate-pulse bg-gradient-to-br from-black/[0.05] via-[#a78bfa]/[0.06] to-black/[0.04] dark:from-white/[0.04] dark:via-[#a78bfa]/[0.06] dark:to-white/[0.03]"
                style={{ animationDelay: `${i * 80}ms` }} />
              <div className="space-y-2 p-2.5">
                <div className="h-2.5 w-full animate-pulse rounded-full bg-black/[0.05] dark:bg-white/[0.05]" />
                <div className="h-2 w-3/4 animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]" />
                <div className="h-1 w-full rounded-full bg-black/[0.05] dark:bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── llama recommendations block ──────────────────────────────────────────────
function LlamaRecsBlock({
  scored, interests, isDefault, aiPowered, onCardClick,
}: {
  scored: ScoredProduct[];
  interests: string[];
  isDefault: boolean;
  aiPowered: boolean;
  onCardClick: (id: string) => void;
}) {
  const interestLabels = interests
    .map(id => INTEREST_LABEL[id as InterestId])
    .filter(Boolean) as string[];

  if (scored.length === 0) return null;

  return (
    <div className="relative mb-5 overflow-hidden rounded-3xl border backdrop-blur-xl transition-colors duration-300 border-[#a78bfa]/[0.18] bg-white/55 shadow-[0_0_60px_rgba(167,139,250,0.07),0_8px_30px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-[#a78bfa]/[0.12] dark:bg-[#0F0F11] dark:shadow-[0_0_80px_rgba(167,139,250,0.06),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* ambient glow */}
      <div className="pointer-events-none absolute -top-16 left-1/3 h-32 w-1/2 rounded-full bg-[#a78bfa]/[0.10] blur-3xl dark:bg-[#a78bfa]/[0.07]" />

      <div className="relative px-5 pb-4 pt-5">
        {/* header */}
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#a78bfa] to-[#7c3aed] shadow-[0_4px_16px_rgba(124,58,237,0.35)]">
              <Brain style={{ width: 17, height: 17, color: "white" }} />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-[13.5px] font-bold leading-tight tracking-tight text-stone-900 dark:text-white">
                  Персональные рекомендации Llama AI
                </h2>
                <span className="rounded-full border border-[#a78bfa]/25 bg-[#a78bfa]/[0.08] px-1.5 py-px font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#a78bfa]">
                  {isDefault ? "trending" : "для вас"}
                </span>
                {aiPowered && (
                  <span className="flex items-center gap-0.5 rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-1.5 py-px font-mono text-[8px] font-bold uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    AI live
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] text-stone-400 dark:text-white/30">
                {isDefault
                  ? "Самые активные пулы прямо сейчас"
                  : aiPowered
                  ? `Llama AI проанализировала каталог и выбрала ${scored.length} пул${scored.length === 1 ? "" : "а"} для вас`
                  : `Подобрано по вашим интересам · ${scored.length} пул${scored.length === 1 ? "" : "а"}`}
              </p>
            </div>
          </div>

          {/* interest tags */}
          {!isDefault && interestLabels.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {interestLabels.slice(0, 4).map(label => (
                <span key={label}
                  className="flex items-center gap-1 rounded-full border border-[#a78bfa]/20 bg-[#a78bfa]/[0.08] px-2 py-0.5 text-[9px] font-medium text-[#a78bfa]">
                  <Sparkles style={{ width: 9, height: 9 }} />
                  {label}
                </span>
              ))}
              {interestLabels.length > 4 && (
                <span className="rounded-full border border-[#a78bfa]/15 bg-[#a78bfa]/[0.05] px-2 py-0.5 text-[9px] text-[#a78bfa]/65">
                  +{interestLabels.length - 4}
                </span>
              )}
            </div>
          )}
        </div>

        {/* product strip */}
        <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {scored.map(({ product: p, score }, i) => {
            const pct = Math.round((p.poolCurrent / p.poolTarget) * 100);
            return (
              <button key={p.id} onClick={() => onCardClick(p.id)}
                className="group relative flex w-[156px] shrink-0 flex-col overflow-hidden rounded-2xl border text-left transition-all duration-300 active:scale-[0.97] hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(0,0,0,0.10)] dark:hover:shadow-[0_16px_48px_rgba(0,0,0,0.4)] border-black/[0.06] bg-white/80 dark:border-white/[0.07] dark:bg-white/[0.04]"
                style={{ animation: `row-in .32s ease ${i * 55}ms both` }}
              >
                {/* image */}
                <div className="relative h-[96px] overflow-hidden">
                  <SmartImage src={p.image} alt={p.title} seed={p.id}
                    imgClassName="transition-transform duration-500 group-hover:scale-[1.06]" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FF6363] backdrop-blur-md ring-1 ring-[#FF6363]/15">
                    −{p.discount}%
                  </span>
                  {/* score badge */}
                  {score > 0 ? (
                    <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-[#a78bfa]/90 px-1.5 py-0.5 backdrop-blur-md">
                      <Star style={{ width: 8, height: 8, fill: "white", color: "white" }} />
                      <span className="font-mono text-[8px] font-bold text-white">{score}</span>
                    </span>
                  ) : (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF6363]/85 backdrop-blur-md">
                      <Flame style={{ width: 9, height: 9, color: "white" }} />
                    </span>
                  )}
                </div>

                {/* body */}
                <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                  <p className="line-clamp-2 text-[10.5px] font-semibold leading-snug text-stone-800 dark:text-white/85">
                    {p.title}
                  </p>
                  <p className="text-[13px] font-bold leading-none text-[#FF6363]">
                    {fmt(p.birgePrice)}
                  </p>
                  {/* progress */}
                  <div className="mt-auto space-y-1">
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.07]">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background: score > 0 ? "#a78bfa" : "#FF6363",
                        }} />
                    </div>
                    <p className="text-[9px] text-stone-400 dark:text-white/28">
                      {p.poolCurrent}/{p.poolTarget} уч.
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* footer attribution */}
        <p className="mt-3 flex items-center gap-1.5 text-[9.5px] text-stone-300 dark:text-white/18">
          <Brain style={{ width: 10, height: 10 }} />
          {aiPowered
            ? "Сгенерировано Llama AI · обновляется при каждом входе"
                  : "Рекомендовано Llama AI на основе вашего профиля · IntentGrid"}
        </p>
      </div>
    </div>
  );
}

// ─── smart image: skeleton loader + graceful fallback ─────────────────────────
const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80&auto=format&fit=crop", // minimal watch
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80&auto=format&fit=crop", // headphones
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80&auto=format&fit=crop", // boutique
  "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80&auto=format&fit=crop", // laptop
  "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&q=80&auto=format&fit=crop", // sneaker
];

function pickFallback(seed: string): string {
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  return FALLBACK_IMAGES[h % FALLBACK_IMAGES.length];
}

function SmartImage({ src, alt, seed, imgClassName }: {
  src: string; alt: string; seed: string; imgClassName?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* skeleton shimmer */}
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-black/[0.04] via-black/[0.07] to-black/[0.04] dark:from-white/[0.04] dark:via-white/[0.08] dark:to-white/[0.04]" />
      )}
      <img
        src={failed ? pickFallback(seed) : src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => { setFailed(true); setLoaded(false); }}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-500",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName,
        )}
      />
    </div>
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number) { return n.toLocaleString("ru-KZ") + " ₸"; }

function relTime(d: Date) {
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин`;
  return `${Math.floor(m / 60)} ч`;
}

function ShopBadge({ shop, size = "sm" }: { shop: SourceShop; size?: "xs"|"sm" }) {
  const s = SHOP_STYLE[shop];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border font-mono font-medium",
      s.border, s.bg, s.text,
      size === "xs" ? "px-1.5 py-0 text-[9px]" : "px-2 py-0.5 text-[10px]")}>
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: s.dot }} />
      via {shop}
    </span>
  );
}

function PoolBar({ current, target, formed }: { current: number; target: number; formed: boolean }) {
  const pct = Math.min((current / target) * 100, 100);
  return (
    <div className="h-[3px] w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.07]">
      <div className={cn("h-full rounded-full transition-all duration-700",
        formed ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]"
               : pct >= 80 ? "bg-[#FF6363] shadow-[0_0_5px_rgba(255,99,99,0.5)]"
               : "bg-[#FF6363]/65")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function JoinAvatars({ joiners, max = 5 }: { joiners: Joiner[]; max?: number }) {
  return (
    <div className="flex">
      {joiners.slice(0, max).map((j, i) => (
        <span key={i}
          className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#f4f1ec] text-[7.5px] font-bold text-white dark:border-[#0B0B0C]"
          style={{ background: j.bg, marginLeft: i === 0 ? 0 : -6 }}>
          {j.initials}
        </span>
      ))}
    </div>
  );
}

// ─── sidebar group row ────────────────────────────────────────────────────────
function SidebarGroupRow({ product, active, hasUnread, onClick }: {
  product: Product; active: boolean; hasUnread: boolean; onClick: () => void;
}) {
  const pct = Math.round((product.poolCurrent / product.poolTarget) * 100);
  const dotColor = product.formed ? "#34d399" : pct >= 80 ? "#FF6363" : "#56C2FF";

  return (
    <button onClick={onClick}
      className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors text-left",
        active
          ? "bg-black/[0.06] dark:bg-white/[0.07]"
          : "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]")}>
      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-stone-100 dark:bg-[#15151a]">
        <SmartImage src={product.image} alt="" seed={product.id} />
        {hasUnread && (
          <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-[#FF6363] border border-[#f4f1ec] dark:border-[#0F0F11]" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate text-[11.5px] font-medium leading-tight text-stone-800 dark:text-white/80">{product.title}</p>
        <div className="flex items-center gap-1 mt-0.5">
          <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: dotColor }} />
          <span className="text-[10px] truncate text-stone-400 dark:text-white/35">
            {product.formed ? "Сделка сформирована" : `${product.poolCurrent}/${product.poolTarget} уч.`}
          </span>
        </div>
      </div>
    </button>
  );
}

// ─── sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ products, cart, view, activeChatId, unread, mobileOpen,
  onNavClick, onChatSelect, onMobileClose, onWantClick, onTryOnClick }: {
  products: Product[]; cart: string[]; view: AppView;
  activeChatId: string | null; unread: Set<string>; mobileOpen: boolean;
  onNavClick: (v: AppView) => void; onChatSelect: (id: string) => void;
  onMobileClose: () => void; onWantClick: () => void; onTryOnClick: () => void;
}) {
  const cartProducts = products.filter(p => cart.includes(p.id));

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/55 backdrop-blur-sm lg:hidden" onClick={onMobileClose} />
      )}
      <aside className={cn(
        "fixed lg:relative z-40 lg:z-auto inset-y-0 left-0 flex w-[220px] shrink-0 flex-col border-r transition-colors duration-300",
        "bg-white/[0.88] border-black/[0.05] backdrop-blur-xl dark:bg-[#0F0F11]/90 dark:border-white/[0.07] dark:backdrop-blur-xl",
        "transition-transform duration-300 ease-in-out lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* logo */}
        <div className="flex items-center gap-2.5 border-b border-black/[0.05] px-4 py-3.5 dark:border-white/[0.06]">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF6363] text-[13px] font-bold text-white">
            B
          </div>
          <span className="text-[14px] font-bold tracking-tight text-stone-900 dark:text-white">IntentGrid</span>
          <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-[#FF6363]" />
        </div>

        {/* nav */}
        <div className="space-y-0.5 border-b border-black/[0.05] p-2 dark:border-white/[0.06]">
          <SidebarNavBtn
            active={view === "catalog"}
            onClick={() => onNavClick("catalog")}
            icon={<span>🛍</span>}
          >
            Витрина
          </SidebarNavBtn>
          <SidebarNavBtn
            active={false}
            onClick={onWantClick}
            icon={<span>✨</span>}
            accent
          >
            Хочу+
          </SidebarNavBtn>
          <SidebarNavBtn
            active={view === "mypools"}
            onClick={() => onNavClick("mypools")}
            icon={<span>📦</span>}
            badge={cart.length > 0 ? String(cart.length) : undefined}
          >
            Мои пулы
          </SidebarNavBtn>
          <SidebarNavBtn
            active={false}
            onClick={onTryOnClick}
            icon={<Shirt className="h-3.5 w-3.5" />}
          >
            Виртуальная примерка
          </SidebarNavBtn>
        </div>

        {/* groups */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="px-3 py-2.5">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-widest text-stone-400 dark:text-white/25">
              Мои группы
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
            </p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-0.5 px-2 pb-4 [scrollbar-width:none]">
            {cartProducts.length === 0 ? (
              <p className="px-2 text-[11px] leading-relaxed text-stone-400 dark:text-white/20">
                Вступите в пул, чтобы<br />войти в групповой чат
              </p>
            ) : (
              cartProducts.map(p => (
                <SidebarGroupRow
                  key={p.id} product={p}
                  active={activeChatId === p.id && view === "chat"}
                  hasUnread={unread.has(p.id)}
                  onClick={() => onChatSelect(p.id)}
                />
              ))
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarNavBtn({ children, active, onClick, icon, badge, accent }: {
  children: React.ReactNode; active: boolean; onClick: () => void;
  icon?: React.ReactNode; badge?: string; accent?: boolean;
}) {
  return (
    <button onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors",
        active
          ? "bg-black/[0.06] text-stone-900 dark:bg-white/[0.08] dark:text-white"
          : accent
          ? "text-[#FF6363] hover:bg-[#FF6363]/[0.07]"
          : "text-stone-500 hover:bg-black/[0.04] hover:text-stone-800 dark:text-white/45 dark:hover:bg-white/[0.04] dark:hover:text-white/70"
      )}>
      {icon}
      <span className="flex-1 text-left">{children}</span>
      {badge && (
        <span className="rounded-full bg-[#FF6363] px-1.5 font-mono text-[10px] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

// ─── product card ─────────────────────────────────────────────────────────────
function ProductCard({ product, inCart, onClick }: {
  product: Product; inCart: boolean; onClick: () => void;
}) {
  const remaining = product.poolTarget - product.poolCurrent;
  const pct = Math.round((product.poolCurrent / product.poolTarget) * 100);

  return (
    <div onClick={onClick}
      className={cn(
        "group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl border backdrop-blur-md transition-all duration-300",
        product.formed
          ? "border-emerald-500/25 bg-white/70 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:border-emerald-500/20 dark:bg-white/[0.03] dark:shadow-[0_0_40px_rgba(52,211,153,0.08),inset_0_1px_0_rgba(255,255,255,0.06)]"
          : "border-black/[0.05] bg-white/70 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:border-black/[0.10] hover:bg-white/[0.88] hover:shadow-[0_16px_50px_rgba(0,0,0,0.09)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none dark:hover:border-white/[0.18] dark:hover:bg-white/[0.05] dark:hover:shadow-[0_24px_64px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.07),0_0_32px_rgba(255,99,99,0.04)]"
      )}>

      {/* discount + status badges */}
      <div className="absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1">
        <span className="rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF6363] backdrop-blur-xl ring-1 ring-[#FF6363]/20">
          −{product.discount}%
        </span>
        {product.formed && (
          <span className="rounded-lg border border-emerald-400/30 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400 backdrop-blur-xl">
            ✓ ГОТОВО
          </span>
        )}
        {!product.formed && pct >= 90 && (
          <span className="animate-pulse rounded-lg border border-[#FF6363]/35 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF6363] backdrop-blur-xl">
            ⚡ ПОСЛЕДНЕЕ
          </span>
        )}
        {inCart && !product.formed && (
          <span className="rounded-lg border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white/50 backdrop-blur-xl">
            в пуле
          </span>
        )}
      </div>

      {/* image */}
      <Link href={`/products/${product.id}`}
        className="relative block h-[160px] overflow-hidden rounded-t-3xl"
        onClick={e => e.stopPropagation()}>
        <SmartImage
          src={product.image}
          alt={product.title}
          seed={product.id}
          imgClassName="transition-transform duration-700 group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
        <div className="absolute bottom-2.5 right-2.5">
          <ShopBadge shop={product.sourceShop} />
        </div>
      </Link>

      {/* body */}
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <Link
            href={`/products/${product.id}`}
            className="block text-[12.5px] font-semibold leading-snug transition-colors hover:text-[#FF6363] text-stone-900 dark:text-white/90"
            onClick={e => e.stopPropagation()}>
            {product.title}
          </Link>
          <p className="mt-0.5 truncate text-[10.5px] text-stone-400 dark:text-white/30">{product.subtitle}</p>
        </div>

        {/* prices */}
        <div className="flex items-end justify-between">
          <div>
            {!product.formed && (
              <p className="text-[10px] line-through text-stone-300 dark:text-white/22">{fmt(product.retailPrice)}</p>
            )}
            <p className={cn("text-[17px] font-bold leading-none tracking-tight",
              product.formed ? "text-emerald-400" : "text-[#FF6363]")}>
              {fmt(product.birgePrice)}
            </p>
          </div>
          <span className="font-mono text-[10px] font-bold text-stone-400 dark:text-white/30">
            {product.poolCurrent}<span className="text-stone-300 dark:text-white/18">/{product.poolTarget}</span>
          </span>
        </div>

        {/* pool progress */}
        <div className="mt-auto space-y-2">
          <div className="flex items-center gap-2">
            <JoinAvatars joiners={product.joiners} />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.06]">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                product.formed
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                  : pct >= 80
                  ? "bg-[#FF6363] shadow-[0_0_6px_rgba(255,99,99,0.6)]"
                  : "bg-gradient-to-r from-[#FF6363]/60 to-[#FF6363]"
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className={cn("text-[10px]",
            product.formed ? "text-emerald-400/80"
              : remaining === 1 ? "font-semibold text-[#FF6363]"
              : "text-stone-400 dark:text-white/28")}>
            {product.formed
              ? "Групповая закупка запущена"
              : remaining === 1
              ? "⚡ Вы замкнёте сделку!"
              : `ещё ${remaining} до оптовой цены`}
          </p>
        </div>

        {/* CTA button */}
        <button
          className={cn(
            "mt-0.5 h-8 w-full rounded-xl text-[11.5px] font-semibold transition-all duration-200",
            product.formed
              ? "cursor-default border border-emerald-400/20 bg-emerald-500/[0.08] text-emerald-400"
              : inCart
              ? "cursor-default border border-black/[0.06] bg-black/[0.03] text-stone-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/30"
              : "bg-[#FF6363] text-white hover:bg-[#ff4040] hover:shadow-[0_4px_20px_rgba(255,64,64,0.4)] active:scale-[0.97]"
          )}>
          {product.formed ? "Заказ оформлен ✓" : inCart ? "Уже в пуле" : "Вступить в пул"}
        </button>
      </div>
    </div>
  );
}

// ─── product modal ────────────────────────────────────────────────────────────
function ProductModal({ product, inCart, onClose, onJoin }: {
  product: Product; inCart: boolean; onClose: () => void; onJoin: (id: string) => void;
}) {
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(inCart);
  const remaining = product.poolTarget - product.poolCurrent;

  const handleConfirm = async () => {
    setJoining(true);
    await new Promise<void>(r => setTimeout(r, 900));
    onJoin(product.id);
    setJoining(false);
    setJoined(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-[660px] overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_24px_80px_rgba(0,0,0,0.18)] dark:border-white/10 dark:bg-[#0F0F11] dark:shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        style={{ animation: "modal-in 0.28s cubic-bezier(0.34,1.56,0.64,1) both" }}>
        <button onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-7 w-7 items-center justify-center rounded-full transition-colors bg-black/[0.05] text-stone-400 hover:bg-black/[0.09] hover:text-stone-700 dark:bg-white/[0.07] dark:text-white/40 dark:hover:bg-white/[0.12] dark:hover:text-white/70">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div className="flex flex-col sm:flex-row">
          <div className="relative h-[220px] overflow-hidden bg-stone-50 sm:h-auto sm:w-[40%] dark:bg-[#15151a]">
            <SmartImage src={product.image} alt={product.title} seed={product.id} />
            <div className="absolute bottom-3 left-3"><ShopBadge shop={product.sourceShop} /></div>
          </div>
          <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
            <div>
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <p className="text-[15px] font-bold leading-snug text-stone-900 dark:text-white">{product.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-stone-400 dark:text-white/40">{product.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-md bg-[#FF6363]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FF6363]">
                  −{product.discount}%
                </span>
              </div>
            </div>
            <div>
              <p className="text-[11px] line-through text-stone-300 dark:text-white/25">{fmt(product.retailPrice)}</p>
              <p className={cn("text-[24px] font-bold leading-none", product.formed ? "text-emerald-400" : "text-[#FF6363]")}>
                {fmt(product.birgePrice)}
              </p>
              <p className="mt-1 text-[10.5px] text-stone-400 dark:text-white/28">
                {product.formed ? "оптовая цена активирована" : "цена при полном сборе пула"}
              </p>
            </div>
            <div className="space-y-3 rounded-xl border border-black/[0.05] bg-stone-50 p-4 dark:border-white/[0.07] dark:bg-white/[0.025]">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-stone-500 dark:text-white/40">Участников собрано</span>
                <span className="font-mono font-bold text-stone-900 dark:text-white">
                  {product.poolCurrent}<span className="text-stone-300 dark:text-white/30">/{product.poolTarget}</span>
                </span>
              </div>
              <PoolBar current={product.poolCurrent} target={product.poolTarget} formed={product.formed} />
              <div className="flex items-center justify-between">
                <JoinAvatars joiners={product.joiners} max={9} />
                <span className="text-[11px] text-stone-400 dark:text-white/30">
                  {product.formed ? "пул закрыт" : `ещё ${remaining} ${remaining === 1 ? "место" : "мест"}`}
                </span>
              </div>
            </div>
            {product.formed ? (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-4 text-center">
                <p className="text-[13px] font-bold text-emerald-400">ОПТОВАЯ ЦЕНА АКТИВИРОВАНА</p>
                <p className="mt-1 text-[11px] text-stone-400 dark:text-white/40">
                  Все {product.poolTarget} участников собраны. Закупка запущена.
                </p>
              </div>
            ) : joined ? (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-4 text-center">
                <p className="text-[13px] font-bold text-emerald-400">
                  {product.poolCurrent >= product.poolTarget ? "ОПТОВАЯ ЦЕНА АКТИВИРОВАНА! 🎉" : "Вы вступили в пул ✓"}
                </p>
                <p className="mt-1 text-[11px] text-stone-400 dark:text-white/40">
                  {product.poolCurrent >= product.poolTarget
                    ? "IntentGrid формирует групповой заказ."
                    : `Ещё ${product.poolTarget - product.poolCurrent} участников до оптовой цены.`}
                </p>
              </div>
            ) : (
              <button onClick={handleConfirm} disabled={joining}
                className={cn("h-11 w-full rounded-xl text-[13px] font-semibold text-white transition-all active:scale-[0.98]",
                  joining ? "cursor-not-allowed bg-[#FF6363]/60" : "bg-[#FF6363] hover:bg-[#ff4d4d] hover:shadow-[0_0_28px_rgba(255,99,99,0.4)]")}>
                {joining ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin" width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="5.5" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"/>
                      <path d="M7 1.5A5.5 5.5 0 0 1 12.5 7" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                    Проверяем eSIM ID…
                  </span>
                ) : "Подтвердить заказ через eSIM ID"}
              </button>
            )}
            <p className="text-center text-[10px] text-stone-300 dark:text-white/18">
              Отмена до момента оплаты · Защита eSIM
            </p>
          </div>
        </div>
      </div>
      <style>{`@keyframes modal-in { from{opacity:0;transform:scale(0.94) translateY(10px)} to{opacity:1;transform:scale(1) translateY(0)} }`}</style>
    </div>
  );
}

// ─── live activity row ────────────────────────────────────────────────────────
function ActivityRow({ event }: { event: ActivityEvent }) {
  const meta = ACTIVITY_META[event.kind];
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 backdrop-blur-sm transition-colors duration-300",
        event.isMe
          ? "border-[#FF6363]/20 bg-[#FF6363]/[0.05] dark:border-[#FF6363]/15 dark:bg-[#FF6363]/[0.06]"
          : "border-black/[0.04] bg-white/55 dark:border-white/[0.05] dark:bg-white/[0.025]",
      )}
      style={{ animation: "row-in .3s ease both" }}
    >
      <span className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
        event.isMe ? "bg-[#FF6363]/[0.12]" : meta.bg,
      )}>
        <Icon className={cn("h-[15px] w-[15px]", event.isMe ? "text-[#FF6363]" : meta.tint)} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium leading-snug text-stone-800 dark:text-white/85">
          {event.isMe && <span className="mr-1.5 rounded-md bg-[#FF6363]/[0.12] px-1.5 py-px font-mono text-[9px] font-bold text-[#FF6363]">ВЫ</span>}
          {event.text}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-stone-400 dark:text-white/30">
          {event.district && (
            <>
              <MapPin className="h-2.5 w-2.5" />
              <span>{event.district} р-н, Алматы</span>
              <span className="text-stone-300 dark:text-white/15">·</span>
            </>
          )}
          <span>{relTime(event.timestamp)}</span>
        </div>
      </div>

      {event.kind === "milestone" && (
        <Flame className="h-4 w-4 shrink-0 text-[#FF6363]" />
      )}
    </div>
  );
}

// ─── group view: live activity feed ───────────────────────────────────────────
function GroupView({ product, events, onSend }: {
  product: Product; events: ActivityEvent[];
  onSend: (productId: string, text: string) => void;
}) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events]);

  const handleSend = () => {
    const t = input.trim();
    if (!t) return;
    onSend(product.id, t);
    setInput("");
  };

  const pct = Math.round((product.poolCurrent / product.poolTarget) * 100);
  const remaining = product.poolTarget - product.poolCurrent;

  return (
    <div className="flex h-full flex-col">
      {/* header */}
      <div className="shrink-0 border-b border-black/[0.05] px-5 py-3.5 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 overflow-hidden rounded-xl bg-stone-100 dark:bg-[#15151a]">
            <SmartImage src={product.image} alt="" seed={product.id} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-tight tracking-tight text-stone-900 dark:text-white">{product.title}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <ShopBadge shop={product.sourceShop} size="xs" />
              <span className="text-[10.5px] text-stone-400 dark:text-white/35">
                {product.poolCurrent}/{product.poolTarget} участников
              </span>
              {product.formed && (
                <span className="text-[10px] font-semibold text-emerald-400">· Сделка сформирована</span>
              )}
            </div>
          </div>
          <div className="w-28 shrink-0">
            <PoolBar current={product.poolCurrent} target={product.poolTarget} formed={product.formed} />
            <p className="mt-1 text-right font-mono text-[9.5px] text-stone-300 dark:text-white/30">{pct}% до MOQ</p>
          </div>
        </div>
      </div>

      {/* live banner */}
      <div className="shrink-0 px-5 pt-4">
        <div className="flex items-center justify-between rounded-2xl border border-black/[0.04] bg-white/55 px-4 py-3 backdrop-blur-md dark:border-white/[0.06] dark:bg-white/[0.025]">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-[12px] font-semibold tracking-tight text-stone-800 dark:text-white/85">
              Живая активность пула
            </span>
          </div>
          <span className="font-mono text-[10px] text-stone-400 dark:text-white/30">
            {product.formed ? "пул закрыт" : `ещё ${remaining} ${remaining === 1 ? "место" : "мест"}`}
          </span>
        </div>
      </div>

      {/* feed */}
      <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4 [scrollbar-width:none]">
        {events.map(e => <ActivityRow key={e.id} event={e} />)}
        <div ref={bottomRef} />
      </div>

      {/* composer */}
      <div className="shrink-0 border-t border-black/[0.05] px-4 py-3 dark:border-white/[0.06]">
        <div className="flex items-center gap-2 rounded-2xl border border-black/[0.06] bg-white/65 px-3.5 py-2 backdrop-blur-md transition-all duration-200 focus-within:border-[#FF6363]/40 focus-within:shadow-[0_0_0_3px_rgba(255,99,99,0.07)] dark:border-white/[0.08] dark:bg-white/[0.03]">
          <input value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Оставить заметку для участников пула…"
            className="flex-1 bg-transparent text-[13px] outline-none text-stone-900 placeholder:text-stone-300 dark:text-white dark:placeholder:text-white/18" />
          <button onClick={handleSend}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF6363] text-white transition-all duration-200 hover:bg-[#ff4d4d] hover:shadow-[0_4px_16px_rgba(255,99,99,0.4)] active:scale-95">
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[9.5px] text-stone-300 dark:text-white/15">
          Заметки видны всем участникам · модерация IntentGrid
        </p>
      </div>
    </div>
  );
}

// ─── my pools view ────────────────────────────────────────────────────────────
function MyPoolsView({ products, cart, onOpenChat }: {
  products: Product[]; cart: string[]; onOpenChat: (id: string) => void;
}) {
  const cartProducts = products.filter(p => cart.includes(p.id));
  const totalBirge = cartProducts.reduce((s, p) => s + p.birgePrice, 0);
  const totalSaved = cartProducts.reduce((s, p) => s + (p.retailPrice - p.birgePrice), 0);

  if (cartProducts.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-black/[0.06] bg-black/[0.03] text-2xl dark:border-white/[0.08] dark:bg-white/[0.03]">
          📦
        </div>
        <p className="text-[14px] font-medium text-stone-500 dark:text-white/50">Вы ещё не вступили ни в один пул</p>
        <p className="text-[12px] text-stone-400 dark:text-white/25">Откройте Витрину и нажмите «Вступить в пул»</p>
      </div>
    );
  }

  return (
    <div className="px-6 py-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-bold text-stone-900 dark:text-white">Мои Пулы</h2>
          <p className="mt-0.5 text-[12px] text-stone-400 dark:text-white/35">{cartProducts.length} товаров</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-stone-400 dark:text-white/35">Ваша экономия</p>
          <p className="font-mono text-[16px] font-bold text-emerald-500 dark:text-emerald-400">−{fmt(totalSaved)}</p>
        </div>
      </div>

      <div className="space-y-3">
        {cartProducts.map(p => {
          const pct = Math.round((p.poolCurrent / p.poolTarget) * 100);
          return (
            <div key={p.id}
              className="flex items-center gap-4 rounded-2xl border border-black/[0.05] bg-white/70 p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] backdrop-blur-sm dark:border-white/[0.07] dark:bg-[#0F0F11] dark:shadow-none">
              <div className="h-[60px] w-[60px] shrink-0 overflow-hidden rounded-xl bg-stone-50 dark:bg-[#15151a]">
                <SmartImage src={p.image} alt={p.title} seed={p.id} />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start gap-2">
                  <p className="flex-1 truncate text-[13px] font-semibold text-stone-800 dark:text-white">{p.title}</p>
                  <ShopBadge shop={p.sourceShop} size="xs" />
                </div>
                <PoolBar current={p.poolCurrent} target={p.poolTarget} formed={p.formed} />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-stone-400 dark:text-white/35">
                    {p.formed ? "Сделка сформирована" : `${p.poolCurrent}/${p.poolTarget} · ${pct}%`}
                  </span>
                  <button onClick={() => onOpenChat(p.id)}
                    className="text-[#FF6363] transition-colors hover:text-[#ff4d4d]">
                    Открыть чат →
                  </button>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className={cn("font-mono text-[14px] font-bold",
                  p.formed ? "text-emerald-400" : "text-[#FF6363]")}>
                  {fmt(p.birgePrice)}
                </p>
                <p className="mt-0.5 text-[10px] line-through text-stone-300 dark:text-white/25">{fmt(p.retailPrice)}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl border border-black/[0.05] bg-black/[0.02] px-4 py-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <span className="text-[12px] text-stone-400 dark:text-white/40">Итого оптовая цена</span>
        <span className="font-mono text-[16px] font-bold text-[#FF6363]">{fmt(totalBirge)}</span>
      </div>
    </div>
  );
}

// ─── page ──────────────────────────────────────────────────────────────────────
function DashboardPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(SEED);
  const [filter, setFilter] = useState<FilterTab>("Все");
  const [userInterests, setUserInterests] = useState<string[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(true);
  const [aiRecIds, setAiRecIds] = useState<string[] | null>(null);
  const [aiRecSource, setAiRecSource] = useState<"deepseek" | "fallback" | "local">("local");
  const [view, setView] = useState<AppView>("catalog");
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [cart, setCart] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dealBanner, setDealBanner] = useState<{
    poolId: number; productName: string; groupPrice: number; discount: number;
  } | null>(null);
  // Per-pool extra events added at runtime (joins + user notes)
  const [extraEvents, setExtraEvents] = useState<Record<string, ActivityEvent[]>>({});
  const [unreadChats] = useState<Set<string>>(new Set());

  // Read interests from localStorage, then call DeepSeek via /api/recommendations.
  // Skeleton shows while the request is in flight.
  useEffect(() => {
    let cancelled = false;

    async function loadRecommendations() {
      // Step 1: safely read localStorage (client-only)
      let interests: string[] = [];
      try {
        const raw = localStorage.getItem("user_interests");
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed) && parsed.every(x => typeof x === "string")) {
            interests = parsed as string[];
          }
        }
      } catch { /* unavailable or corrupt — use empty */ }

      if (!cancelled) setUserInterests(interests);

      // Step 2: fetch AI-ranked IDs from the server route
      try {
        const res = await fetch("/api/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ interests }),
          signal: AbortSignal.timeout(14_000),
        });
        if (cancelled) return;

        if (res.ok) {
          const data = (await res.json()) as { ids: string[]; source: "deepseek" | "fallback" };
          if (!cancelled) {
            setAiRecIds(data.ids);
            setAiRecSource(data.source);
          }
        } else {
          // Server error: fall back to local scoring
          if (!cancelled) setAiRecSource("local");
        }
      } catch {
        // Network error or timeout: fall back gracefully
        if (!cancelled) setAiRecSource("local");
      } finally {
        if (!cancelled) setIsLoadingRecs(false);
      }
    }

    void loadRecommendations();
    return () => { cancelled = true; };
  }, []);

  // Restore cart from localStorage on mount + handle ?openChat param
  useEffect(() => {
    const stored = getCartIds();
    if (stored.length > 0) {
      setCart(stored);
    }
    const openChatId = searchParams.get("openChat");
    if (openChatId) {
      setActiveChatId(openChatId);
      setView("chat");
      window.history.replaceState({}, "", "/dashboard");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    if (cart.length > 0) setCartStorage(cart);
  }, [cart]);

  const selectedProduct = products.find(p => p.id === selected) ?? null;
  const activeChatProduct = products.find(p => p.id === activeChatId) ?? null;

  const visible = filter === "Все" ? products : products.filter(p => p.category === filter);

  // Llama Engine: prefer AI-ranked IDs from DeepSeek, fall back to local scoring.
  const { scoredRecs, isDefaultRecs } = useMemo((): {
    scoredRecs: ScoredProduct[]; isDefaultRecs: boolean;
  } => {
    // DeepSeek returned a ranked list → use it with positional score
    if (aiRecSource === "deepseek" && aiRecIds && aiRecIds.length > 0) {
      const idToProduct = new Map(products.map(p => [p.id, p]));
      const ranked: ScoredProduct[] = aiRecIds
        .map((id, i) => {
          const product = idToProduct.get(id);
          if (!product) return null;
          // Score decreases with position: first item gets highest score
          return { product, score: (aiRecIds.length - i) * 2 };
        })
        .filter((s): s is ScoredProduct => s !== null);
      return { scoredRecs: ranked, isDefaultRecs: userInterests.length === 0 };
    }

    // Fallback: client-side Llama scoring
    const scored = llamaScore(products, userInterests);
    const isDefault = userInterests.length === 0 || scored.every(s => s.score === 0);
    return { scoredRecs: scored, isDefaultRecs: isDefault };
  }, [products, userInterests, aiRecIds, aiRecSource]);

  const handleJoin = useCallback((productId: string) => {
    let formed = false;
    let formedProduct: Product | null = null;

    setProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      const next = Math.min(p.poolCurrent + 1, p.poolTarget);
      const nowFormed = next >= p.poolTarget;
      if (nowFormed && !p.formed) { formed = true; formedProduct = { ...p, poolCurrent: next, formed: true }; }
      return { ...p, poolCurrent: next, formed: nowFormed, joiners: [...p.joiners, { initials: "ВЫ", bg: "#FF6363" }] };
    }));

    setCart(prev => prev.includes(productId) ? prev : [...prev, productId]);

    // Crisp activity event: "you joined the pool"
    setExtraEvents(prev => ({
      ...prev,
      [productId]: [
        ...(prev[productId] ?? []),
        { id: `me_join_${Date.now()}`, kind: "join", text: "Вы вступили в пул",
          timestamp: new Date(), isMe: true },
      ],
    }));

    if (formed && formedProduct) {
      const fp = formedProduct as Product;
      setTimeout(() => setDealBanner({
        poolId: parseInt(fp.id.replace("pool_", ""), 10),
        productName: fp.title, groupPrice: fp.birgePrice, discount: fp.discount,
      }), 600);
    }
  }, []);

  // User note → a single clean activity row. No fake bot replies.
  const handleSendMessage = useCallback((productId: string, text: string) => {
    setExtraEvents(prev => ({
      ...prev,
      [productId]: [
        ...(prev[productId] ?? []),
        { id: `note_${Date.now()}`, kind: "note", text, timestamp: new Date(), isMe: true },
      ],
    }));
  }, []);

  const openChat = (productId: string) => {
    setActiveChatId(productId);
    setView("chat");
    setSidebarOpen(false);
  };

  // Seeded events are deterministic per pool; merge with runtime events.
  const activeEvents = useMemo(() => {
    if (!activeChatProduct) return [];
    return [...seedActivity(activeChatProduct), ...(extraEvents[activeChatProduct.id] ?? [])]
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }, [activeChatProduct, extraEvents]);

  return (
    <>
      {selectedProduct && (
        <ProductModal product={selectedProduct} inCart={cart.includes(selectedProduct.id)}
          onClose={() => setSelected(null)} onJoin={handleJoin} />
      )}
      {dealBanner && (
        <DealBanner poolId={dealBanner.poolId} productName={dealBanner.productName}
          groupPrice={dealBanner.groupPrice} discount={dealBanner.discount}
          onClose={() => setDealBanner(null)} />
      )}

      {/* root layout */}
      <div className="relative flex h-screen overflow-hidden transition-colors duration-300 bg-[#f4f1ec] dark:bg-[#0B0B0C]">

        {/* ── background glows (pastel in light, neon in dark) ── */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
          <div className="absolute -left-56 -top-56 h-[620px] w-[620px] rounded-full blur-[130px] bg-[#FF6363]/[0.07] dark:bg-[#FF6363]/[0.11]" />
          <div className="absolute -right-72 top-1/4 h-[700px] w-[700px] rounded-full blur-[160px] bg-[#c4b5fd]/[0.08] dark:bg-[#a78bfa]/[0.07]" />
          <div className="absolute bottom-[-100px] left-1/3 h-[480px] w-[480px] rounded-full blur-[120px] bg-[#7dd3fc]/[0.07] dark:bg-[#56C2FF]/[0.06]" />
        </div>

        {/* sidebar */}
        <Sidebar
          products={products} cart={cart} view={view} activeChatId={activeChatId}
          unread={unreadChats} mobileOpen={sidebarOpen} onTryOnClick={() => router.push("/dashboard/try-on")}
          onNavClick={v => { setView(v); if (v !== "chat") setActiveChatId(null); }}
          onChatSelect={openChat}
          onMobileClose={() => setSidebarOpen(false)}
          onWantClick={() => router.push("/dashboard/intent-hub")}
        />

        {/* main */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* mobile top bar */}
          <header className="flex items-center gap-3 border-b px-4 py-3 lg:hidden transition-colors duration-300 border-black/[0.05] bg-white/90 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0F0F11]">
            <button onClick={() => setSidebarOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors border-black/[0.07] bg-black/[0.03] text-stone-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 4h10M2 7h10M2 10h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FF6363] text-[11px] font-bold text-white">B</div>
            <span className="text-[14px] font-bold text-stone-900 dark:text-white">IntentGrid</span>
            {unreadChats.size > 0 && (
              <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FF6363] px-1.5 font-mono text-[10px] font-bold text-white">
                {unreadChats.size}
              </span>
            )}
            <ThemeToggle className={unreadChats.size > 0 ? "" : "ml-auto"} />
          </header>

          {/* content */}
          <div className={cn("flex-1", view === "chat" ? "overflow-hidden" : "overflow-y-auto")}>

            {view === "catalog" && (
              <div className="relative px-4 py-5 lg:px-6" style={{ zIndex: 1 }}>

                {/* ── Hero header ─────────────────────────────────────── */}
                <div className="mb-5 overflow-hidden rounded-3xl border px-6 py-5 backdrop-blur-xl transition-colors duration-300 border-black/[0.05] bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_30px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="bg-clip-text text-[22px] font-bold leading-tight tracking-tight text-transparent sm:text-[26px] bg-gradient-to-br from-stone-900 via-stone-700 to-stone-500 dark:from-white dark:via-white/85 dark:to-white/40">
                        Управляй спросом.<br className="hidden sm:block" /> Объединяй выгоду.
                      </h1>
                      <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-stone-400 dark:text-white/30">
                        Локализованный доступ к глобальным маркетплейсам через верификацию eSIM ID устройства.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {/* Theme toggle — prominent in right of hero on desktop */}
                      <div className="hidden lg:block">
                        <ThemeToggle />
                      </div>
                      <span className="flex items-center gap-1.5 rounded-full border border-[#FF6363]/25 bg-[#FF6363]/[0.08] px-3 py-1 font-mono text-[10.5px] text-[#FF6363]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF6363]" />
                        Live · {products.filter(p => !p.formed).length} активных пулов
                      </span>
                      <span className="font-mono text-[9.5px] text-stone-300 dark:text-white/20">
                        {products.reduce((s, p) => s + p.poolCurrent, 0)} участников по городу
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── Stats strip ─────────────────────────────────────── */}
                <div className="mb-4 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                  {[
                    { label: "Активных пулов", value: products.filter(p => !p.formed).length, accent: "#FF6363" },
                    { label: "Сформировано",   value: products.filter(p => p.formed).length,  accent: "#34d399" },
                    { label: "Участников",     value: products.reduce((s, p) => s + p.poolCurrent, 0), accent: "#56C2FF" },
                    { label: "В корзине",      value: cart.length, accent: "#a78bfa" },
                  ].map(s => (
                    <div key={s.label}
                      className="flex shrink-0 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 backdrop-blur-md transition-colors duration-300 border-black/[0.04] bg-white/70 shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none">
                      <span className="text-[18px] font-bold" style={{ color: s.accent }}>{s.value}</span>
                      <span className="text-[10px] text-stone-400 dark:text-white/30">{s.label}</span>
                    </div>
                  ))}
                </div>

                {/* ── Llama recommendations ───────────────────────────── */}
                {isLoadingRecs ? (
                  <LlamaSkeletonBlock />
                ) : (
                  <LlamaRecsBlock
                    scored={scoredRecs}
                    interests={userInterests}
                    isDefault={isDefaultRecs}
                    aiPowered={aiRecSource === "deepseek"}
                    onCardClick={id => setSelected(id)}
                  />
                )}

                {/* ── Category filter tabs ─────────────────────────────── */}
                <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border p-1.5 backdrop-blur-xl transition-colors duration-300 [scrollbar-width:none] border-black/[0.06] bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/[0.08] dark:bg-white/[0.025] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                  {ALL_FILTERS.map(tab => (
                    <button key={tab} onClick={() => setFilter(tab)}
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-[12px] font-medium transition-all duration-200",
                        filter === tab
                          ? "bg-black/[0.07] text-stone-800 shadow-[0_2px_12px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.7)] dark:bg-white/[0.12] dark:text-white dark:shadow-[0_2px_12px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.12)]"
                          : "text-stone-500 hover:bg-black/[0.04] hover:text-stone-700 dark:text-white/35 dark:hover:bg-white/[0.05] dark:hover:text-white/65"
                      )}>
                      {tab}
                    </button>
                  ))}
                </div>

                {/* ── Product grid ─────────────────────────────────────── */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {visible.map(p => (
                    <ProductCard key={p.id} product={p} inCart={cart.includes(p.id)}
                      onClick={() => setSelected(p.id)} />
                  ))}
                </div>
                {visible.length === 0 && (
                  <p className="mt-12 text-center text-[13px] text-stone-400 dark:text-white/25">
                    Нет товаров в категории «{filter}»
                  </p>
                )}
              </div>
            )}

            {view === "mypools" && (
              <MyPoolsView products={products} cart={cart} onOpenChat={openChat} />
            )}

            {view === "chat" && activeChatProduct && (
              <GroupView
                product={activeChatProduct}
                events={activeEvents}
                onSend={handleSendMessage}
              />
            )}

            {view === "chat" && !activeChatProduct && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <p className="text-[13px] text-stone-400 dark:text-white/25">Выберите пул в боковой панели</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes row-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardPageInner />
    </Suspense>
  );
}
